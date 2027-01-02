<script setup>
import { IconDeviceGamepad2Filled } from '@tabler/icons-vue';
</script>

<template>
  <div class='container-xl py-4'>
    <div class='mb-4'>
      <h1 class='h2 mb-1'>Игры</h1>
      <div class='text-secondary'>
        Выберите игру
      </div>
    </div>

    <div class='row row-cards'>
      <div class='col-12 col-sm-6 col-lg-4'>
        <NuxtLink to='/games/tetris' class='card card-link'>
          <div class='card-body'>
            <div class='d-flex align-items-center gap-3 mb-3'>
              <span class='avatar avatar-lg bg-primary-lt'>
                <IconDeviceGamepad2Filled size='28' />
              </span>

              <div>
                <h2 class='h3 mb-1'>Тетрис</h2>
                <div class='text-secondary small'>
                  Классическая игра
                </div>
              </div>
            </div>

            <p class='text-secondary mb-0'>
              Собирайте линии из падающих фигур,
              набирайте очки и устанавливайте рекорды.
            </p>
          </div>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
