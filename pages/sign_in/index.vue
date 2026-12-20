<script setup>
  import api from '~/lib/api';
  import { useAuth } from '~/composables/use_auth';

  definePageMeta({
    middleware: ['authenticated']
  });

  const { signIn } = useAuth();
  const email = ref('');
  const password = ref('');
  const isSubmitting = ref(false);
  const isAuthError = ref(false);
  const isApiError = ref(false);

  const isError = computed(() => {
    return isApiError.value || isAuthError.value;
  });

  const errorMessage = computed(() => {
    if (isApiError.value) {
      return 'Ошибка сервера. Попробуйте повторить операцию, или обратитесь в поддержку.';
    }
    if (isAuthError.value) {
      return 'Неправильный email или пароль';
    }
    return undefined;
  });

  const onSubmit = async (event) => {
    event.preventDefault();
    isSubmitting.value = true;
    isAuthError.value = false;
    isApiError.value = false; 

    try {
      const user = await api.login(email.value, password.value);

      if (user && user.token) {
        signIn(user.token);
        navigateTo('/');
      } else {
        isAuthError.value = true;
      }
    } catch (err) {
      console.error(err);
      isApiError.value = true;
    } finally {
      isSubmitting.value = false;
    }
  };
</script>

<template>
  <div class='page page-center'>
    <div class='container container-tight py-4'>
      <div class='card card-md'>
        <div class='card-body'>
          <h2 class='h2 text-center mb-4'>
            Вход в Мой Бюджет
          </h2>
          <form autocomplete='off' @submit='onSubmit'>
            <div class='mb-3'>
              <Label required>Email</Label>
              <Input
                v-model='email'
                type='email'
                placeholder='мой@email.ru'
                required
                :disabled='isSubmitting'
                :is-error='isError'
              />
            </div>
            <div class='mb-2'>
              <Label required>
                Пароль
                <span class='form-label-description'>
                  <NuxtLink to='/forgot_password'>
                    Не помню пароль
                  </NuxtLink>
                </span>
              </Label>
              <Input
                v-model='password'
                type='password'
                placeholder='мой пароль'
                required
                :disabled='isSubmitting'
                :is-error='isError'
                :error-text='errorMessage'
              />
            </div>
            <div class='form-footer'>
              <Button
                type='submit'
                class='btn-primary w-100'
                :loading='isSubmitting'
              >
                Войти
              </Button>
            </div>
          </form>
        </div>
        <div class='hr-text'>Впервые на сайте?</div>
        <div class='card-body'>
          <NuxtLink to='/sign_up' class='btn btn-4 w-100'>
            Зарегистрироваться
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
