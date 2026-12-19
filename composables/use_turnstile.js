import { ref } from 'vue';

/**
 * Ожидает появления window.turnstile (скрипт грузится асинхронно из nuxt.config).
 * @returns {Promise<Object>} объект API Turnstile.
 */
function waitForTurnstile() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Turnstile доступен только на клиенте'));
  }
  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }

  return new Promise((resolve, reject) => {
    const startedAt = Date.now();
    const timer = setInterval(() => {
      if (window.turnstile) {
        clearInterval(timer);
        resolve(window.turnstile);
      } else if (Date.now() - startedAt > 10000) {
        clearInterval(timer);
        reject(new Error('Turnstile не загрузился за 10 секунд'));
      }
    }, 50);
  });
}

/**
 * Инкапсулирует рендер Cloudflare Turnstile (режим managed) в контейнер.
 * @param {Object} [options]
 * @param {string} [options.action='register'] метка действия (например 'register').
 * @returns {{
 *   token: Ref<string>,
 *   render: (el: HTMLElement) => Promise<void>,
 *   reset: () => void,
 *   destroy: () => void
 * }}
 */
export function useTurnstile({ action = 'register' } = {}) {
  const config = useRuntimeConfig();
  const token = ref('');
  let widgetId = null;

  /**
   * Отрисовывает виджет в DOM-элемент.
   * @param {HTMLElement} el - контейнер для виджета.
   * @returns {Promise<void>}
   */
  const render = async (el) => {
    if (!el) return;

    const sitekey = config.public.turnstileSiteKey;
    const api = await waitForTurnstile();

    // Очищаем предыдущий виджет, если он был (повторный рендер, смена action и т.п.)
    destroy();

    widgetId = api.render(el, {
      sitekey,
      action,
      theme: 'light',
      callback: (response) => {
        token.value = response;
      },
      'error-callback': () => {
        token.value = '';
      },
      'expired-callback': () => {
        token.value = '';
      }
    });

    // По умолчанию токен пуст, до получения ответа от виджета
    token.value = '';
  };

  /**
   * Сбрасывает виджет после неудачной попытки — пользователь заполнит заново.
   */
  const reset = () => {
    if (widgetId != null && window.turnstile) {
      window.turnstile.reset(widgetId);
    }
    token.value = '';
  };

  /**
   * Уничтожает виджет (при unmount).
   */
  const destroy = () => {
    if (widgetId != null && window.turnstile) {
      window.turnstile.remove(widgetId);
      widgetId = null;
    }
  };

  onMounted(() => {}); // no-op, чтобы Nuxt автоимпорт подхватывал
  onBeforeUnmount(destroy);

  return { token, render, reset, destroy };
}
