
<script setup>
import VueApexCharts from 'vue3-apexcharts';
import CurrencySelect from '~/pages/reports/currency_select.vue';
import api from '~/lib/api';
import { CHART_COLORS, REPORTS_CHART_STORAGE_KEY } from '~/lib/consts';
import { useAuth } from '~/composables/use_auth';
import { useChart } from '~/composables/use_chart';
import { useDevice } from '~/composables/use_device';
import { useFilterOrder } from '~/composables/use_filter_order';

const route = useRoute();
const router = useRouter();
const { token } = useAuth();
const { isMobile } = useDevice();

const {
  CHART_HEIGHT,
  CHART_LABEL_COLOR,
  PERIODS,
  period,
  setPeriod,
  filters,
  onCategoryClick,
  onAccountClick,
  onProjectClick,
  onPropertyClick,
  onKindClick,
} = useChart();

const {
  filterOrder,
  draggedFilter,
  onFilterDragStart,
  onFilterDragOver,
  onFilterDragEnd,
} = useFilterOrder({ exclude: ['period'] });

const CHART_TYPE = 'bar';

const FILTER_QUERY_KEYS = [
  'kinds',
  'accounts',
  'categories',
  'projects',
  'properties',
];

const chartData = ref({});
const isError = ref(false);
const isLoading = ref(true);
const isShowMobileFilters = ref(false);
const selectedAccounts = ref([]);
const selectedCategories = ref([]);
const selectedCurrency = ref(null);
const selectedKinds = ref([]);
const selectedProjects = ref([]);
const selectedProperties = ref([]);

const series = computed(() => chartData.value.series);

const categories = computed(() => chartData.value.categories);

const calcStats = (data = []) => {
  const values = data
    .map(Number)
    .filter((v) => !Number.isNaN(v))
    .map(Math.abs);

  if (!values.length) {
    return { min: null, max: null, avg: null };
  }

  const sum = values.reduce((acc, v) => acc + v, 0);

  return {
    min: Math.min(...values),
    max: Math.max(...values),
    avg: sum / values.length,
  };
};

const findSeries = (pattern) => {
  return (series.value || []).find((s) => pattern.test(s.name));
};

const summaryRows = computed(() => {
  if (!series.value?.length) return [];

  const income = calcStats(findSeries(/доход/i)?.data);
  const expense = calcStats(findSeries(/расход/i)?.data);

  const hasIncome = [income.min, income.max, income.avg]
    .some((value) => value !== null && value !== 0);

  const hasExpense = [expense.min, expense.max, expense.avg]
    .some((value) => value !== null && value !== 0);

  if (!hasIncome && !hasExpense) return [];

  const incomeValues = {
    min: income.min ?? 0,
    max: income.max ?? 0,
    avg: income.avg ?? 0,
  };

  const expenseValues = {
    min: expense.min ?? 0,
    max: expense.max ?? 0,
    avg: expense.avg ?? 0,
  };

  const rows = [];

  if (hasIncome) {
    rows.push({
      title: 'Доход',
      sign: 1,
      ...income,
    });
  }

  if (hasExpense) {
    rows.push({
      title: 'Расход',
      sign: -1,
      ...expense,
    });
  }

  rows.push({
    title: 'Прибыль',
    sign: 1,
    min: incomeValues.min - expenseValues.min,
    max: incomeValues.max - expenseValues.max,
    avg: incomeValues.avg - expenseValues.avg,
  });

  return rows;
});

const onAccountsChange = (accounts) => {
  selectedAccounts.value = accounts;
};

const onCategoriesChange = (categories) => {
  selectedCategories.value = categories;
};

const onProjectsChange = (projects) => {
  selectedProjects.value = projects;
};

const onPropertiesChange = (properties) => {
  selectedProperties.value = properties;
};

const onKindsChange = (kinds) => {
  selectedKinds.value = kinds;
};

const clearAllFilters = () => {
  const nextQuery = { ...route.query };

  FILTER_QUERY_KEYS.forEach((key) => {
    delete nextQuery[key];
  });

  router.replace({ query: nextQuery });
};

onMounted(() => {
  if (!import.meta.client) return;

  localStorage.setItem(
    REPORTS_CHART_STORAGE_KEY,
    'transactions'
  );
});

let requestId = 0;

const load = async () => {
  if (!token.value || !selectedCurrency.value) return;

  const currentRequestId = ++requestId;
  isLoading.value = true;
  isError.value = false;

  try {
    const result = await api.chartTransactions(token.value, {
      ...filters.value,
      currency: selectedCurrency.value,
    });

    if (currentRequestId !== requestId) return;

    if (result) {
      chartData.value = result;
    } else {
      isError.value = true;
    }
  } catch (err) {
    if (currentRequestId !== requestId) return;

    console.error(err);
    isError.value = true;
  } finally {
    if (currentRequestId === requestId) {
      isLoading.value = false;
    }
  }
};

const onCurrencyChange = (currency) => {
  selectedCurrency.value = currency;
};

watch(
  [
    () => route.query,
    selectedCurrency,
  ],
  load,
  {
    immediate: true,
    deep: true,
  }
);

const chartOptions = computed(() => ({
  chart: {
    type: CHART_TYPE,
    fontFamily: 'inherit',
    height: CHART_HEIGHT,
    parentHeightOffset: 0,
    toolbar: { show: false },
    animations: { enabled: false },
  },
  colors: CHART_COLORS,
  tooltip: {
    theme: 'dark',
    x: {
      formatter: (value, { dataPointIndex }) => {
        return categories.value[dataPointIndex] ?? value;
      },
    },
  },
  stroke: { show: false },
  grid: {
    padding: {
      top: -20,
      right: 0,
      left: -4,
      bottom: -4,
    },
    strokeDashArray: 4,
  },
  dataLabels: {
    enabled: false,
  },
  xaxis: {
    categories: [...categories.value],
    labels: {
      padding: 0,
      style: {
        colors: CHART_LABEL_COLOR,
      },
    },
    tooltip: { enabled: false },
  },
  yaxis: {
    labels: {
      padding: 4,
      style: {
        colors: CHART_LABEL_COLOR,
      },
      formatter: (val) => {
        return new Intl.NumberFormat('ru-RU', {
          maximumFractionDigits: 0,
          useGrouping: true,
        }).format(val);
      },
    },
  },
  legend: {
    show: true,
    position: 'bottom',
    offsetY: 12,
    markers: {
      width: 10,
      height: 10,
      radius: 100,
    },
    itemMargin: {
      horizontal: 8,
      vertical: 8,
    },
    labels: {
      colors: CHART_LABEL_COLOR,
    },
  },
}));
</script>

<template>
  <ModalFiltersWindow
    v-if='isShowMobileFilters'
    is-loaded
    :show-period='false'
    @close='isShowMobileFilters = false'
    @kinds-change='onKindsChange'
    @accounts-change='onAccountsChange'
    @categories-change='onCategoriesChange'
    @projects-change='onProjectsChange'
    @properties-change='onPropertiesChange'
  />

  <div class='row'>
    <div class='col-sm-12 col-lg-9 col-xl-10'>
      <div class='card'>
        <ReportsHeader
          :period='period'
          :periods='PERIODS'
          @change-period='setPeriod'
          @show-filters='isShowMobileFilters = true'
        />

        <FilterBadges
          border-class='border-top'
          :kinds='selectedKinds'
          :accounts='selectedAccounts'
          :categories='selectedCategories'
          :projects='selectedProjects'
          :properties='selectedProperties'
          @kind-click='onKindClick'
          @account-click='onAccountClick'
          @category-click='onCategoryClick'
          @project-click='onProjectClick'
          @property-click='onPropertyClick'
          @clear-all='clearAllFilters'
        />
      </div>

      <div class='card mt-3'>
        <div class='card-header'>
          <NuxtLink
            :to='{ path: "/reports", query: { ...route.query, period, chart: "balance" } }'
            class='card-title text-secondary'
          >
            Баланс
          </NuxtLink>

          <h3 class='card-title ms-3'>Операции</h3>

          <CurrencySelect
            mini
            @change='onCurrencyChange'
          />
        </div>

        <div class='card-body'>
          <div
            v-if='isLoading'
            class='d-flex align-items-center justify-content-center h-100'
            :style='{ minHeight: `${CHART_HEIGHT}px` }'
          >
            <PlaceholderLoading />
          </div>

          <div v-else-if='!isError' class='w-full'>
            <VueApexCharts
              :type='CHART_TYPE'
              :height='CHART_HEIGHT'
              :options='chartOptions'
              :series='series'
            />
          </div>

          <AlertWarning
            v-else
            title='Не удалось загрузить график'
            description='Попробуйте обновить страницу'
          />
        </div>
      </div>

      <div
        v-if='!isLoading && !isError'
        class='card mt-3'
      >
        <div class='card-header'>
          <h3 class='card-title'>Сводка</h3>
        </div>

        <div class='advanced-table'>
          <div class='table-responsive'>
            <table class='table table-vcenter table-selectable'>
              <thead>
                <tr>
                  <th>Тип операции</th>
                  <th class='w-1 text-nowrap text-end'>Минимум</th>
                  <th class='w-1 text-nowrap text-end'>Максимум</th>
                  <th class='w-1 text-nowrap text-end'>Среднее</th>
                </tr>
              </thead>

              <tbody class='table-tbody'>
                <tr v-if='!summaryRows.length'>
                  <td
                    colspan='4'
                    class='text-center text-secondary py-4'
                  >
                    Нет данных за выбранный период
                  </td>
                </tr>

                <tr
                  v-for='row in summaryRows'
                  :key='row.title'
                >
                  <td>{{ row.title }}</td>

                  <td class='text-nowrap text-end'>
                    <Amount
                      v-if='row.min !== null'
                      is-color
                      :value='row.min * row.sign'
                      :currency='selectedCurrency'
                    />
                    <span v-else class='text-secondary'>—</span>
                  </td>

                  <td class='text-nowrap text-end'>
                    <Amount
                      v-if='row.max !== null'
                      is-color
                      :value='row.max * row.sign'
                      :currency='selectedCurrency'
                    />
                    <span v-else class='text-secondary'>—</span>
                  </td>

                  <td class='text-nowrap text-end'>
                    <Amount
                      v-if='row.avg !== null'
                      is-color
                      :value='row.avg * row.sign'
                      :currency='selectedCurrency'
                    />
                    <span v-else class='text-secondary'>—</span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>

    <div
      v-show='!isMobile'
      class='col-sm-12 col-lg-3 col-xl-2'
    >
      <div class='filter-list'>
        <div
          v-for='filter in filterOrder'
          :key='filter'
          class='filter-item'
          :class='{ "filter-item-dragging": draggedFilter === filter }'
          @dragover.prevent='onFilterDragOver(filter)'
        >
          <FilterKinds
            v-if='filter === "kinds"'
            @update:items='onKindsChange'
            @drag-start='onFilterDragStart("kinds", $event)'
            @drag-end='onFilterDragEnd'
          />

          <FilterAccounts
            v-else-if='filter === "accounts"'
            @update:items='onAccountsChange'
            @drag-start='onFilterDragStart("accounts", $event)'
            @drag-end='onFilterDragEnd'
          />

          <FilterCategories
            v-else-if='filter === "categories"'
            @update:items='onCategoriesChange'
            @drag-start='onFilterDragStart("categories", $event)'
            @drag-end='onFilterDragEnd'
          />

          <FilterProjects
            v-else-if='filter === "projects"'
            @update:items='onProjectsChange'
            @drag-start='onFilterDragStart("projects", $event)'
            @drag-end='onFilterDragEnd'
          />

          <FilterProperties
            v-else-if='filter === "properties"'
            @update:items='onPropertiesChange'
            @drag-start='onFilterDragStart("properties", $event)'
            @drag-end='onFilterDragEnd'
          />
        </div>
      </div>
    </div>
  </div>
</template>
