// @vitest-environment node
import { beforeEach, describe, expect, it } from 'vitest';
import { handleCrowd, QUORUM } from './crowd';
import { dailyPurge } from './cron';
import { makeTestDb } from './test-db';

let db: ReturnType<typeof makeTestDb>;
const NOW = new Date('2026-12-18T10:00:00Z');
const EXT = 'chrome-extension://abcdefghijklmnopabcdefghijklmnop';

const req = (path: 'query' | 'contribute', form: Record<string, string>, ip = '1.1.1.1', headers: Record<string, string> = {}) =>
  new Request(`https://eduolihez.com/api/crowd/${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: EXT, 'CF-Connecting-IP': ip, ...headers },
    body: new URLSearchParams(form).toString(),
  });
const call = (r: Request, env: Record<string, unknown> = {}) => handleCrowd(r, { DB: db, CROWD_PEPPER: 'pepper-de-test', ...env }, { now: () => NOW });
const contribute = (target: string, ip: string, domain = 'tii.la', path = 'abc') =>
  call(req('contribute', { domain, path, target }, ip));

beforeEach(() => {
  db = makeTestDb();
});

describe('handleCrowd', () => {
  it('no sirve un destino hasta el quorum de contribuyentes distintos', async () => {
    await contribute('https://example.com/a', '1.1.1.1');
    let res = await call(req('query', { domain: 'tii.la', path: 'abc' }));
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('');
    for (let i = 2; i <= QUORUM; i++) await contribute('https://example.com/a', `1.1.1.${i}`);
    res = await call(req('query', { domain: 'tii.la', path: 'abc' }));
    expect(await res.text()).toBe('https://example.com/a');
  });

  it('un mismo contribuyente no suma dos veces', async () => {
    for (let i = 0; i < 5; i++) await contribute('https://example.com/a', '9.9.9.9');
    const res = await call(req('query', { domain: 'tii.la', path: 'abc' }));
    expect(await res.text()).toBe('');
  });

  it('gana el destino con mas contribuyentes distintos', async () => {
    for (let i = 1; i <= QUORUM; i++) await contribute('https://mala.example/x', `2.2.2.${i}`);
    for (let i = 1; i <= QUORUM + 1; i++) await contribute('https://buena.example/x', `3.3.3.${i}`);
    const res = await call(req('query', { domain: 'tii.la', path: 'abc' }));
    expect(await res.text()).toBe('https://buena.example/x');
  });

  it('rechaza destinos que no son https publicos', async () => {
    for (const target of ['http://example.com/', 'javascript:alert(1)', 'https://user:pw@example.com/', 'https://127.0.0.1/', 'https://localhost/', 'https://10.0.0.5/', 'https://[::1]/']) {
      const res = await contribute(target, '4.4.4.4');
      expect(res.status, target).toBe(400);
    }
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM crowd_votes').get()).toEqual({ n: 0 });
  });

  it('valida dominio y ruta', async () => {
    expect((await call(req('contribute', { domain: 'no es host', path: 'a', target: 'https://example.com/' }))).status).toBe(400);
    expect((await call(req('contribute', { domain: 'tii.la', path: 'a'.repeat(600), target: 'https://example.com/' }))).status).toBe(400);
    expect((await call(req('query', { domain: 'tii.la' }))).status).toBe(400);
  });

  it('solo acepta peticiones con origen de extension', async () => {
    const sin = new Request('https://eduolihez.com/api/crowd/query', { method: 'POST', body: 'domain=tii.la&path=a' });
    expect((await call(sin)).status).toBe(403);
    const web = req('query', { domain: 'tii.la', path: 'a' }, '1.1.1.1', { Origin: 'https://evil.example' });
    expect((await call(web)).status).toBe(403);
    const ff = req('query', { domain: 'tii.la', path: 'a' }, '1.1.1.1', { Origin: 'moz-extension://11111111-2222-3333-4444-555555555555' });
    expect((await call(ff)).status).toBe(200);
  });

  it('responde 429 si el limitador lo pide y 405/404 fuera de contrato', async () => {
    const limiter = { limit: async () => ({ success: false }) };
    expect((await call(req('query', { domain: 'tii.la', path: 'a' }), { CROWD_LIMITER: limiter })).status).toBe(429);
    expect((await call(new Request('https://eduolihez.com/api/crowd/query', { method: 'GET', headers: { Origin: EXT } }))).status).toBe(405);
    expect((await call(new Request('https://eduolihez.com/api/crowd/otra', { method: 'POST', headers: { Origin: EXT } }))).status).toBe(404);
  });

  it('preflight de extension devuelve CORS exacto, nunca comodin', async () => {
    const res = await call(new Request('https://eduolihez.com/api/crowd/query', { method: 'OPTIONS', headers: { Origin: EXT } }));
    expect(res.status).toBe(204);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(EXT);
  });

  it('guarda solo un hash del contribuyente, nunca la IP', async () => {
    await contribute('https://example.com/a', '5.6.7.8');
    const row = db.raw.prepare('SELECT voter FROM crowd_votes').get() as { voter: string };
    expect(row.voter).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(db.raw.prepare('SELECT * FROM crowd_votes').all())).not.toContain('5.6.7.8');
  });
});

describe('reportes de enlaces rotos / sitios que faltan', () => {
  const report = (form: Record<string, string>, ip = '1.1.1.1', headers: Record<string, string> = {}) =>
    call(
      new Request('https://eduolihez.com/api/crowd/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: EXT, 'CF-Connecting-IP': ip, ...headers },
        body: new URLSearchParams(form).toString(),
      }),
    );

  it('guarda el reporte con dominio y tipo, sin ruta ni IP', async () => {
    const res = await report({ domain: 'Nuevo.Example.com', kind: 'missing' }, '7.7.7.7');
    expect(res.status).toBe(200);
    const rows = db.raw.prepare('SELECT domain, kind, reporter FROM crowd_reports').all() as { domain: string; kind: string; reporter: string }[];
    expect(rows).toHaveLength(1);
    expect(rows[0].domain).toBe('nuevo.example.com');
    expect(rows[0].kind).toBe('missing');
    expect(rows[0].reporter).toMatch(/^[a-f0-9]{64}$/);
    expect(JSON.stringify(rows)).not.toContain('7.7.7.7');
  });

  it('el mismo usuario no suma dos veces el mismo reporte', async () => {
    await report({ domain: 'a.example.com', kind: 'broken' }, '8.8.8.8');
    await report({ domain: 'a.example.com', kind: 'broken' }, '8.8.8.8');
    const n = db.raw.prepare('SELECT COUNT(*) AS n FROM crowd_reports').get() as { n: number };
    expect(n.n).toBe(1);
  });

  it('rechaza tipos y dominios invalidos y exige origen de extension', async () => {
    expect((await report({ domain: 'a.example.com', kind: 'otra' })).status).toBe(400);
    expect((await report({ domain: 'no es host', kind: 'broken' })).status).toBe(400);
    expect((await report({ domain: 'a.example.com', kind: 'broken' }, '1.1.1.1', { Origin: 'https://evil.example' })).status).toBe(403);
    const n = db.raw.prepare('SELECT COUNT(*) AS n FROM crowd_reports').get() as { n: number };
    expect(n.n).toBe(0);
  });
});

describe('endurecimiento del crowd', () => {
  it('las IPs de un mismo /64 IPv6 cuentan como un solo contribuyente', async () => {
    for (let i = 1; i <= 5; i++) await contribute('https://example.com/a', `2001:db8:1:2::${i}`);
    const res = await call(req('query', { domain: 'tii.la', path: 'abc' }));
    expect(await res.text()).toBe('');
  });

  it('sin CROWD_PEPPER el servicio no funciona (503) en vez de hashear sin sal', async () => {
    const r = await handleCrowd(req('query', { domain: 'tii.la', path: 'abc' }), { DB: db }, { now: () => NOW });
    expect(r.status).toBe(503);
  });

  it('un empate entre dos destinos no sirve ninguno', async () => {
    for (let i = 1; i <= QUORUM; i++) await contribute('https://a.example/x', `4.4.4.${i}`);
    for (let i = 1; i <= QUORUM; i++) await contribute('https://b.example/x', `5.5.5.${i}`);
    const res = await call(req('query', { domain: 'tii.la', path: 'abc' }));
    expect(await res.text()).toBe('');
  });

  it('los votos de mas de 30 dias ya no cuentan', async () => {
    for (let i = 1; i <= QUORUM; i++) await contribute('https://example.com/a', `6.6.6.${i}`);
    const later = new Date(NOW.getTime() + 31 * 86400_000);
    const res = await handleCrowd(req('query', { domain: 'tii.la', path: 'abc' }), { DB: db, CROWD_PEPPER: 'pepper-de-test' }, { now: () => later });
    expect(await res.text()).toBe('');
  });

  it('un contribuyente tiene tope diario de aportes', async () => {
    let last = 200;
    for (let i = 0; i < 130; i++) last = (await contribute(`https://example.com/${i}`, '9.9.9.9', 'tii.la', `p${i}`)).status;
    expect(last).toBe(429);
    const n = db.raw.prepare('SELECT COUNT(*) AS n FROM crowd_votes').get() as { n: number };
    expect(n.n).toBeLessThanOrEqual(100);
  });

  it('rechaza destinos internos con punto final o sufijos de red local', async () => {
    for (const t of ['https://localhost./', 'https://router.lan/', 'https://nas.home.arpa/', 'https://x.corp/', 'https://foo.local./']) {
      expect((await contribute(t, '1.2.3.4')).status, t).toBe(400);
    }
  });

  it('la purga diaria borra votos y reportes antiguos', async () => {
    await contribute('https://example.com/a', '1.1.1.1');
    const later = new Date(NOW.getTime() + 100 * 86400_000);
    await dailyPurge(db, () => later);
    const n = db.raw.prepare('SELECT COUNT(*) AS n FROM crowd_votes').get() as { n: number };
    expect(n.n).toBe(0);
  });
});
