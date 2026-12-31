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

  it('rechaza como destino el propio acortador, que no lleva a ningun sitio', async () => {
    for (const target of ['https://tii.la/abc', 'https://tii.la/otra', 'https://TII.la./abc', 'https://www.tii.la/abc', 'https://go.tii.la/x']) {
      const res = await contribute(target, '4.4.4.4');
      expect(res.status, target).toBe(400);
      expect(await res.json()).toEqual({ ok: false, error: 'bad_target' });
    }
    // Con el acortador guardado como www., el dominio pelado tambien es el mismo sitio.
    expect((await contribute('https://tii.la/abc', '4.4.4.4', 'www.tii.la')).status).toBe(400);
    expect(db.raw.prepare('SELECT COUNT(*) AS n FROM crowd_votes').get()).toEqual({ n: 0 });
    // Parecerse no es ser el mismo.
    expect((await contribute('https://notii.la/x', '4.4.4.4')).status).toBe(200);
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

describe('tras la revision de seguridad', () => {
  const votos = () => db.raw.prepare('SELECT target, created_at FROM crowd_votes').all() as { target: string; created_at: number }[];
  const plan = (sql: string) => (db.raw.prepare(`EXPLAIN QUERY PLAN ${sql}`).all() as { detail: string }[]).map((r) => r.detail).join(' | ');

  it('hacen falta al menos tres contribuyentes: IPv4 + IPv6 de una misma linea no bastan', () => {
    expect(QUORUM).toBeGreaterThanOrEqual(3);
  });

  it('varios /64 del mismo /48 IPv6 cuentan como un solo contribuyente', async () => {
    for (let i = 1; i <= QUORUM + 2; i++) await contribute('https://example.com/a', `2001:db8:1:${i}::1`);
    expect(votos()).toHaveLength(1);
  });

  it('el limitador agrupa IPv6 igual que los votos', async () => {
    const keys: string[] = [];
    const CROWD_LIMITER = { limit: async ({ key }: { key: string }) => (keys.push(key), { success: true }) };
    for (const ip of ['2001:db8:1:1::1', '2001:db8:1:2::9']) await call(req('query', { domain: 'tii.la', path: 'abc' }, ip), { CROWD_LIMITER });
    expect(keys).toHaveLength(2);
    expect(keys[0]).toBe(keys[1]);
  });

  it('un contribuyente tiene un solo voto por enlace: el ultimo destino sustituye al anterior', async () => {
    await contribute('https://a.example/x', '1.1.1.1');
    await contribute('https://b.example/x', '1.1.1.1');
    expect(votos().map((v) => v.target)).toEqual(['https://b.example/x']);
  });

  it('volver a votar o a reportar renueva la fecha', async () => {
    const later = new Date(NOW.getTime() + 40 * 86400_000);
    const env = { DB: db, CROWD_PEPPER: 'pepper-de-test' };
    for (const now of [NOW, later]) {
      await handleCrowd(req('contribute', { domain: 'tii.la', path: 'abc', target: 'https://example.com/a' }), env, { now: () => now });
      const report = new Request('https://eduolihez.com/api/crowd/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: EXT, 'CF-Connecting-IP': '1.1.1.1' },
        body: new URLSearchParams({ domain: 'tii.la', kind: 'broken' }).toString(),
      });
      expect((await handleCrowd(report, env, { now: () => now })).status).toBe(200);
    }
    const esperado = Math.floor(later.getTime() / 1000);
    expect(votos().map((v) => v.created_at)).toEqual([esperado]);
    expect(db.raw.prepare('SELECT created_at FROM crowd_reports').all()).toEqual([{ created_at: esperado }]);
  });

  it('el tope diario aguanta peticiones simultaneas', async () => {
    const res = await Promise.all(Array.from({ length: 130 }, (_, i) => contribute('https://example.com/a', '9.9.9.9', 'tii.la', `p${i}`)));
    expect(votos()).toHaveLength(100);
    expect(res.filter((r) => r.status === 429)).toHaveLength(30);
  });

  it('los topes diarios usan indice y no recorren la tabla', () => {
    expect(plan("SELECT COUNT(*) FROM crowd_votes WHERE voter = 'x' AND created_at > 1")).toMatch(/SEARCH .*idx_crowd_votes_voter/);
    expect(plan("SELECT COUNT(*) FROM crowd_reports WHERE reporter = 'x' AND created_at > 1")).toMatch(/SEARCH .*idx_crowd_reports_reporter/);
  });

  it('corta un cuerpo enorme sin Content-Length sin leerlo entero', async () => {
    let enviados = 0;
    const body = new ReadableStream<Uint8Array>({
      pull(c) {
        enviados++;
        if (enviados > 1000) c.close();
        else c.enqueue(new Uint8Array(1024).fill(97));
      },
    });
    const r = new Request('https://eduolihez.com/api/crowd/query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: EXT, 'CF-Connecting-IP': '1.1.1.1' },
      body,
      duplex: 'half',
    } as RequestInit);
    expect((await call(r)).status).toBe(413);
    expect(enviados).toBeLessThan(20);
  });

  it('rechaza destinos con credenciales o datos personales en la query', async () => {
    for (const q of ['token=abc', 'access_token=abc', 'a=1&Signature=abc', 'sig=abc', 'X-Amz-Signature=abc', 'email=a%40b.example', 'password=x']) {
      expect((await contribute(`https://example.com/a?${q}`, '1.2.3.4')).status, q).toBe(400);
    }
    for (const h of ['access_token=abc', 'accessToken=abc']) {
      expect((await contribute(`https://example.com/a#${h}`, '1.2.3.4')).status, h).toBe(400);
    }
    expect((await contribute('https://example.com/a?id=7&design=2', '1.2.3.4')).status).toBe(200);
  });
});
