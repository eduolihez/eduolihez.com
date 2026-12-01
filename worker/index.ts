/**
 * Worker de eduolihez.com: sirve el sitio estatico (assets) y se queda solo con
 * lo que los assets no pueden hacer:
 *   - POST /api/contact  (formulario, ver ./contact.ts)
 *   - 410 Gone para las webs retiradas (badaveu, mesbadalona): _redirects no admite 410.
 * Todo lo demas lo resuelve Workers Assets (_headers / _redirects incluidos);
 * ver run_worker_first en wrangler.jsonc.
 */
import { EmailMessage } from 'cloudflare:email';
import { handleContact, type ContactEnv } from './contact';

interface Env extends ContactEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

/** Mismas rutas que el RedirectMatch 410 del .htaccess antiguo. */
export const GONE_RE = /^\/(projects\/)?(badaveu|mesbadalona)(\/.*)?$/;

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/contact') {
      return handleContact(request, env, {
        makeMessage: (from, to, raw) => new EmailMessage(from, to, raw),
      });
    }
    if (GONE_RE.test(url.pathname)) {
      const page = await env.ASSETS.fetch(new Request(new URL('/410/', url), { headers: request.headers }));
      return new Response(request.method === 'HEAD' ? null : page.body, {
        status: 410,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    return env.ASSETS.fetch(request);
  },
};
