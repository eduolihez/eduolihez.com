/// <reference types="vitest/config" />
import { getViteConfig } from 'astro/config';

// Reutiliza el vite.config real del proyecto (plugins, alias) via el helper
// oficial de Astro, en vez de duplicar configuracion en un archivo aparte.
//
// environment: 'jsdom' porque los scripts de cliente (blog.ts, projects.ts,
// certifications.ts) usan document.getElementById/fetch/DOM real. jsdom es
// superconjunto de 'node' para los tests que no tocan el DOM, asi que no hace
// falta un environment distinto por archivo.
export default getViteConfig({
  // `cloudflare:email` solo existe en el runtime de Workers: en los tests se
  // sustituye para poder importar worker/index.ts.
  resolve: { alias: { 'cloudflare:email': new URL('./worker/test-email.ts', import.meta.url).pathname } },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts', 'worker/**/*.test.ts'],
    setupFiles: ['src/test/setup.ts'],
  },
});
