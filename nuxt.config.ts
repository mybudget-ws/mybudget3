import { readdir } from 'node:fs/promises';
import { resolve } from 'node:path';

export default defineNuxtConfig({
  compatibilityDate: '2025-05-15',
  devtools: { enabled: true },
  modules: [
    '@nuxtjs/sitemap',
    '@nuxt/eslint',
  ],
  plugins: [{ src: '~/plugins/tabler.client.ts', mode: 'client' }],
  runtimeConfig: {
    public: {
      apiBaseUrl: process.env.API_BASE_URL || 'https://api.mybudget.ws',
    }
  },
  app: {
    head: {
      title: 'myBudget',
      htmlAttrs: { lang: 'ru' },
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'robots',
          content: 'noindex, follow',
          key: 'robots',
        },
      ],
      link: [
        {
          rel: 'stylesheet',
          href: '/tabler.min.css',
        },
        {
          rel: 'stylesheet',
          href: '/tabler-themes.css',
        }
      ],
      script: []
    },
    baseURL: '/',
  },
  ssr: false,
  experimental: {
    defaults: {
      nuxtLink: {
        trailingSlash: 'append',
      },
    },
  },
  site: {
    url: 'https://mybudget.ws',
    trailingSlash: true,
  },
  sitemap: {
    xsl: false,
    excludeAppSources: true,
    urls: async () => {
      const blogDirectory = resolve('content/blog');
      const files: string[] = await readdir(blogDirectory);

      return [
        '/',
        '/blog/',
        ...files
          .filter(file => file.endsWith('.md'))
          .map(file => `/blog/${file.replace(/\.md$/, '')}/`),
      ];
    },
  },
})
