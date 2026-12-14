
<script setup>
import { useAuth } from '~/composables/use_auth';
import CurrencySelect from '~/pages/reports/currency_select.vue';
import api from '~/lib/api';
definePageMeta({
  middleware: ['authenticated']
});

const { token, isSignedIn, signOut } = useAuth();

const email = ref('');
const selectedCurrency = ref(null);
const currencySelect = ref(null);
const isLoading = ref(true);
const isSaving = ref(false);
const saveError = ref('');
const saveSuccess = ref(false);

let errorTimeoutId;
let successTimeoutId;

const onSignOut = () => {
  signOut();
  navigateTo('/');
};

const showError = (message) => {
  saveError.value = message;

  if (errorTimeoutId) {
    clearTimeout(errorTimeoutId);
  }

  errorTimeoutId = setTimeout(() => {
    saveError.value = '';
  }, 3000);
};

const showSuccess = () => {
  saveSuccess.value = true;

  if (successTimeoutId) {
    clearTimeout(successTimeoutId);
  }

  successTimeoutId = setTimeout(() => {
    saveSuccess.value = false;
  }, 3000);
};

onBeforeUnmount(() => {
  if (errorTimeoutId) {
    clearTimeout(errorTimeoutId);
  }

  if (successTimeoutId) {
    clearTimeout(successTimeoutId);
  }
});

const onSubmit = async () => {
  saveError.value = '';
  saveSuccess.value = false;

  isSaving.value = true;

  try {
    const success = await currencySelect.value?.save();

    if (success) {
      showSuccess();
    } else {
      showError('Не удалось сохранить изменения');
    }
  } catch (e) {
    console.error(e);
    showError('Не удалось сохранить изменения');
  } finally {
    isSaving.value = false;
  }
};

onMounted(async () => {
  try {
    const profile = await api.fetchProfile(token.value);

    email.value = profile.email;
  } catch (e) {
    console.error(e);
  } finally {
    isLoading.value = false;
  }
});
</script>

<template>
  <div class='card'>
    <div class='row g-0'>
      <ProfileMenu />

      <div class='col-sm-12 col-lg-9 col-xl-10'>
        <div class='card-body'>
          <h1>Ваш профиль</h1>

          <PlaceholderLoading v-if='isLoading' />

          <div v-else>
            <div class='row mb-3'>
              <div class='col-md-6 col-lg-4'>
                <Input
                  v-model='email'
                  type='email'
                  disabled
                />
              </div>
            </div>

            <div class='row mb-3'>
              <div class='col-md-6 col-lg-4'>
                <CurrencySelect
                  ref='currencySelect'
                  v-model='selectedCurrency'
                  :auto-save='false'
                />

                <AlertDanger
                  v-if='saveError'
                  class='mt-2'
                  :description='saveError'
                />

                <AlertSuccess
                  v-if='saveSuccess'
                  class='mt-2'
                  description='Валюта успешно сохранена'
                />
              </div>
            </div>

            <Button
              class='btn-primary'
              :loading='isSaving'
              @click='onSubmit'
            >
              Сохранить
            </Button>
          </div>
        </div>
      </div>
    </div>
  </div>

  <div class='d-flex justify-content-end'>
    <Button
      v-if='isSignedIn'
      class='btn-outline-danger mt-3'
      @click='onSignOut'
    >
      Выход
    </Button>
  </div>
</template>
