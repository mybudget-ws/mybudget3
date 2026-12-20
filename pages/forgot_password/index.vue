<script setup>
import api from '~/lib/api';

// Токен Cloudflare Turnstile (одноразовый, живёт ~300 секунд).
const turnstileToken = ref('');
// Ссылка на компонент капчи — для сброса виджета после неудачной отправки.
const captchaRef = ref(null);

const email = ref('');
const isSubmitting = ref(false);
const isApiError = ref(false);
const isSuccess = ref(false);
const serverError = ref(null);

const errorMessage = computed(() => {
  if (isApiError.value) {
    return 'Ошибка сервера. Попробуйте повторить операцию, или обратитесь в поддержку.';
  }
  if (serverError.value) {
    return serverError.value;
  }
  return undefined;
});

const onSubmit = async (event) => {
  event.preventDefault();

  // Без валидного токена Turnstile не отправляем запрос —
  // бэкенд в любом случае отклонит, но не стоит его звать зря.
  if (!turnstileToken.value) {
    serverError.value = 'Пройдите проверку (Cloudflare Turnstile) перед отправкой формы';
    return;
  }

  isSubmitting.value = true;
  isApiError.value = false;
  isSuccess.value = false;
  serverError.value = null;

  try {
    const result = await api.forgotPassword(
      email.value,
      turnstileToken.value
    );
    if (result && result.isSuccess) {
      // Код отправлен на почту. Токен Turnstile одноразовый —
      // сбрасываем виджет, чтобы избежать повторного использования.
      isSuccess.value = true;
      captchaRef.value?.reset();
      return;
    }
    // Сервер вернул ошибку (например, email не найден) — сбрасываем виджет:
    // токен одноразовый, при повторной отправке siteverify вернёт timeout-or-duplicate.
    serverError.value = result?.error;
    captchaRef.value?.reset();
  } catch (err) {
    console.error(err);
    isApiError.value = true;
    captchaRef.value?.reset();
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

          <!-- Успешно: код отправлен на почту -->
          <AlertSuccess
            v-if='isSuccess'
            title='Код отправлен'
            description='Проверьте почту — мы прислали туда одноразовый код для сброса пароля.'
          />

          <!-- Форма запроса кода восстановления -->
          <template v-else>
            <p class='text-secondary mb-4'>
              Укажите почту, которую использовали при регистрации: мы пришлем
              на нее одноразовый код для сброса пароля
            </p>
            <form autocomplete='off' @submit='onSubmit'>
              <div class='mb-3'>
                <Label required>Email</Label>
                <Input
                  v-model='email'
                  type='email'
                  placeholder='мой@email.ru'
                  required
                  :disabled='isSubmitting'
                  :is-error='!!serverError || isApiError'
                  :error-text='errorMessage'
                />
              </div>
              <!-- Cloudflare Turnstile: виджет рендерится компонентом,
                   токен приходит через v-model -->
              <Captcha
                ref='captchaRef'
                v-model='turnstileToken'
                action='forgot_password'
                class='mt-3'
              />
              <div class='form-footer'>
                <Button
                  type='submit'
                  class='btn-primary w-100'
                  :loading='isSubmitting'
                >
                  Продолжить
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
