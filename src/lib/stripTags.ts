/**
 * Quita etiquetas HTML para sacar texto plano. Repite la pasada hasta que no
 * cambia nada: con una sola, `<scr<script></script>ipt>` dejaria `<script>` en
 * el resultado de `stripScripts`.
 */
export function replaceAllPasses(text: string, pattern: RegExp, replacement = ''): string {
  let out = text;
  let prev: string;
  do {
    prev = out;
    out = out.replace(pattern, replacement);
  } while (out !== prev);
  return out;
}

/**
 * Elimina todas las etiquetas. Con este patron basta una pasada; el bucle esta
 * porque CodeQL lo exige (js/incomplete-multi-character-sanitization).
 */
export function stripTags(html: string): string {
  return replaceAllPasses(html, /<[^>]*>/g);
}

/** Elimina `<script>` y `<style>` con su contenido, aunque el cierre lleve espacios. */
export function stripScripts(html: string): string {
  return replaceAllPasses(html, /<(script|style)\b[^>]*>[\s\S]*?<\/\1\b[^>]*>/gi);
}
