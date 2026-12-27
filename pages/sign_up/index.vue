<script setup>
import api from '~/lib/api';
import { useAuth } from '~/composables/use_auth';
import { MIN_PASSWORD_LENGTH } from '~/lib/consts';

definePageMeta({
  middleware: ['authenticated']
});

const { signIn } = useAuth();

// Токен Cloudflare Turnstile (одноразовый, живёт ~300 секунд).
const turnstileToken = ref('');
// Ссылка на компонент капчи — для сброса виджета после неудачной отправки.
const captchaRef = ref(null);

const email = ref('');
const password = ref('');
const error = ref(null);
// Ошибка короткого пароля — показывается под полем пароля.
const passwordError = ref(null);
const isSubmitting = ref(false);
const isApiError = ref(false);

const isError = computed(() => {
  return isApiError.value || error.value !== null;
});

const errorMessage = computed(() => {
  if (isApiError.value) {
    return 'Ошибка сервера. Попробуйте повторить операцию, или обратитесь в поддержку.';
  }
  if (error.value !== null) {
    return error.value;
  }
  return undefined;
});

const passwordErrorMessage = computed(() => {
  if (passwordError.value) {
    return passwordError.value;
  }
  return undefined;
});

const onSubmit = async (event) => {
  event.preventDefault();

  // Без валидного токена Turnstile не отправляем запрос —
  // бэкенд в любом случае отклонит, но не стоит его звать зря.
  if (!turnstileToken.value) {
    error.value = 'Пройдите проверку (Cloudflare Turnstile) перед отправкой формы';
    return;
  }

  // Клиентская валидация: минимальная длина пароля (как на сервере).
  passwordError.value = null;
  if (password.value.length < MIN_PASSWORD_LENGTH) {
    passwordError.value = `Пароль должен быть не короче ${MIN_PASSWORD_LENGTH} символов`;
    return;
  }

  isSubmitting.value = true;
  isApiError.value = false;
  error.value = null;

  try {
    const result = await api.registration(
      email.value,
      password.value,
      turnstileToken.value
    );
    if (result && result.user && result.user.token) {
      signIn(result.user.token);
      navigateTo('/');
      return;
    }
    // Сервер вернул error — сбрасываем виджет: токен одноразовый,
    // при повторной отправке siteverify вернёт timeout-or-duplicate.
    error.value = result.error;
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
          <h2 class='h2 text-center mb-4'>Регистрация</h2>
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
              <Label required>Пароль</Label>
              <Input
                v-model='password'
                type='password'
                placeholder='мой пароль'
                required
                :disabled='isSubmitting'
                :is-error='isError || !!passwordErrorMessage'
                :error-text='passwordErrorMessage || errorMessage'
              />
            </div>
            <!-- Cloudflare Turnstile: виджет рендерится компонентом,
                 токен приходит через v-model -->
            <Captcha
              ref='captchaRef'
              v-model='turnstileToken'
              action='register'
              class='mt-3'
            />
            <div class='form-footer'>
              <Button
                type='submit'
                class='btn-primary w-100'
                :loading='isSubmitting'
              >
                Создать Мой Бюджет
              </Button>
            </div>
          </form>
        </div>
        <div class='hr-text'>Уже есть аккаунт?</div>
        <div class='card-body'>
          <NuxtLink to='/sign_in' class='btn btn-4 w-100'>
            Войти
          </NuxtLink>
        </div>
      </div>
    </div>
  </div>
</template>
