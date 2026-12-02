# Arquitectura

## Objetivos de diseño

1. **Privacidad por construcción.** Los datos de la persona nunca salen de su navegador, y eso no
   depende de una promesa: el navegador no permite hacer conexiones salientes.
2. **Cero instalación.** Un único archivo HTML que funciona con doble clic, sin servidor y sin
   internet. También se puede usar desde la web e instalar como app (PWA).
3. **Cero dependencias en tiempo de ejecución.** No hay librerías de terceros en el bundle: menos
   superficie de ataque y nada que cargar desde un CDN.
4. **Lógica testeable.** Todo lo que importa (leer el ZIP, interpretar Instagram, comparar) es código
   puro, sin DOM, cubierto por tests unitarios.

## Vista general

```
                ┌─────────────────────────── navegador ───────────────────────────┐
  ZIP / JSON    │                                                                 │
  / HTML  ─────▶│  ui/app.ts ──▶ core/load.ts ──▶ core/zip.ts                     │
  (File API)    │      ▲              │            (DecompressionStream)          │
                │      │              ▼                                           │
                │      │         core/instagram.ts  (followers_N / following)      │
                │      │              │                                           │
                │      │              ▼                                           │
                │      └──────── core/compare.ts   (no te siguen / fans / mutuos) │
                │                                                                 │
                │  ui/reviewed-store.ts ──▶ localStorage (solo nombres revisados)  │
                └─────────────────────────────────────────────────────────────────┘
                     CSP: connect-src 'none' → ningún dato puede salir de acá
```

## Capas

### `src/core/` — dominio (sin DOM)

| Módulo         | Responsabilidad                                                                                                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `zip.ts`       | Lector de ZIP propio (~150 líneas). Lee el directorio central, soporta _stored_, _deflate_ y ZIP64, y descomprime solo las entradas que se piden, con la API nativa `DecompressionStream`. Evita sumar una librería al bundle. |
| `instagram.ts` | Conoce los formatos de Instagram: detecta `followers_N` y `following` (JSON o HTML), ignora basura de macOS y extrae usuario y fecha. Es tolerante a cambios: prueba `value`, `title` y el enlace al perfil, en ese orden.     |
| `load.ts`      | Orquesta la carga: expande ZIPs, combina exportaciones partidas en varios archivos y da errores claros si falta algo.                                                                                                          |
| `compare.ts`   | Cruza los conjuntos, aparta las cuentas eliminadas (`__deleted__…`) y ofrece búsqueda y orden.                                                                                                                                 |
| `csv.ts`       | Exportación RFC 4180 con BOM (para Excel) y protección contra inyección de fórmulas.                                                                                                                                           |
| `errors.ts`    | `AppError` con códigos tipados y mensajes en español listos para mostrar.                                                                                                                                                      |

### `src/ui/` — interfaz

TypeScript sin framework. La app es una sola pantalla con dos estados (cargar y resultados), así que
un framework sumaría peso sin aportar. El render usa un pequeño helper `h()` y siempre `textContent`
(nunca `innerHTML` con datos), lo que descarta inyección de HTML a partir de nombres de usuario.

Las listas se muestran de a 300 filas ("Mostrar más") para que cuentas con miles de seguidores no
traben el navegador.

### `src/pwa/` — instalación y modo sin conexión

En la web (GitHub Pages) se registra un service worker que precachea la app. La versión de caché es
un hash del contenido, así que cada deploy invalida la caché anterior. Abierta como `file://` no se
registra, porque no hace falta.

## Build

Vite + [`vite-plugin-singlefile`](https://github.com/richardtallent/vite-plugin-singlefile)
incrustan el JS y el CSS dentro de `index.html`. Dos plugins propios en `vite.config.ts`:

- **`qnms:csp`** calcula el hash SHA-256 de cada `<script>` y `<style>` incrustado y agrega la meta
  `Content-Security-Policy`. Así no hace falta `'unsafe-inline'`: solo se puede ejecutar el código
  exacto que salió del build.
- **`qnms:service-worker`** genera `sw.js` a partir de `src/pwa/sw.template.js`.

Se usa `base: './'` para que las rutas sean relativas y el mismo build funcione en una subcarpeta de
GitHub Pages, en otro hosting o abierto como archivo local.

## Privacidad y seguridad

La política de seguridad (CSP) del build es:

```
default-src 'none';
script-src 'sha256-…';   style-src 'sha256-…';
img-src 'self' data:;    manifest-src 'self';   worker-src 'self';
connect-src 'none';      form-action 'none';    base-uri 'none'
```

- `connect-src 'none'` bloquea `fetch`, `XMLHttpRequest`, WebSockets y `sendBeacon`.
- `form-action 'none'` y `default-src 'none'` cierran las demás vías de envío.
- Lo único que sale de la página son los enlaces "Ver perfil", que abre la persona y llevan solo el
  nombre de usuario público a instagram.com.

Esto está cubierto por tests end-to-end (`tests/e2e/app.spec.ts`, bloque _privacidad_) que fallan si
la página intenta cualquier conexión externa o si la CSP se debilita.

`localStorage` guarda únicamente la lista de usuarios marcados como revisados, en ese navegador.

## Estrategia de tests

| Nivel      | Herramienta | Qué cubre                                                                                       |
| ---------- | ----------- | ----------------------------------------------------------------------------------------------- |
| Unitarios  | Vitest      | ZIP (deflate, stored, cifrado, inválido), formatos de Instagram, comparación, orden, CSV        |
| End-to-end | Playwright  | Flujo completo en escritorio y móvil, persistencia, exportación, errores, privacidad, `file://` |

Los fixtures se generan en código (`tests/helpers/`): **nunca** se usan exportaciones reales.

## Decisiones y alternativas descartadas

- **Librería de ZIP (JSZip, fflate):** funcionan, pero suman peso y una dependencia más para algo
  que se resuelve con la API nativa del navegador.
- **React/Vue/Svelte:** innecesario para una pantalla; vanilla TypeScript mantiene el archivo final
  en ~25 KB.
- **App de escritorio (Electron/Tauri) o Python:** obligan a instalar algo. El navegador ya está en
  todas las computadoras.
