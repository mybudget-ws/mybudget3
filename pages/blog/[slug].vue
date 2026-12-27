<script setup>
import { useBlog } from '~/composables/useBlog';

const route = useRoute();
const { getPost } = useBlog();

const post = getPost(route.params.slug);

if (!post) {
  throw createError({
    statusCode: 404,
    statusMessage: 'Статья не найдена',
  });
}

useSeoMeta({
  title: post.title,
  description: post.description,
  robots: 'index, follow',
  ogTitle: post.title,
  ogDescription: post.description,
  ogType: 'article',
});

useHead({
  link: [
    {
      rel: 'canonical',
      href: `https://mybudget.ws/blog/${post.slug}/`,
    },
  ],
});
</script>

<template>
  <article class='blog-content'>
    <div class='mb-4'>
      <NuxtLink
        to='/blog/'
        class='link-secondary text-decoration-none'
      >
        ← Назад
      </NuxtLink>
    </div>

    <h1 class='mb-3'>
      {{ post.title }}
    </h1>

    <div class='text-secondary mb-4'>
      {{ new Intl.DateTimeFormat('ru-RU', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date(`${post.date}T00:00:00`)) }}
    </div>

    <div class='card'>
      <div class='card-body'>
        <div
          class='prose'
          v-html='post.html'
        />
      </div>
    </div>
  </article>
</template>

<style>
.prose img {
  display: block;
  max-width: 100%;
  height: auto;
  margin: 1.5rem auto;
  border-radius: 0.5rem;
}
</style>
