<script setup>
defineProps({
  lines: {
    type: Number,
    default: 4,
  },
});

const widths = [10, 12, 11, 8];
const getWidth = (index) => `col-${widths[index % widths.length]}`;
</script>

<template>
  <div class='card-body text-start placeholder-glow'>
    <div class='placeholder col-9 mb-2' />

    <div
      v-for='(_, index) in lines'
      :key='index'
      class='placeholder placeholder-xs'
      :class='getWidth(index)'
    />
  </div>
</template>