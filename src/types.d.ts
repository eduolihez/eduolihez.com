// Modulos que TypeScript no sabe resolver solo.

// Los .astro que importan los tests (el Container API los renderiza).
declare module '*.astro' {
  const Component: import('astro/runtime/server/index.js').AstroComponentFactory;
  export default Component;
}

// Solo existe en el runtime de Workers; en los tests lo sustituye worker/test-email.ts.
declare module 'cloudflare:email' {
  export class EmailMessage {
    constructor(from: string, to: string, raw: string);
    readonly from: string;
    readonly to: string;
  }
}
