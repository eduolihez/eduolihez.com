-- Crowd bypass propio (extension NoWait): destinos de acortadores aportados por
-- los usuarios. Un destino solo se sirve cuando lo han confirmado QUORUM
-- contribuyentes distintos (ver worker/crowd.ts).
--
-- voter: SHA-256 de la IP (IPv6 por /48) con un pepper secreto; nunca se guarda la IP.
-- path: ruta del acortador (identificador del enlace, no datos personales).
CREATE TABLE IF NOT EXISTS crowd_votes (
  domain     TEXT    NOT NULL,
  path       TEXT    NOT NULL,
  target     TEXT    NOT NULL,
  voter      TEXT    NOT NULL,
  created_at INTEGER NOT NULL,
  PRIMARY KEY (domain, path, voter)
);
CREATE INDEX IF NOT EXISTS idx_crowd_votes_voter ON crowd_votes (voter, created_at);
