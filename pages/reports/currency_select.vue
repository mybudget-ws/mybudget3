<script setup>
import api from '~/lib/api';
import { useAuth } from '~/composables/use_auth';
import { useCurrencies } from '~/composables/use_currencies';
import {
  currenciesDisplayItems,
  currenciesDisplayItemsMini
} from '~/lib/helper_ui';

const props = defineProps({
  mini: {
    type: Boolean,
    default: false
  },
  autoSave: {
    type: Boolean,
    default: true
  },
  modelValue: {
    type: String,
    default: null
  }
});

const emit = defineEmits(['update:modelValue', 'change']);

const { token } = useAuth();

const {
  currencies,
  loadCurrencies
} = useCurrencies();

const selectedCurrency = ref(props.modelValue);
const isLoading = ref(!currencies.value.length);
const isSaving = ref(false);

const currenciesOptions = computed(() => {
  const formatter = props.mini
    ? currenciesDisplayItemsMini
    : currenciesDisplayItems;

  return formatter(currencies.value);
});

const load = async () => {
  try {
    const [profile] = await Promise.all([
      api.fetchProfile(token.value),
      loadCurrencies()
    ]);

    selectedCurrency.value =
      props.modelValue ?? profile.defaultCurrency?.name;

    emit('update:modelValue', selectedCurrency.value);
    emit('change', selectedCurrency.value);
  } catch (err) {
    console.error(err);
  } finally {
    isLoading.value = false;
  }
};

const onChange = async (currency) => {
  if (!currency || currency === selectedCurrency.value) return;

  if (!props.autoSave) {
    selectedCurrency.value = currency;

    emit('update:modelValue', currency);
    emit('change', currency);

    return;
  }

  isSaving.value = true;

  try {
    await api.updateProfile(token.value, { currency });

    selectedCurrency.value = currency;

    emit('update:modelValue', currency);
    emit('change', currency);
  } catch (err) {
    console.error(err);
  } finally {
    isSaving.value = false;
  }
};

const save = async () => {
  if (!selectedCurrency.value) return false;

  isSaving.value = true;

  try {
    await api.updateProfile(token.value, {
      currency: selectedCurrency.value
    });

    emit('change', selectedCurrency.value);

    return true;
  } catch (err) {
    console.error(err);

    return false;
  } finally {
    isSaving.value = false;
  }
};

defineExpose({
  save,
  isSaving
});

onMounted(() => {
  if (token.value) {
    load();
  } else {
    isLoading.value = false;
  }
});
</script>

<template>
  <div
    v-if='isLoading'
    class='placeholder-glow'
    :class='{ "ms-auto": mini }'
  >
    <span
      class='placeholder rounded'
      :class='mini ? "placeholder-sm" : ""'
      :style='{
        width: mini ? "110px" : "100%",
        height: mini ? "32px" : "39px"
      }'
    />
  </div>

  <select
    v-else
    class='form-select'
    :class='{ "form-select-sm w-auto ms-auto": mini }'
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
