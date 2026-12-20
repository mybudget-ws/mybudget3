<template>
  <div class='page page-center'>
    <div class='container container-tight py-4'>
      <div class='card card-md'>
        <div class='card-body'>
          <h2 class='h2 text-center mb-4'>
            Сброс пароля
          </h2>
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
                :is-error='isError'
              />
            </div>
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
