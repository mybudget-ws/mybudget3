<script setup>
import api from '~/lib/api';

const route = useRoute();

const password = ref('');
const confirmation = ref('');
// Ошибка валидации на клиенте (например, пароли не совпадают).
const validationError = ref(null);
// Ошибка короткого пароля — показывается под полем нового пароля.
const passwordError = ref(null);
const isSubmitting = ref(false);
const isApiError = ref(false);
const isSuccess = ref(false);
const serverError = ref(null);

// Минимальная длина пароля, как на сервере.
const MIN_PASSWORD_LENGTH = 6;

const passwordErrorMessage = computed(() => {
  if (passwordError.value) {
    return passwordError.value;
  }
  return undefined;
});

const confirmationError = computed(() => {
  if (isApiError.value) {
    return 'Ошибка сервера. Попробуйте повторить операцию, или обратитесь в поддержку.';
  }
  if (validationError.value) {
    return validationError.value;
  }
  if (serverError.value) {
    return serverError.value;
  }
  return undefined;
});

const onSubmit = async (event) => {
  event.preventDefault();

  isSubmitting.value = true;
  isApiError.value = false;
  isSuccess.value = false;
  validationError.value = null;
  serverError.value = null;
  passwordError.value = null;

  // Клиентская валидация: минимальная длина пароля (как на сервере).
  if (password.value.length < MIN_PASSWORD_LENGTH) {
    passwordError.value = `Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов`;
    isSubmitting.value = false;
    return;
  }

  // Клиентская валидация: пароли должны совпадать.
  if (password.value !== confirmation.value) {
    validationError.value = 'Пароли не совпадают';
    isSubmitting.value = false;
    return;
  }

  try {
    const result = await api.resetPassword(
      route.query.reset_password_token,
      password.value,
      confirmation.value
    );
    if (result && result.isSuccess) {
      isSuccess.value = true;
      return;
    }
    // Сервер вернул ошибку (например, ссылка устарела)
    serverError.value = result?.error;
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
            Сброс пароля
          </h2>

          <!-- Успешно: пароль изменён -->
          <AlertSuccess
            v-if='isSuccess'
            title='Готово'
            description='Пароль успешно изменён. Теперь можно войти с новым паролем'
          />

          <!-- Форма нового пароля -->
          <template v-else>
            <p class='text-secondary mb-4'>
              Придумайте новый пароль для входа на сайт
            </p>
            <form autocomplete='off' @submit='onSubmit'>
              <div class='mb-3'>
                <Label required>Новый пароль</Label>
                <Input
                  v-model='password'
                  type='password'
                  placeholder='Мой пароль (минимум 6 символов)'
                  required
                  :disabled='isSubmitting'
                  :is-error='!!passwordErrorMessage'
                  :error-text='passwordErrorMessage'
                />
              </div>
              <div class='mb-3'>
                <Label required>Повторите пароль</Label>
                <Input
                  v-model='confirmation'
                  type='password'
                  placeholder='Мой пароль (минимум 6 символов)'
                  required
                  :disabled='isSubmitting'
                  :is-error='!!confirmationError'
                  :error-text='confirmationError'
                />
              </div>
              <div class='form-footer'>
                <Button
                  type='submit'
                  class='btn-primary w-100'
                  :loading='isSubmitting'
                >
                  Сохранить
                </Button>
              </div>
            </form>
          </template>
        </div>
        <div class='hr-text'>Вспомнили пароль?</div>
        <div class='card-body'>
          <NuxtLink to='/sign_in' class='btn btn-4 w-100'>
            Войти
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
