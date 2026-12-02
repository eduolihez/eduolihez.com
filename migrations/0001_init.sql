-- D1 de eduolihez.com: telemetria de los proyectos propios y de la web.
-- Se aplica con:  npx wrangler d1 migrations apply eduolihez-admin --remote
--
-- Sin IPs ni user-agents. Las fechas son epoch en segundos (UTC).

-- Cada fila es un proyecto que reporta datos. La clave de API nunca se guarda
-- en claro: solo su SHA-256 (clave de 32 bytes aleatorios, no adivinable).
CREATE TABLE IF NOT EXISTS apps (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  slug            TEXT    NOT NULL UNIQUE,
  display_name    TEXT    NOT NULL,
  key_hash        TEXT,
  allowed_origins TEXT    NOT NULL DEFAULT '[]',
  key_rotated_at  INTEGER,
  created_at      INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Eventos de forma libre (payload JSON). UNIQUE (app_id, event_id) deduplica
-- los reintentos del cliente. Se purgan a los 400 dias (cron diario).
CREATE TABLE IF NOT EXISTS app_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  app_id     INTEGER NOT NULL,
  event_id   TEXT    NOT NULL,
  type       TEXT    NOT NULL,
  payload    TEXT,
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  UNIQUE (app_id, event_id)
);
CREATE INDEX IF NOT EXISTS idx_events_app_type_time ON app_events (app_id, type, created_at);
CREATE INDEX IF NOT EXISTS idx_events_time ON app_events (created_at);

-- La propia web se registra como una app mas (sin clave: escribe el Worker).
INSERT OR IGNORE INTO apps (slug, display_name) VALUES ('eduolihez-web', 'eduolihez.com');
