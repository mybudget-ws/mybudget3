<script setup>
import api from '~/lib/api';
import { useAuth } from '~/composables/use_auth';
import { currenciesDisplayItemsMini } from '~/lib/helper_ui';

const emit = defineEmits(['change']);

const { token } = useAuth();

const currencies = ref([]);
const selectedCurrency = ref(null);
const isLoading = ref(true);
const isSaving = ref(false);

const currenciesOptions = computed(
  () => currenciesDisplayItemsMini(currencies.value)
);

const load = async () => {
  try {
    const [profile, currencyList] = await Promise.all([
      api.fetchProfile(token.value),
      api.currencies(),
    ]);

    currencies.value = currencyList;
    selectedCurrency.value = profile.defaultCurrency?.name;

    emit('change', selectedCurrency.value);
  } catch (err) {
    console.error(err);
  } finally {
    isLoading.value = false;
  }
};

const onChange = async (currency) => {
  if (!currency || currency === selectedCurrency.value) return;

  isSaving.value = true;

  try {
    await api.updateProfile(token.value, { currency });

    selectedCurrency.value = currency;
    emit('change', currency);
  } catch (err) {
    console.error(err);
  } finally {
    isSaving.value = false;
  }
};

onMounted(() => {
  if (token.value) load();
});
</script>

<template>
  <select
    v-if='!isLoading'
    class='form-select form-select-sm w-auto ms-auto'
    :value='selectedCurrency ?? ""'
    :disabled='!currencies.length || isSaving'
    @change='onChange($event.target.value)'
  >
    <option
      v-for='currency in currenciesOptions'
      :key='currency.value'
      :value='currency.value'
    >
      {{ currency.name }}
    </option>
  </select>
</template>
