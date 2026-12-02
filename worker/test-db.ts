/** Solo para tests: D1Like sobre node:sqlite, ejecutando la migracion REAL. */
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import type { D1Like, D1Stmt } from './db';

export function makeTestDb(): D1Like & { raw: DatabaseSync } {
  const raw = new DatabaseSync(':memory:');
  raw.exec(readFileSync(new URL('../migrations/0001_init.sql', import.meta.url), 'utf8'));
  return {
    raw,
    prepare(sql: string): D1Stmt {
      const stmt = raw.prepare(sql);
      let params: unknown[] = [];
      const self: D1Stmt = {
        bind(...v: unknown[]) {
          params = v;
          return self;
        },
        async first<T>() {
          return ((stmt.get(...(params as never[])) as T | undefined) ?? null) as T | null;
        },
        async all<T>() {
          return { results: stmt.all(...(params as never[])) as T[] };
        },
        async run() {
          const r = stmt.run(...(params as never[]));
          return { meta: { changes: Number(r.changes) } };
        },
      };
      return self;
    },
  };
}
