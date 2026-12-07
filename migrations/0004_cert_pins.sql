-- Certificaciones fijadas en la web (pestaña «Todas» de #certificaciones).
-- Se gestionan desde /admin/certificaciones y las lee la web con GET /api/cert-pins.
--
-- cert_key: nombre de la certificacion sin acentos, en minusculas y con los
-- espacios colapsados (misma funcion que src/data/cert-pins.ts: certKey).
-- position: orden en pantalla (0 = la primera). Sin datos personales.
CREATE TABLE IF NOT EXISTS cert_pins (
  cert_key  TEXT    PRIMARY KEY,
  position  INTEGER NOT NULL,
  pinned_at INTEGER NOT NULL DEFAULT (unixepoch())
);

-- Las dos que ya salian fijadas al compilar (src/data/cert-pins.ts): AI-900 e IT Specialist Python.
INSERT OR IGNORE INTO cert_pins (cert_key, position) VALUES ('microsoft certified: azure ai fundamentals', 0);
INSERT OR IGNORE INTO cert_pins (cert_key, position) VALUES ('it specialist - python', 1);
