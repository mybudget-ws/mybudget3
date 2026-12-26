<script setup>
import VueApexCharts from 'vue3-apexcharts';

import ProjectPart from '~/pages/projects/project_part.vue';

import {
  IconArrowUp,
  IconArrowDown,
  IconCoins,
  IconMoneybag,
} from '@tabler/icons-vue';

import api from '~/lib/api';

import { useAuth } from '~/composables/use_auth';

import { useDevice } from '~/composables/use_device';

import {
  KIND_EXPENSE,
  KIND_INCOME,
  CHART_COLORS,
} from '~/lib/consts';

import { xaxisFormatter } from '~/lib/helper_date';

const appConfig = useAppConfig();

const route = useRoute();

const router = useRouter();

const { token } = useAuth();

const { isMobile } = useDevice();

definePageMeta({
  middleware: ['authenticated'],
});

const project = ref(null);

const transactions = ref([]);

const PER_PAGE = 50;

const hasMore = ref(true);

const page = ref(1);

const isLoadingMore = ref(false);

const isLoading = ref(true);

const isQuiteLoading = ref(false);

const isError = ref(false);

const isShowTransactionModal = ref(false);

const currentKind = ref(KIND_EXPENSE);

const editingTransaction = ref(null);

const chartData = ref(null);

const CHART_HEIGHT = 300;

const CHART_TYPE = 'line';

const textColor = computed(() =>
  appConfig.theme.dark ? '#e2e8f0' : '#334155'
);

const hasIncome = computed(() => {
  return Number(project.value?.totalIncome || 0) !== 0;
});

const hasExpense = computed(() => {
  return Number(project.value?.totalExpense || 0) !== 0;
});

const hasBalance = computed(() => {
  return hasIncome.value && hasExpense.value;
});

const balance = computed(() => {
  if (!project.value) {
    return 0;
  }

  return project.value.totalIncome + project.value.totalExpense;
});

const budgetUsagePercentColor = computed(() => {
  if (!project.value?.budgetUsagePercent) return '';

  const percent = Math.abs(project.value.budgetUsagePercent);

  if (percent < 80) {
    return 'text-purple';
  } else if (percent < 100) {
    return 'text-yellow';
  } else {
    return 'text-red';
  }
});

const budgetUsagePercentBackground = computed(() => {
  if (!project.value?.budgetUsagePercent) return '';

  const percent = Math.abs(project.value.budgetUsagePercent);

  if (percent < 80) {
    return 'bg-purple';
  } else if (percent < 100) {
    return 'bg-yellow';
  } else {
    return 'bg-red';
  }
});

const budgetUsagePercent = computed(() => {
  if (!project.value?.budgetUsagePercent) {
    return 0;
  }

  return Math.abs(project.value.budgetUsagePercent);
});

const categories = computed(() => {
  return chartData.value?.categories || [];
});

const series = computed(() => {
  return chartData.value?.series || [];
});

const chartOptions = computed(() => ({
  chart: {
    type: CHART_TYPE,
    fontFamily: 'inherit',
    height: CHART_HEIGHT,
    parentHeightOffset: 0,
    toolbar: {
      show: false,
    },
    zoom: {
      enabled: false,
    },
    animations: {
      enabled: false,
    },
  },
  colors: CHART_COLORS,
  tooltip: {
    theme: 'dark',
  },
  stroke: {
    width: 3,
    lineCap: 'round',
    curve: 'straight',
  },
  grid: {
    padding: {
      top: -20,
      right: 0,
      left: -4,
      bottom: -4,
    },
    strokeDashArray: 4,
  },
  xaxis: {
    labels: {
      formatter: xaxisFormatter,
      padding: 0,
      style: {
        colors: textColor.value,
      },
    },
    tooltip: {
      enabled: false,
    },
    type: 'category',
    categories: [...categories.value],
  },
  yaxis: {
    labels: {
      padding: 4,
      style: {
        colors: textColor.value,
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
      colors: textColor.value,
    },
  },
}));

let projectRequestId = 0;

const loadProject = async (projectId) => {
  const requestId = ++projectRequestId;

  const result = await api.project(token.value, {
    id: projectId,
  });

  // Ответ устаревшего запроса не должен перетирать актуальный проект
  if (requestId !== projectRequestId) {
    return;
  }

  if (!result) {
    throw new Error('Проект не найден');
  }

  project.value = result;
};

let transactionsRequestId = 0;

// Возвращает true, если страница успешно загружена и применена.
const loadTransactions = async (projectId, page = 1, append = false) => {
  // Защита от гонок: результат устаревшего запроса игнорируется
  const requestId = ++transactionsRequestId;

  try {
    const result = await api.transactions(token.value, {
      page,
      perPage: PER_PAGE,
      filters: {
        projectIds: [projectId],
      },
    });

    if (requestId !== transactionsRequestId) {
      return false;
    }

    const items = result || [];

    if (append) {
      transactions.value = [...transactions.value, ...items];
    } else {
      transactions.value = items;
    }

    hasMore.value = items.length === PER_PAGE;

    return true;
  } catch (error) {
    console.error('PROJECT TRANSACTIONS ERROR:', error);

    if (requestId === transactionsRequestId && !append) {
      transactions.value = [];
    }

    return false;
  }
};

const loadMoreTransactions = async () => {
  // Пока идёт (в том числе тихое) обновление первой страницы, подгрузка
  // запрещена: иначе она вытеснит результат обновления
  if (
    isLoadingMore.value ||
    isLoading.value ||
    isQuiteLoading.value ||
    !hasMore.value ||
    !project.value
  ) {
    return;
  }

  isLoadingMore.value = true;

  try {
    const projectId = Number(route.params.id);

    const nextPage = page.value + 1;

    // Номер страницы увеличиваем только после успешной загрузки,
    // иначе при ошибке страница будет пропущена
    if (await loadTransactions(projectId, nextPage, true)) {
      page.value = nextPage;
    }
  } finally {
    isLoadingMore.value = false;
  }
};

let chartRequestId = 0;

const loadChart = async (projectId) => {
  const requestId = ++chartRequestId;

  try {
    const result = await api.chartTransactions(token.value, {
      period: 'ALL',
      projectIds: [projectId],
    });

    if (requestId !== chartRequestId) {
      return;
    }

    chartData.value = result || null;
  } catch (error) {
    console.error('PROJECT CHART ERROR:', error);

    if (requestId === chartRequestId) {
      chartData.value = null;
    }
  }
};

let loadRequestId = 0;

const load = async (isQuite = false) => {
  const requestId = ++loadRequestId;

  isError.value = false;

  if (isQuite) {
    isQuiteLoading.value = true;
  } else {
    isLoading.value = true;
  }

  try {
    const projectId = Number(route.params.id);

    if (!projectId) {
      throw new Error('Некорректный ID проекта');
    }

    page.value = 1;

    await Promise.all([
      loadProject(projectId),
      loadTransactions(projectId, 1, false),
      loadChart(projectId),
    ]);
  } catch (error) {
    console.error(error);

    if (requestId === loadRequestId) {
      isError.value = true;
    }
  } finally {
    // Устаревший load не должен гасить индикаторы более нового
    if (requestId === loadRequestId) {
      isLoading.value = false;
      isQuiteLoading.value = false;
    }
  }
};

const openCreateTransaction = (kind) => {
  if (isMobile.value) {
    const backUrl = router.resolve({
      path: route.path,
      query: route.query,
    }).href;

    router.push({
      path: '/transactions/new_transaction_mobile',
      query: {
        kind,
        project_id: project.value.id,
        back_url: backUrl,
      },
    });

    return;
  }

  currentKind.value = kind;

  editingTransaction.value = null;

  isShowTransactionModal.value = true;
};

const onEditTransaction = (transaction) => {
  if (isMobile.value) {
    const backUrl = router.resolve({
      path: route.path,
      query: route.query,
    }).href;

    router.push({
      path: '/transactions/new_transaction_mobile',
      query: {
        id: transaction.id,
        kind: transaction.amount > 0 ? KIND_INCOME : KIND_EXPENSE,
        categories: transaction.categories?.map(category => category.id).join(',') || undefined,
        project_id: transaction.project?.id || undefined,
        property_id: transaction.property?.id || undefined,
        back_url: backUrl,
      },
    });

    return;
  }

  editingTransaction.value = transaction;

  currentKind.value = transaction.amount > 0 ? KIND_INCOME : KIND_EXPENSE;

  isShowTransactionModal.value = true;
};

const onTransactionSaved = async () => {
  isShowTransactionModal.value = false;

  await load(true);
};

const onDeleteTransaction = async (transaction) => {
  if (!confirm('Удалить операцию?')) {
    return;
  }

  try {
    await api.destroyTransaction(token.value, transaction.id);

    await load(true);
  } catch (error) {
    console.error('Failed to delete transaction:', error);

    alert('Не удалось удалить операцию. Попробуйте еще раз.');
  }
};

onMounted(() => load());

// Компонент переиспользуется при переходе между проектами
watch(
  () => route.params.id,
  (newId, oldId) => {
    // newId пустой при уходе со страницы — не перезагружаем
    if (newId && newId !== oldId) {
      load();
    }
  }
);
</script>

<template>
  <ModalNewTransaction
    v-if='isShowTransactionModal'
    :kind='currentKind'
    :item='editingTransaction'
    :project-id='project?.id'
    @saved='onTransactionSaved'
    @close='isShowTransactionModal = false'
  />

  <div v-if='isLoading'>
    <div class='card mb-4 placeholder-glow'>
      <div
        class='card-body'
        :class='isMobile
          ? "d-flex flex-column gap-2"
          : "d-flex justify-content-between align-items-center"'
      >
        <div>
          <div
            class='placeholder placeholder-lg d-block mb-2'
            style='width: 180px'
          />
          <div
            class='placeholder placeholder-sm d-block'
            style='width: 70px'
          />
        </div>
        <div
          class='d-flex gap-3'
          :class='isMobile
            ? "flex-column align-items-start w-100"
            : "align-items-center"'
        >
          <div
            v-for='index in [1, 2, 3]'
            :key='index'
            class='d-flex align-items-center placeholder-glow'
          >
            <div class='avatar placeholder' />
            <div class='ms-2'>
              <div
                class='placeholder placeholder-lg d-block mb-2'
                style='width: 80px'
              />
              <div
                class='placeholder placeholder-sm d-block'
                style='width: 60px'
              />
            </div>
          </div>
        </div>
      </div>
      <div class='card-body'>
        <div class='placeholder-glow'>
          <div
            class='placeholder w-100'
            style='height: 300px'
          />
        </div>
      </div>
    </div>
    <div class='card placeholder-glow'>
      <div class='card-header'>
        <div
          class='placeholder placeholder-lg'
          style='width: 100px'
        />
      </div>
      <div
        v-for='index in [1, 2, 3]'
        :key='index'
        class='card-header'
      >
        <div class='d-flex justify-content-between align-items-center w-100'>
          <div
            class='placeholder placeholder-sm'
            style='width: 120px'
          />
          <div
            class='placeholder placeholder-sm'
            style='width: 60px'
          />
        </div>
      </div>
    </div>
  </div>

  <div
    v-else-if='isError'
    class='alert alert-danger'
  >
    Ошибка загрузки проекта
  </div>

  <template v-else>
    <div class='card mb-4'>
      <div
        class='card-body'
        :class='isMobile
          ? "d-flex flex-column gap-2"
          : "d-flex justify-content-between align-items-center"'
      >
        <div>
          <h2 class='mb-1'>
            {{ project?.name || 'Проект' }}
            <PlaceholderLoading
              v-if='isQuiteLoading'
              class='spinner-border-sm ms-2'
            />
          </h2>
          <div class='text-secondary'>
            Проект
          </div>
        </div>
        <div
          v-if='project'
          :class='isMobile
            ? "d-flex flex-column gap-3 mt-2 mb-3"
            : "d-flex gap-4 mb-3"'
        >
          <div
            v-if='hasIncome'
            class='d-flex align-items-center gap-2'
          >
            <div class='bg-green-lt avatar shadow-none'>
              <IconArrowUp size='24' />
            </div>
            <div>
              <Amount
                class='fw-medium'
                :value='project.totalIncome'
                copyable
              />
              <div class='text-secondary small'>
                Доходы
              </div>
            </div>
          </div>
          <div
            v-if='hasExpense'
            class='d-flex align-items-center gap-2'
          >
            <div class='bg-red-lt avatar shadow-none'>
              <IconArrowDown size='24' />
            </div>
            <div>
              <Amount
                class='fw-medium'
                :value='Math.abs(project.totalExpense)'
                copyable
              />
              <div class='text-secondary small'>
                Расходы
              </div>
            </div>
          </div>
          <div
            v-if='hasBalance'
            class='d-flex align-items-center gap-2'
          >
            <div class='bg-primary-lt avatar shadow-none'>
              <IconCoins size='24' />
            </div>
            <div>
              <Amount
                class='fw-medium'
                :value='balance'
                copyable
              />
              <div class='text-secondary small'>
                Баланс
              </div>
            </div>
          </div>
          <div
            v-if='project.budget != null'
            class='d-flex align-items-center gap-2'
          >
            <div class='bg-purple-lt avatar shadow-none'>
              <IconMoneybag size='24' />
            </div>
            <div class='position-relative'>
              <Amount
                class='fw-medium'
                :value='project.budget'
                :currency='project.budgetCurrency?.name'
                copyable
              />
              <div class='text-secondary small'>
                Бюджет
              </div>
              <div
                v-tooltip.bottom='`Израсходовано ${budgetUsagePercent}%&nbsp;бюджета`'
                class='d-flex align-items-center gap-1 position-absolute'
                style='top: 100%; left: 0'
              >
                <div class='progress progress-sm' style='width: 76px'>
                  <div
                    class='progress-bar'
                    :class='budgetUsagePercentBackground'
                    :style='{ width: `${Math.min(budgetUsagePercent, 100)}%` }'
                  />
                </div>
                <span
                  class='small'
                  :class='budgetUsagePercentColor'
                >
                  {{ budgetUsagePercent }}%
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class='card-body'>
        <div class='w-full'>
          <VueApexCharts
            v-if='!isLoading && series.length'
            :type='CHART_TYPE'
            :height='CHART_HEIGHT'
            :options='chartOptions'
            :series='series'
          />
          <div
            v-else-if='!isLoading'
            class='text-secondary text-center py-5'
          >
            Нет данных для отображения
          </div>
        </div>
      </div>
    </div>
    <ProjectPart
      v-if='project'
      :project='project'
    />
    <div class='card'>
      <div class='card-table'>
        <div class='card-header pe-0'>
          <div class='row w-full align-items-center'>
            <div class='col'>
              <h2 class='mb-0'>
                Операции
              </h2>
            </div>
            <div class='col-auto'>
              <div class='d-flex gap-2'>
                <button
                  class='btn btn-outline btn-success'
                  type='button'
                  @click='openCreateTransaction(KIND_INCOME)'
                >
                  <IconArrowUp stroke-width='2' />
                </button>
                <button
                  class='btn btn-primary'
                  type='button'
                  @click='openCreateTransaction(KIND_EXPENSE)'
                >
                  <IconArrowDown stroke-width='2' />
                </button>
              </div>
            </div>
          </div>
        </div>
        <div v-if='!isLoading && isMobile'>
          <TransactionItem
            v-for='(transaction, index) in transactions'
            :key='transaction.id'
            :transaction='transaction'
            is-mobile
            :is-last='index === transactions.length - 1'
            @edit='onEditTransaction'
            @delete='onDeleteTransaction'
          />
        </div>
        <div
          v-if='!isLoading && !isMobile'
          class='advanced-table'
        >
          <div class='table-responsive'>
            <table class='table table-vcenter table-selectable'>
              <thead>
                <tr>
                  <th class='w-1 text-nowrap'>
                    Дата
                  </th>
                  <th class='w-1 text-nowrap text-end'>
                    Величина
                  </th>
                  <th class='w-1 text-nowrap'>
                    Счёт
                  </th>
                  <th>
                    Категории
                  </th>
                  <th>
                    Описание
                  </th>
                  <th class='w-1' />
                </tr>
              </thead>
              <tbody class='table-tbody'>
                <TransactionItem
                  v-for='transaction in transactions'
                  :key='transaction.id'
                  :transaction='transaction'
                  @edit='onEditTransaction'
                  @delete='onDeleteTransaction'
                />
              </tbody>
            </table>
          </div>
        </div>
        <div
          v-if='!transactions.length'
          class='card-footer bg-transparent border-0'
        >
          <div class='text-secondary'>
            Похоже, операций ещё нет
          </div>
        </div>
        <div
          v-else
          class='card-footer bg-transparent border-top'
        >
          <button
            class='btn btn-action btn-sm text-secondary w-100 border-0 p-2'
            :disabled='!hasMore || isLoadingMore || isQuiteLoading'
            @click='loadMoreTransactions'
          >
            <template v-if='isLoadingMore'>
              Загрузка...
            </template>
            <template v-else-if='hasMore'>
              Загрузить ещё
            </template>
            <template v-else>
              Операций больше нет
            </template>
          </button>
        </div>
      </div>
    </div>
  </template>
</template>