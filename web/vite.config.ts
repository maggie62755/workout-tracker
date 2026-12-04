import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // 使用相對路徑，部署到 GitHub Pages、Vercel、Cloudflare Pages 皆可直接運行
  base: './',
  server: {
    host: true,
    port: 5173,
  },
});
