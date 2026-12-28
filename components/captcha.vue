<script setup lang='ts'>
import { useTurnstile } from '~/composables/use_turnstile'

const props = defineProps({
  action: {
    type: String,
    default: null,
  },
});

const model = defineModel<String>({ default: '' })
const container = ref<HTMLElement | null>(null)
const { token, reset } = useTurnstile(container, { action: props.action })

watch(token, (value) => (model.value = value))
defineExpose({ reset })
</script>

<template>
  <div ref='container' />
</template>
