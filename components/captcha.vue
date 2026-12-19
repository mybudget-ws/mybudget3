<script setup lang='ts'>
import { useTurnstile } from '~/composables/use_turnstile'
const model = defineModel<String>({ default: '' })
const container = ref<HTMLElement | null>(null)
const { token, reset } = useTurnstile(container)

watch(token, (value) => (model.value = value))
defineExpose({ reset })
</script>

<template>
  <div ref='container' />
</template>
