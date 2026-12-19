// composables/use_turnstile.ts
// Интеграция Cloudflare Turnstile в явном режиме (render=explicit).
// Сам скрипт Turnstile загружается глобально в nuxt.config.ts (app.head.script).
// Использование: см. components/captcha.vue — на страницах этот composable
// напрямую не вызывается, работает через компонент <Captcha>.

// Минимальные типы API Turnstile — без внешних пакетов и @types/*
interface TurnstileApi {
  render: (el: HTMLElement, options: Record<string, unknown>) => string
  reset: (widgetId?: string) => void
  remove: (widgetId: string) => void
  getResponse: (widgetId?: string) => string
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

// Скрипт подключён с async/defer — window.turnstile может появиться
// позже, чем сработает onMounted. Ждём его появление с таймаутом.
function waitForTurnstile(timeoutMs = 10_000): Promise<TurnstileApi> {
  return new Promise((resolve, reject) => {
    const started = Date.now()
    const timer = setInterval(() => {
      if (window.turnstile) {
        clearInterval(timer)
        resolve(window.turnstile)
      } else if (Date.now() - started > timeoutMs) {
        clearInterval(timer)
        reject(new Error('Turnstile script failed to load'))
      }
    }, 100)
  })
}

export function useTurnstile(
  container: Ref<HTMLElement | null | undefined>,
  options: {
    // Имя действия (до 32 символов): попадает в аналитику Cloudflare
    // и в ответ siteverify — бэкенд может дополнительно его сверять.
    action?: string
    theme?: 'auto' | 'light' | 'dark'
    size?: 'normal' | 'flexible' | 'compact'
    appearance?: 'always' | 'execute' | 'interaction-only'
  } = {},
) {
  const token = ref('')
  let widgetId: string | undefined

  onMounted(async () => {
    const siteKey = useRuntimeConfig().public.turnstileSiteKey as string
    try {
      const ts = await waitForTurnstile()
      // Компонент мог размонтироваться, пока мы ждали скрипт.
      if (!container.value) return
      widgetId = ts.render(container.value, {
        sitekey: siteKey,
        action: options.action,
        theme: options.theme ?? 'auto',
        size: options.size ?? 'flexible', // растягивается на 100% ширины формы
        appearance: options.appearance ?? 'always',
        callback: (t: string) => (token.value = t),
        'expired-callback': () => (token.value = ''),
        'error-callback': () => (token.value = ''),
      })
    } catch (e) {
      console.error('[turnstile]', e)
    }
  })

  onBeforeUnmount(() => {
    if (widgetId !== undefined) window.turnstile?.remove(widgetId)
  })

  // Сброс: токен одноразовый — вызывать после каждой отправки на бэкенд,
  // иначе siteverify вернёт timeout-or-duplicate.
  function reset() {
    token.value = ''
    if (widgetId !== undefined) window.turnstile?.reset(widgetId)
  }

  return { token, reset }
}
