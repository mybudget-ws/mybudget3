<script setup>
import api from '~/lib/api';

const route = useRoute()
const password = ref('')
const confirmation = ref('')
const message = ref('')

async function submit() {
  const res = await api.resetPassword(
    route.query.reset_password_token,
    password.value,
    confirmation.value,
  );
  message.value = res.errors?.[0]?.message || res.data.updatePassword.error || 'Пароль изменён'
}
</script>

<template>
  <form @submit.prevent='submit'>
    <input v-model='password' type='password' placeholder='Новый пароль' >
    <input v-model='confirmation' type='password' placeholder='Повторите пароль' >
    <button>Сохранить</button>
    <p>{{ message }}</p>
  </form>
</template>
