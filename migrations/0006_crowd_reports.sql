-- Reportes de la extension NoWait: "este acortador no se salta" (broken) o
-- "falta este sitio" (missing). Solo dominio y tipo; sin ruta ni IP.
-- reporter: mismo hash que crowd_votes.voter.
CREATE TABLE IF NOT EXISTS crowd_reports (
  domain     TEXT    NOT NULL,
  kind       TEXT    NOT NULL,
  reporter   TEXT    NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (domain, kind, reporter)
);
CREATE INDEX IF NOT EXISTS idx_crowd_reports_reporter ON crowd_reports (reporter, created_at);
