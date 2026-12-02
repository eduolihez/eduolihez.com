/**
 * retention.ts - Cuanto se guarda cada cosa en D1 (dias). Un solo sitio para
 * la auditoria y el buzon; los eventos (400 dias) los purga ingest.ts.
 * Si cambia MESSAGE_RETENTION_DAYS hay que cambiar tambien la politica de
 * privacidad (src/data/privacy.ts) y PRIVACY_UPDATED.
 */
export const AUDIT_RETENTION_DAYS = 400;
/** Mensajes del formulario de contacto: datos personales, lo minimo. Es el MAXIMO que promete la politica. */
export const MESSAGE_RETENTION_DAYS = 90;
/**
 * La purga de mensajes borra lo anterior a 89 dias, no a 90: el cron pasa una
 * vez al dia, asi que un mensaje puede esperar hasta 24 h a la siguiente
 * pasada. Con 89 dias + 24 h ninguno vive mas de los 90 que dice la politica.
 */
export const MESSAGE_PURGE_DAYS = MESSAGE_RETENTION_DAYS - 1;
