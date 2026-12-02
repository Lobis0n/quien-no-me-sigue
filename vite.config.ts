import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { viteSingleFile } from 'vite-plugin-singlefile';

/**
 * Política de seguridad del contenido (CSP): la página no puede conectarse a ningún servidor
 * y solo puede ejecutar el código exacto que se generó en el build (por hash SHA-256).
 * Se agrega solo en el build porque el servidor de desarrollo necesita conexiones (HMR).
 */
function contentSecurityPolicy(): Plugin {
  const sha256 = (code: string) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`;
  const hashesOf = (html: string, tag: 'script' | 'style') =>
    [...html.matchAll(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'g'))].map((m) =>
      sha256(m[1] ?? ''),
    );
  return {
    name: 'qnms:csp',
    apply: 'build',
    enforce: 'post',
    // order 'post' y declarado después de viteSingleFile: corre cuando el código ya está incrustado.
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const file = bundle['index.html'];
        if (!file || file.type !== 'asset') return;
        const html = String(file.source);
        const policy = [
          "default-src 'none'",
          `script-src ${hashesOf(html, 'script').join(' ')}`,
          `style-src ${hashesOf(html, 'style').join(' ')}`,
          "img-src 'self' data:",
          "manifest-src 'self'",
          "worker-src 'self'",
          "connect-src 'none'",
          "form-action 'none'",
          "base-uri 'none'",
        ].join('; ');
        file.source = html.replace(
          '<head>',
          `<head>\n    <meta http-equiv="Content-Security-Policy" content="${policy}" />`,
        );
      },
    },
  };
}

/** Genera sw.js con una versión de caché que cambia cuando cambia la app. */
function serviceWorker(): Plugin {
  const precache = [
    './',
    './index.html',
    './manifest.webmanifest',
    './icons/icon.svg',
    './icons/icon-192.png',
    './icons/icon-512.png',
  ];
  return {
    name: 'qnms:service-worker',
    apply: 'build',
    enforce: 'post',
    generateBundle(_options, bundle) {
      const html = Object.values(bundle).find((f) => f.fileName === 'index.html');
      const source = html && html.type === 'asset' ? String(html.source) : String(Date.now());
      const version = createHash('sha256').update(source).digest('hex').slice(0, 12);
      const template = readFileSync(new URL('./src/pwa/sw.template.js', import.meta.url), 'utf8');
      this.emitFile({
        type: 'asset',
        fileName: 'sw.js',
        source: template
          .replace('__CACHE_VERSION__', version)
          .replace('__ASSETS__', JSON.stringify(precache)),
      });
    },
  };
}

export default defineConfig({
  // Rutas relativas: funciona en GitHub Pages (subcarpeta), en otro hosting y abriendo el archivo local.
  base: './',
  plugins: [
    viteSingleFile({ removeViteModuleLoader: true }),
    contentSecurityPolicy(),
    serviceWorker(),
  ],
  build: {
    target: 'es2022',
    // Mantiene un solo index.html autocontenido, que se puede descargar y usar sin conexión.
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
  },
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    coverage: { include: ['src/core/**'] },
  },
});
