/**
 * admin.ts - Barrel del panel /admin. El codigo vive en ./admin/ (router, layout,
 * styles, components, pages, actions, queries); aqui solo se reexporta lo que
 * importan index.ts y los tests.
 */
export { handleAdmin, type AdminDeps, type AdminEnv } from './admin/router';
export { bars, esc } from './admin/components';
