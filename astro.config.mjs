import { defineConfig } from 'astro/config';

// The CV lives on Google Drive; /cv points there. Keep in sync with `site.cv` in src/site.ts.
const CV = 'https://drive.google.com/file/d/13tZmYCQINCc5MoM5BidR_Jeu7VaXdCP1/view?usp=sharing';

export default defineConfig({
  site: 'https://lwang.dev',
  trailingSlash: 'ignore',
  redirects: { '/cv': CV },
});
