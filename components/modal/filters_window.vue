<script setup>
const props = defineProps({
  isLoaded: {
    type: Boolean,
    default: false,
  },
  transactionEventTicks: {
    type: Number,
    default: 0,
  },
  showPeriod: {
    type: Boolean,
    default: true,
  },
});

const emit = defineEmits([
  'close',
  'kinds-change',
  'accounts-change',
  'categories-change',
  'projects-change',
  'properties-change',
]);

const {
  filterOrder,
  draggedFilter,
  moveFilter,
  saveFilterOrder,
} = useFilterOrder({
  exclude: props.showPeriod ? [] : ['period'],
});

const filterElements = new Map();
const modalBody = ref(null);

let activePointerId = null;
let activeHandle = null;

const setFilterElement = (filter, element) => {
  if (element) {
    filterElements.set(filter, element);
  } else {
    filterElements.delete(filter);
  }
};

const getFilterAtPoint = (y) => {
  for (const filter of filterOrder.value) {
    if (filter === draggedFilter.value) continue;

    const element = filterElements.get(filter);

    if (!element) continue;

    const rect = element.getBoundingClientRect();

    if (y >= rect.top && y <= rect.bottom) {
      return filter;
    }
  }

  return null;
};

const autoScroll = (y) => {
  const element = modalBody.value;

  if (!element) return;

  const rect = element.getBoundingClientRect();
  const edgeSize = 60;
  const maxSpeed = 14;

  if (y < rect.top + edgeSize) {
    const distance = rect.top + edgeSize - y;
    element.scrollTop -= Math.min(maxSpeed, Math.ceil(distance / 4));
  } else if (y > rect.bottom - edgeSize) {
    const distance = y - (rect.bottom - edgeSize);
    element.scrollTop += Math.min(maxSpeed, Math.ceil(distance / 4));
  }
};

const onPointerMove = (event) => {
  if (activePointerId !== event.pointerId) return;
  if (!draggedFilter.value) return;

  event.preventDefault();

  autoScroll(event.clientY);

  const filter = getFilterAtPoint(event.clientY);

  if (filter) {
    moveFilter(filter);
  }
};

const finishDragging = (event) => {
  if (activePointerId !== event.pointerId) return;

  saveFilterOrder();

  if (activeHandle?.hasPointerCapture(event.pointerId)) {
    activeHandle.releasePointerCapture(event.pointerId);
  }

  draggedFilter.value = null;
  activePointerId = null;
  activeHandle = null;

  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', finishDragging);
  window.removeEventListener('pointercancel', finishDragging);
};

const onPointerDown = (filter, event) => {
  if (activePointerId !== null) return;
  if (event.pointerType === 'mouse' && event.button !== 0) return;

  const handle = event.target.closest('.filter-drag-handle');

  if (!handle) return;

  activePointerId = event.pointerId;
  activeHandle = handle;

  draggedFilter.value = filter;

  event.preventDefault();

  handle.setPointerCapture(event.pointerId);

  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', finishDragging);
  window.addEventListener('pointercancel', finishDragging);
};

onUnmounted(() => {
  if (
    activePointerId !== null &&
    activeHandle?.hasPointerCapture(activePointerId)
  ) {
    activeHandle.releasePointerCapture(activePointerId);
  }

  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', finishDragging);
  window.removeEventListener('pointercancel', finishDragging);

  draggedFilter.value = null;
  activePointerId = null;
  activeHandle = null;
});
</script>

<template>
  <ModalBase @close='emit("close")'>
    <div class='modal-header'>
      <h5 class='modal-title'>Фильтры</h5>

      <button
        class='btn-close'
        type='button'
        @click='emit("close")'
      />
    </div>

    <div ref='modalBody' class='modal-body'>
      <div class='row'>
        <div class='col-12'>
          <div
            v-for='filter in filterOrder'
            :key='filter'
            :ref='(element) => setFilterElement(filter, element)'
            class='mobile-filter-item'
          >
            <FilterPeriod
              v-if='props.showPeriod && filter === "period"'
              :mobile-drag-handle='true'
              @pointerdown='onPointerDown("period", $event)'
            />

            <FilterKinds
              v-else-if='filter === "kinds"'
              :is-loading='!props.isLoaded'
              :mobile-drag-handle='true'
              @update:items='emit("kinds-change", $event)'
              @pointerdown='onPointerDown("kinds", $event)'
            />

            <FilterAccounts
              v-else-if='filter === "accounts"'
              :reload='props.transactionEventTicks'
              :mobile-drag-handle='true'
              @update:items='emit("accounts-change", $event)'
              @pointerdown='onPointerDown("accounts", $event)'
            />

            <FilterCategories
              v-else-if='filter === "categories"'
              :mobile-drag-handle='true'
              @update:items='emit("categories-change", $event)'
              @pointerdown='onPointerDown("categories", $event)'
            />

            <FilterProjects
              v-else-if='filter === "projects"'
              :mobile-drag-handle='true'
              @update:items='emit("projects-change", $event)'
              @pointerdown='onPointerDown("projects", $event)'
            />

            <FilterProperties
              v-else-if='filter === "properties"'
              :mobile-drag-handle='true'
              @update:items='emit("properties-change", $event)'
              @pointerdown='onPointerDown("properties", $event)'
            />
          </div>
        </div>
      </div>
    </div>

    <div class='modal-footer'>
      <button
        type='button'
        class='btn btn-primary'
        @click='emit("close")'
      >
        Закрыть
      </button>
    </div>
  </ModalBase>
</template>

<style scoped>
.mobile-filter-item {
  position: relative;
}
</style>
