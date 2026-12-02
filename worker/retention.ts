/**
 * retention.ts - Cuanto se guarda cada cosa en D1 (dias). Un solo sitio para
 * la auditoria y el buzon; los eventos (400 dias) los purga ingest.ts.
 * Si cambia MESSAGE_RETENTION_DAYS hay que cambiar tambien la politica de
 * privacidad (src/data/privacy.ts) y PRIVACY_UPDATED.
 */
export const AUDIT_RETENTION_DAYS = 400;
/** Mensajes del formulario de contacto: datos personales, lo minimo. */
export const MESSAGE_RETENTION_DAYS = 90;
