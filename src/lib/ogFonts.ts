/**
 * Fuentes de las imágenes OG y de las portadas del blog. resvg no lee woff2, así
 * que van aparte en TTF y sin fuentes del sistema: la imagen sale igual se
 * compile donde se compile. La ruta parte de la raíz del repo (donde corre el build).
 */
import { join } from 'node:path';

const dir = join(process.cwd(), 'src/assets/fonts/og');

export const OG_FONT = {
  loadSystemFonts: false,
  fontFiles: ['Archivo_500Medium', 'Archivo_700Bold', 'IBMPlexMono_400Regular', 'IBMPlexMono_600SemiBold'].map((f) =>
    join(dir, `${f}.ttf`),
  ),
  defaultFontFamily: 'Archivo',
};
