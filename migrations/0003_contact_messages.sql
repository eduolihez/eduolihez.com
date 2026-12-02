-- Buzon de mensajes del formulario de contacto (solo aditiva: no toca otras tablas).
-- Se aplica con:  npx wrangler d1 migrations apply eduolihez-admin --remote
-- Hasta que se aplique, el contacto funciona igual (solo correo) y el panel avisa.
--
-- DATOS PERSONALES: solo lo que llega por el formulario y ya valida contact.ts
-- (nombre <= 100, email <= 150, asunto <= 150, mensaje <= 3000, idioma es|en|ca).
-- NADA de IP, user-agent, token de Turnstile ni cabeceras.
-- Se purga a los 90 dias (cron diario, worker/messages.ts).
-- status: new | read | archived. starred: 0 | 1.
CREATE TABLE IF NOT EXISTS contact_messages (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at INTEGER NOT NULL,
  name       TEXT    NOT NULL,
  email      TEXT    NOT NULL,
  subject    TEXT    NOT NULL DEFAULT '',
  message    TEXT    NOT NULL,
  lang       TEXT    NOT NULL DEFAULT '',
  status     TEXT    NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'read', 'archived')),
  starred    INTEGER NOT NULL DEFAULT 0 CHECK (starred IN (0, 1))
);
CREATE INDEX IF NOT EXISTS idx_messages_created ON contact_messages (created_at);
CREATE INDEX IF NOT EXISTS idx_messages_status ON contact_messages (status);
