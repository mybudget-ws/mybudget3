<script setup>
import { IconFilter } from '@tabler/icons-vue';
import { useDevice } from '~/composables/use_device';

const route = useRoute();
const { isMobile } = useDevice();

const props = defineProps({
  period: {
    type: String,
    required: true,
  },
  periods: {
    type: Object,
    required: true,
  },
  chart: {
    type: String,
    default: 'balance',
  },
});

const emit = defineEmits([
  'change-period',
  'show-filters',
]);

const tabs = [
  {
    label: 'Баланс',
    path: '/reports',
    chart: 'balance',
  },
  {
    label: 'Операции',
    path: '/reports/transactions',
    chart: 'transactions',
  },
];

const tabLink = (tab) => ({
  path: tab.path,
  query: {
    ...route.query,
    ...(props.period ? { period: props.period } : {}),
    chart: tab.chart,
  },
});
</script>

<template>
  <div class='card-header'>
    <template v-if='isMobile'>
      <div class='w-100 d-flex flex-column'>
        <div class='d-flex align-items-center justify-content-between'>
          <h2 class='my-2'>Отчёты</h2>

          <button
            class='btn btn-ghost-secondary'
            type='button'
            @click='emit("show-filters")'
          >
            <IconFilter stroke-width='2' />
          </button>
        </div>

        <nav class='nav nav-segmented w-100 mt-3' role='tablist'>
          <button
            v-for='[key, label] in Object.entries(periods)'
            :key='key'
            class='nav-link'
            :class='{ active: period === key }'
            @click='emit("change-period", key)'
          >
            {{ label }}
          </button>
        </nav>
      </div>
    </template>

    <template v-else>
      <h2 class='my-2'>Отчёты</h2>

      <div class='card-actions'>
        <nav class='nav nav-segmented w-100' role='tablist'>
          <button
            v-for='[key, label] in Object.entries(periods)'
            :key='key'
            class='nav-link'
            :class='{ active: period === key }'
            @click='emit("change-period", key)'
          >
            {{ label }}
          </button>
        </nav>
      </div>
    </template>
  </div>

  <div class='card-header p-0 position-relative'>
    <ul class='nav nav-tabs card-header-tabs bg-light w-100 m-0 pe-5 px-3 pt-2 rounded-0'>
      <li
        v-for='tab in tabs'
        :key='tab.chart'
        class='nav-item'
      >
        <NuxtLink
          :to='tabLink(tab)'
          class='nav-link text-dark'
          :class='{ active: chart === tab.chart }'
        >
          {{ tab.label }}
        </NuxtLink>
      </li>
    </ul>

    <div class='position-absolute top-0 end-0 h-100 d-flex align-items-center pe-3'>
      <slot />
    </div>
  </div>
</template>
