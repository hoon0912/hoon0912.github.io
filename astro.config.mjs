import { defineConfig } from 'astro/config';

// 하위 경로에 배포할 때는 BASE_PATH=/저장소이름 으로 빌드한다.
export default defineConfig({
  site: process.env.SITE_URL || 'https://hoon0912.github.io',
  base: process.env.BASE_PATH || '/',
  trailingSlash: 'always',
  devToolbar: { enabled: false },
  build: { inlineStylesheets: 'always' },
});
