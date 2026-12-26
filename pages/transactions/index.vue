<script setup>
import {
  IconArrowDown,
  IconArrowUp,
  IconArrowsRightLeft,
  IconSearch,
  IconFilter,
} from '@tabler/icons-vue';

import api from '~/lib/api';
import { KIND_EXPENSE, KIND_INCOME } from '~/lib/consts';
import { parseNumberArray, parseStringArray } from '~/lib/helper_parsers';
import { useAuth } from '~/composables/use_auth';
import { useDevice } from '~/composables/use_device';
import { useFilterOrder } from '~/composables/use_filter_order';
import { useQueryFilters } from '~/composables/use_query_filters';

const route = useRoute();
const router = useRouter();
const { token } = useAuth();
const { isMobile } = useDevice();
const {
  filterOrder,
  draggedFilter,
  onFilterDragStart,
  onFilterDragOver,
  onFilterDragEnd,
} = useFilterOrder();
const {
  onCategoryClick,
  onAccountClick,
  onProjectClick,
  onPropertyClick,
  onKindClick,
} = useQueryFilters();

const PER_PAGE = 50;
const hasMore = ref(true);
const isLoadingMore = ref(false);
const isLoading = ref(false);
const isQuiteLoading = ref(false);
const isLoaded = ref(false);
const loadError = ref(false);
const isCopyItem = ref(false);
const isShowModal = ref(false);
const isShowModalTransfer = ref(false);
const isShowModalAccount = ref(false);
const isShowMobileFilters = ref(false);
const currentKind = ref(KIND_EXPENSE);
const currentItem = ref(null);
const page = ref(1);
const transactions = ref([]);
const transactionEventTicks = ref(1);
const selectedAccounts = ref([]);
const selectedCategories = ref([]);
const selectedKinds = ref([]);
const selectedProjects = ref([]);
const selectedProperties = ref([]);

const description = ref(route.query.description?.toString() || '');

// номер последнего запроса: ответы на более ранние игнорируются
let requestId = 0;

const filters = computed(() => {
  return {
    accountIds: parseNumberArray(route.query.accounts),
    categoryIds: parseNumberArray(route.query.categories),
    projectIds: parseNumberArray(route.query.projects),
    propertyIds: parseNumberArray(route.query.properties),
    kinds: parseStringArray(route.query.kinds),
    description: route.query.description?.toString().trim() || null,
    period: route.query.period?.toString() || null,
    customPeriodFrom: route.query.customPeriodFrom?.toString() || null,
    customPeriodTo: route.query.customPeriodTo?.toString() || null,
  };
});

const isEmpty = computed(() => {
  if (isLoading.value || loadError.value) return false;
  return transactions.value.length === 0;
});

const periodName = computed(() => {
  const period = filters.value.period;

  const names = {
    TODAY: 'Сегодня',
    YESTERDAY: 'Вчера',
    WEEK: 'Эта неделя',
    MONTH: new Date().toLocaleDateString('ru-RU', { month: 'long' }).replace(/^./, char => char.toUpperCase()),
    YEAR: 'Текущий год',
  };

  if (period === 'CUSTOM') {
    const from = filters.value.customPeriodFrom;
    const to = filters.value.customPeriodTo;

    if (!from || !to) return 'Свой интервал';

    const dateFrom = new Date(`${from}T00:00:00`);
    const dateTo = new Date(`${to}T00:00:00`);

    if (Number.isNaN(dateFrom.getTime()) || Number.isNaN(dateTo.getTime())) {
      return 'Свой интервал';
    }

    // "5 марта" -> "марта" (месяц в родительном падеже)
    const formatMonth = (date) => new Intl.DateTimeFormat('ru-RU', {
      day: 'numeric',
      month: 'long',
    }).format(date).replace(/^\d+\s/, '');

    const currentYear = new Date().getFullYear();

    const dayFrom = dateFrom.getDate();
    const dayTo = dateTo.getDate();
    const monthFrom = formatMonth(dateFrom);
    const monthTo = formatMonth(dateTo);
    const yearFrom = dateFrom.getFullYear();
    const yearTo = dateTo.getFullYear();

    if (yearFrom === yearTo) {
      const yearSuffix = yearTo === currentYear ? '' : ` ${yearTo}`;

      if (dateFrom.getMonth() === dateTo.getMonth()) {
        return `${dayFrom} - ${dayTo} ${monthTo}${yearSuffix}`;
      }

      return `${dayFrom} ${monthFrom} - ${dayTo} ${monthTo}${yearSuffix}`;
    }

    const toYearSuffix = yearTo === currentYear ? '' : ` ${yearTo}`;

    return `${dayFrom} ${monthFrom} ${yearFrom} - ${dayTo} ${monthTo}${toYearSuffix}`;
  }

  return names[period] || null;
});

const clearAllFilters = () => {
  description.value = '';

  router.replace({ query: {} });
};

const onCategoriesChange = (categories) => {
  selectedCategories.value = categories;
};

const onProjectsChange = (projects) => {
  selectedProjects.value = projects;
};

const onAccountsChange = (accounts) => {
  selectedAccounts.value = accounts;
};

const onPropertiesChange = (properties) => {
  selectedProperties.value = properties;
};

const onKindsChange = (kinds) => {
  selectedKinds.value = kinds;
};

const fetchPage = async (pageNumber) => {
  const items = await api.transactions(token.value, {
    page: pageNumber,
    perPage: PER_PAGE,
    filters: filters.value,
  });

  if (!items) throw new Error('Не удалось загрузить операции');

  return items;
};

// append = true - догружаем следующую страницу,
// иначе перезагружаем все уже открытые страницы
const load = async (isQuite = false, append = false) => {
  const id = ++requestId;

  if (isQuite) {
    isQuiteLoading.value = true;
  } else {
    isLoading.value = true;
  }
  loadError.value = false;

  const pages = append
    ? [page.value + 1]
    : Array.from({ length: page.value }, (_, i) => i + 1);

  try {
    const results = await Promise.all(pages.map(fetchPage));

    if (id !== requestId) return;

    const items = results.flat();
    const merged = append ? [...transactions.value, ...items] : items;

    // если между запросами появились новые операции, страницы могут пересечься
    transactions.value = [...new Map(merged.map(item => [item.id, item])).values()];
    hasMore.value = results.at(-1).length === PER_PAGE;
    page.value = pages.at(-1);
    isLoaded.value = true;
  } catch (err) {
    console.error(err);

    if (id !== requestId) return;

    // не показываем операции от прежних фильтров
    if (!isQuite) transactions.value = [];
    loadError.value = true;
  } finally {
    if (id === requestId) {
      isLoading.value = false;
      isQuiteLoading.value = false;
    }
  }
};

// перезагрузка после изменения данных: обновляем и фильтр счетов
const reload = async () => {
  transactionEventTicks.value++;
  await load(true);
};

const loadMore = async () => {
  if (isLoadingMore.value || isLoading.value || isQuiteLoading.value) return;

  isLoadingMore.value = true;

  try {
    await load(true, true);
  } finally {
    isLoadingMore.value = false;
  }
};

const retry = () => load(transactions.value.length > 0);

const destroy = async ({ id }) => {
  if (!confirm('Вы уверены, что хотите удалить операцию?')) return;

  isQuiteLoading.value = true;

  try {
    await api.destroyTransaction(token.value, id);
  } catch (err) {
    console.error(err);
    isQuiteLoading.value = false;
    alert('Не удалось удалить операцию');
    return;
  }

  await reload();
};

const openCreate = (kind) => {
  currentKind.value = kind;
  currentItem.value = null;
  isCopyItem.value = false;
  isShowModal.value = true;
};

const currentUrl = () => router.resolve({
  path: route.path,
  query: route.query,
}).href;

const openCreateMobile = (kind) => {
  router.push({
    path: '/transactions/new_transaction_mobile',
    query: {
      ...route.query,
      kind,
      back_url: currentUrl(),
    },
  });
};

const openCreateTransferMobile = () => {
  router.push({
    path: '/transactions/new_transfer_mobile',
    query: {
      ...route.query,
      back_url: currentUrl(),
    },
  });
};

const openItemMobile = (item, idParams) => {
  router.push({
    path: '/transactions/new_transaction_mobile',
    query: {
      ...idParams,
      kind: item.amount > 0 ? KIND_INCOME : KIND_EXPENSE,
      categories: item.categories?.map(category => category.id).join(',') || undefined,
      project_id: item.project?.id || undefined,
      property_id: item.property?.id || undefined,
      back_url: currentUrl(),
    },
  });
};

const openModal = (item, isCopy) => {
  currentItem.value = isCopy ? { ...item, id: undefined } : { ...item };
  currentKind.value = item.amount > 0 ? KIND_INCOME : KIND_EXPENSE;
  isCopyItem.value = isCopy;
  isShowModal.value = true;
};

const openEdit = (item) => {
  if (isMobile.value) {
    openItemMobile(item, { id: item.id });
    return;
  }

  openModal(item, false);
};

const openCopy = (item) => {
  if (isMobile.value) {
    openItemMobile(item, { copy_id: item.id });
    return;
  }

  openModal(item, true);
};

const openCreateTransfer = () => {
  if (isMobile.value) {
    openCreateTransferMobile();
    return;
  }

  isShowModalTransfer.value = true;
};

const onSaved = async () => {
  isShowModal.value = false;
  isShowModalTransfer.value = false;
  isShowModalAccount.value = false;
  isCopyItem.value = false;
  await reload();
};

const onAccountNew = () => {
  isShowModal.value = false;
  isShowModalTransfer.value = false;
  isShowModalAccount.value = true;
};

const onDescriptionSearch = () => {
  const nextQuery = { ...route.query };

  if (description.value.trim()) {
    nextQuery.description = description.value.trim();
  } else {
    delete nextQuery.description;
  }

  router.replace({ query: nextQuery });
};

const onPeriodClear = () => {
  const nextQuery = { ...route.query };

  delete nextQuery.period;
  delete nextQuery.customPeriodFrom;
  delete nextQuery.customPeriodTo;

  router.replace({ query: nextQuery });
};

const clearDescriptionSearch = () => {
  description.value = '';

  const nextQuery = { ...route.query };
  delete nextQuery.description;

  router.replace({ query: nextQuery });
};

// Тут watchEffect не использую, т.к. похоже
// watch на route.query срабатывает.
// token тоже отслеживаем: он может появиться позже.
watch(
  [() => route.query, token],
  () => {
    if (!token.value) return;

    page.value = 1;
    hasMore.value = true;
    load();
  },
  { immediate: true }
);
watch(
  () => route.query.description,
  (value) => {
    description.value = value?.toString() || '';
  }
);
</script>

<template>
  <ModalNewTransaction
    v-if='isShowModal'
    :kind='currentKind'
    :item='currentItem'
    :is-copy='isCopyItem'
    @saved='onSaved'
    @close='isShowModal = false'
    @account-new='onAccountNew'
  />
  <ModalNewTransfer
    v-if='isShowModalTransfer'
    @saved='onSaved'
    @close='isShowModalTransfer = false'
    @account-new='onAccountNew'
  />
  <ModalNewAccount
    v-if='isShowModalAccount'
    @saved='onSaved'
    @close='isShowModalAccount = false'
  />
  <ModalFiltersWindow
    v-if='isShowMobileFilters'
    :is-loaded='isLoaded'
    :transaction-event-ticks='transactionEventTicks'
    @close='isShowMobileFilters = false'
    @kinds-change='onKindsChange'
    @accounts-change='onAccountsChange'
    @categories-change='onCategoriesChange'
    @projects-change='onProjectsChange'
    @properties-change='onPropertiesChange'
  />

  <div class='row'>
    <div class='col-sm-12 col-lg-9 col-xl-10'>
      <!-- https://tabler.io/admin-template/preview -->
      <div class='card'>
        <div class='card-table'>
          <div class='card-header pe-0'>
            <div class='row w-full align-items-center'>
              <div class='col'>
                <div class='d-flex align-items-center'>
                  <h2 class='mb-0'>Операции</h2>
                  <PlaceholderLoading v-if='isQuiteLoading' class='spinner-border-sm ms-2' />
                </div>
              </div>
              <div class='col-md-auto col-sm-12'>
                <div class='ms-auto d-flex flex-wrap btn-list'>
                  <div
                    class='input-group input-group-flat'
                    :class='{
                      "w-auto" : !isMobile,
                      "mt-1" : isMobile,
                     }'
                  >
                    <span class='input-group-text'>
                      <IconSearch size='20' stroke-width='1' />
                    </span>

                    <input
                      id='advanced-table-search'
                      v-model='description'
                      type='text'
                      class='form-control ps-2'
                      placeholder='Поиск по описанию'
                      @keyup.enter='onDescriptionSearch'
                    >
                    <span class='input-group-text'>
                      <kbd>Enter</kbd>
                    </span>
                  </div>

                  <div
                    class='d-flex justify-content-between'
                    :class='{ "w-100": isMobile }'
                  >
                    <div class='d-flex gap-2'>
                      <button
                        class='btn btn-outline btn-success'
                        type='button'
                        @click='isMobile ? openCreateMobile(KIND_INCOME) : openCreate(KIND_INCOME)'
                      >
                        <IconArrowUp stroke-width='2' />
                      </button>
                      <button
                        class='btn btn-outline btn-secondary'
                        type='button'
                        @click='openCreateTransfer()'
                      >
                        <IconArrowsRightLeft stroke-width='2' />
                      </button>
                      <button
                        class='btn btn-primary'
                        type='button'
                        @click='isMobile ? openCreateMobile(KIND_EXPENSE) : openCreate(KIND_EXPENSE)'
                      >
                        <IconArrowDown stroke-width='2' />
                      </button>
                    </div>
                    <button
                      v-if='isMobile'
                      class='btn btn-ghost-secondary'
                      type='button'
                      @click='isShowMobileFilters = true'
                    >
                      <IconFilter stroke-width='2' />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <FilterBadges
            border-class='border-bottom'
            :period-name='periodName'
            :description='filters.description'
            :kinds='selectedKinds'
            :accounts='selectedAccounts'
            :categories='selectedCategories'
            :projects='selectedProjects'
            :properties='selectedProperties'
            @period-clear='onPeriodClear'
            @description-clear='clearDescriptionSearch'
            @kind-click='onKindClick'
            @account-click='onAccountClick'
            @category-click='onCategoryClick'
            @project-click='onProjectClick'
            @property-click='onPropertyClick'
            @clear-all='clearAllFilters'
          />

          <div v-if='isLoading' class='card-body text-center'>
            <PlaceholderLoading />
          </div>

          <div v-if='!isLoading && isMobile'>
            <TransactionItem
              v-for='(item, index) in transactions'
              :key='item.id'
              :transaction='item'
              is-mobile
              is-show-copy
              is-clickable
              :is-last='index === transactions.length - 1'
              @edit='openEdit'
              @copy='openCopy'
              @delete='destroy'
              @account-click='onAccountClick'
              @project-click='onProjectClick'
              @property-click='onPropertyClick'
              @category-click='onCategoryClick'
            />
            <div v-if='isEmpty' class='text-secondary text-center mt-3 mb-3'>
              Похоже таких операций ещё нет
            </div>

            <button
              v-else-if='transactions.length'
              class='btn btn-outline-secondary w-100 border-0'
              :disabled='!hasMore || isLoadingMore || isQuiteLoading'
              @click='loadMore'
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

          <div v-if='!isLoading && !isMobile' class='advanced-table'>
            <div class='table-responsive'>
              <table class='table table-vcenter table-selectable'>
                <thead>
                  <tr>
                    <th class='w-1 text-nowrap'>Дата</th>
                    <th class='w-1 text-nowrap text-end'>Величина</th>
                    <th class='w-1 text-nowrap'>Счёт</th>
                    <th>Категории</th>
                    <th>Описание</th>
                    <th class='w-1'/>
                  </tr>
                </thead>
                <tbody class='table-tbody'>
                  <TransactionItem
                    v-for='item in transactions'
                    :key='item.id'
                    :transaction='item'
                    is-clickable
                    is-show-copy
                    @edit='openEdit'
                    @copy='openCopy'
                    @delete='destroy'
                    @account-click='onAccountClick'
                    @project-click='onProjectClick'
                    @property-click='onPropertyClick'
                    @category-click='onCategoryClick'
                  />
                </tbody>
              </table>
            </div>

            <div v-if='isEmpty' class='card-footer bg-transparent'>
              <div class='text-secondary'>
                Похоже таких операций ещё нет
              </div>
            </div>
            <div v-else-if='transactions.length' class='card-footer bg-transparent border-top'>
              <button
                class='btn btn-action btn-sm text-secondary w-100 border-0 p-2'
                :disabled='!hasMore || isLoadingMore || isQuiteLoading'
                @click='loadMore'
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

          <div v-if='loadError' class='m-3 d-flex justify-content-between align-items-center'>
            <span class='text-danger'>Ошибка: Не удалось загрузить операции</span>
            <button class='btn btn-sm btn-outline-danger' type='button' @click='retry'>
              Повторить
            </button>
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
          <FilterPeriod
            v-if='filter === "period"'
            @drag-start='onFilterDragStart("period", $event)'
            @drag-end='onFilterDragEnd'
          />

          <FilterKinds
            v-else-if='filter === "kinds"'
            :is-loading='!isLoaded'
            @update:items='onKindsChange'
            @drag-start='onFilterDragStart("kinds", $event)'
            @drag-end='onFilterDragEnd'
          />

          <FilterAccounts
            v-else-if='filter === "accounts"'
            :reload='transactionEventTicks'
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