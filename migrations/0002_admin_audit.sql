-- Registro de auditoria del panel /admin (solo aditiva: no toca apps ni app_events).
-- Se aplica con:  npx wrangler d1 migrations apply eduolihez-admin --remote
-- Hasta que se aplique, el panel funciona igual y la pantalla de auditoria avisa.
--
-- Una fila por accion que cambia algo: app.create, app.key_rotate,
-- app.origins_update, app.delete. `actor` es el email de Cloudflare Access.
-- `detail` es un JSON corto SIN secretos (nunca la clave ni su hash).
-- Se purga a los 400 dias (cron diario), igual que los eventos.
CREATE TABLE IF NOT EXISTS admin_audit (
  id       INTEGER PRIMARY KEY AUTOINCREMENT,
  at       INTEGER NOT NULL,
  actor    TEXT    NOT NULL,
  action   TEXT    NOT NULL,
  app_slug TEXT,
  detail   TEXT
);
CREATE INDEX IF NOT EXISTS idx_audit_at ON admin_audit (at);
