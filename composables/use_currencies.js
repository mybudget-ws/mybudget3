import api from '~/lib/api';

const CACHE_TTL = 12 * 60 * 60 * 1000;
const pendingRequests = new WeakMap();

export const useCurrencies = () => {
  const nuxtApp = useNuxtApp();

  const cache = useState('currencies-cache', () => ({
    items: [],
    cachedAt: 0,
  }));

  const isLoading = useState('currencies-loading', () => false);

  const loadCurrencies = async (force = false) => {
    const isCacheValid = (
      cache.value.items.length > 0 &&
      Date.now() - cache.value.cachedAt < CACHE_TTL
    );

    if (!force && isCacheValid) {
      return cache.value.items;
    }

    const pending = pendingRequests.get(nuxtApp);

    if (pending) {
      return pending;
    }

    isLoading.value = true;

    const request = (async () => {
      try {
        const result = await api.currencies();

        if (result) {
          cache.value = {
            items: result,
            cachedAt: Date.now(),
          };
        }

        return cache.value.items;
      } finally {
        isLoading.value = false;
        pendingRequests.delete(nuxtApp);
      }
    })();

    pendingRequests.set(nuxtApp, request);

    return request;
  };

  return {
    currencies: computed(() => cache.value.items),
    isLoading,
    loadCurrencies,
  };
};
