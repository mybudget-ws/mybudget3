import { defineNuxtPlugin } from '#app'
import { Tooltip } from '@tabler/core'

const DEFAULT_TOOLTIP_SHOW = 1000
const DEFAULT_TOOLTIP_HIDE = 100

type TooltipElement = HTMLElement & {
  _tooltip?: InstanceType<typeof Tooltip>
}

export default defineNuxtPlugin(nuxtApp => {
  nuxtApp.vueApp.directive('tooltip', {
    mounted(el: TooltipElement, binding) {
      createTooltip(el, binding)
    },

    updated(el: TooltipElement, binding) {
      if (
        binding.value !== binding.oldValue ||
        binding.arg !== binding.oldArg
      ) {
        el._tooltip?.dispose()
        createTooltip(el, binding)
      }
    },

    unmounted(el: TooltipElement) {
      try {
        el._tooltip?.dispose()
      } catch {
        // Игнорируем ошибки Tabler при unmount race condition
      } finally {
        el._tooltip = undefined
      }
    }
  })
})

function createTooltip(el: TooltipElement, binding) {
  const modifiers = binding.modifiers || {}
  const placement = binding.arg || 'auto'

  let title = ''

  if (typeof binding.value === 'string') {
    title = binding.value
  } else if (binding.value?.title) {
    title = binding.value.title
  }

  const options: any = { placement, title }

  if (modifiers.delay) {
    const delay = binding.value?.delay

    if (typeof delay === 'number') {
      options.delay = {
        show: delay,
        hide: DEFAULT_TOOLTIP_HIDE
      }
    } else if (typeof delay === 'object' && delay !== null) {
      options.delay = {
        show: delay.show ?? DEFAULT_TOOLTIP_SHOW,
        hide: delay.hide ?? DEFAULT_TOOLTIP_HIDE
      }
    }
  } else {
    options.delay = {
      show: DEFAULT_TOOLTIP_SHOW,
      hide: DEFAULT_TOOLTIP_HIDE
    }
  }

  el._tooltip = new Tooltip(el, options)
}