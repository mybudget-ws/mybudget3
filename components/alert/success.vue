<script setup>
import { IconCheck } from '@tabler/icons-vue';

defineProps({
  title: {
    type: String,
    default: null,
  },
  description: {
    type: String,
    default: null,
  },
});
</script>

<template>
  <div class='alert alert-success' role='alert'>
    <div class='alert-icon'>
      <IconCheck stroke-width='1.4' />
    </div>

    <div>
      <h4 v-if='title' class='alert-heading'>
        {{ title }}
      </h4>

      <div v-if='description' class='alert-description'>
        {{ description }}
      </div>
    </div>
  </div>
</template>
