/**
 * Worker de eduolihez.com: sirve el sitio estatico (assets) y se queda solo con
 * lo que los assets no pueden hacer:
 *   - POST /api/contact  (formulario, ver ./contact.ts)
 *   - POST /api/events   (telemetria de proyectos, ver ./ingest.ts)
 *   - POST /api/crowd/query|contribute|report (crowd bypass de NoWait, ver ./crowd.ts)
 *   - GET  /api/cert-pins (certificaciones fijadas desde el panel, ver ./cert-pins.ts)
 *   - GET  /desde/<canal> (origen de la visita, ver ./source.ts)
 *   - GET  /cv/<fichero>.pdf (el CV y su recuento de aperturas, ver ./cv.ts)
 *   - /admin/*           (panel tras Cloudflare Access, ver ./admin.ts)
 *   - 301 de los enlaces antiguos /blog/post/?slug=x a /blog/post/x/ y de /blog/post a /blog/post/
 *   - 410 Gone para las webs retiradas (badaveu, mesbadalona): _redirects no admite 410.
 * Todo lo demas lo resuelve Workers Assets (_headers / _redirects incluidos);
 * ver run_worker_first en wrangler.jsonc.
 */
import { EmailMessage } from 'cloudflare:email';
import { handleContact, type ContactEnv } from './contact';
import { legacyPostRedirect, postSlashRedirect } from './legacy';
import { handleAdmin, type AdminEnv } from './admin';
import { alertFailedPurge, dailyPurge } from './cron';
import { handleCertPins } from './cert-pins';
import { handleSource } from './source';
import { handleCv } from './cv';
import { handleIngest, recordWebEvent, type IngestEnv } from './ingest';
import { handleCrowd, type CrowdEnv } from './crowd';

interface Env extends ContactEnv, IngestEnv, CrowdEnv, AdminEnv {
  ASSETS: { fetch(request: Request): Promise<Response> };
}

/** Mismas rutas que el RedirectMatch 410 del .htaccess antiguo. */
export const GONE_RE = /^\/(projects\/)?(badaveu|mesbadalona)(\/.*)?$/;

export default {
  async fetch(request: Request, env: Env, ctx?: { waitUntil(p: Promise<unknown>): void }): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === '/api/contact') {
      const res = await handleContact(request, env, {
        makeMessage: (from, to, raw) => new EmailMessage(from, to, raw),
      });
      // Telemetria sin datos personales: solo el resultado (para el panel).
      if (request.method === 'POST') {
        const type = res.status === 200 ? 'contact_sent' : res.status >= 500 ? 'contact_failed' : 'contact_rejected';
        const p = recordWebEvent(env.DB, type, { status: res.status });
        if (ctx) ctx.waitUntil(p);
        else await p;
      }
      return res;
    }
    if (url.pathname === '/api/events') return handleIngest(request, env);
    if (url.pathname.startsWith('/api/crowd/')) return handleCrowd(request, env);
    if (url.pathname === '/api/cert-pins') return handleCertPins(request, env.DB);
    if (url.pathname.startsWith('/cv/')) return handleCv(request, env, undefined, ctx);
    if (url.pathname.startsWith('/desde/')) {
      return handleSource(request, env, undefined, ctx);
    }
    if (url.pathname === '/admin' || url.pathname.startsWith('/admin/')) return handleAdmin(request, env);
    const legacy = legacyPostRedirect(url) ?? postSlashRedirect(url);
    if (legacy) return Response.redirect(new URL(legacy, url).toString(), 301);
    if (GONE_RE.test(url.pathname)) {
      const page = await env.ASSETS.fetch(new Request(new URL('/410/', url), { headers: request.headers }));
      return new Response(request.method === 'HEAD' ? null : page.body, {
        status: 410,
        headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      });
    }
    return env.ASSETS.fetch(request);
  },

  /** Cron diario: purga eventos y auditoria (400 dias) y mensajes del buzon (90 dias); ver ./cron.ts. */
  async scheduled(_event: unknown, env: Env): Promise<void> {
    await alertFailedPurge(await dailyPurge(env.DB), env, (from, to, raw) => new EmailMessage(from, to, raw));
  },
};
