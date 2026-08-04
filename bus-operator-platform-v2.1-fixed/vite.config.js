import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  server: {
    host: true,
    proxy: {
      '/bustimes-dev': {
        target: 'https://bustimes.org',
        changeOrigin: true,
        rewrite: path => path.replace(/^\/bustimes-dev/, ''),
      },
    },
  },
})
