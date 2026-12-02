<div align="center">

<img src="public/icons/icon.svg" width="96" height="96" alt="" />

# ¿Quién no me sigue?

Descubrí quién no te sigue en Instagram a partir del archivo oficial de tus datos.
**Corre 100% en tu navegador**: sin instalar nada, sin conexión y sin dar tu contraseña.

[![CI](https://github.com/TU-USUARIO/quien-no-me-sigue/actions/workflows/ci.yml/badge.svg)](https://github.com/TU-USUARIO/quien-no-me-sigue/actions/workflows/ci.yml)
[![Licencia: MIT](https://img.shields.io/badge/licencia-MIT-blue.svg)](LICENSE)

[**Usar la app**](https://TU-USUARIO.github.io/quien-no-me-sigue/) ·
[**Descargar versión offline**](https://github.com/TU-USUARIO/quien-no-me-sigue/releases/latest) ·
[Cómo funciona](docs/ARCHITECTURE.md)

<img src="docs/screenshot.png" alt="Captura de la app mostrando la lista de cuentas que no te siguen" width="720" />

</div>

## Por qué existe

Las apps de "quién no te sigue" suelen pedir tu usuario y contraseña. Eso pone en riesgo tu cuenta
y puede hacer que Instagram la bloquee por actividad sospechosa. Esta herramienta usa otro camino:

- Lee el archivo **oficial** que Instagram te deja descargar con tus datos.
- Procesa todo **dentro de tu navegador**. El archivo nunca se sube a ningún servidor.
- **No puede conectarse a internet**: la página tiene una
  [Content Security Policy](docs/ARCHITECTURE.md#privacidad-y-seguridad) que bloquea toda conexión
  saliente, y hay tests automáticos que lo verifican.
- No deja de seguir a nadie por vos. Eso lo hacés a mano, a tu ritmo.

## Cómo se usa

1. **Pedile tus datos a Instagram.** Entrá a _Configuración → Centro de cuentas → Tu información y
   permisos → Descargar tu información_, elegí **Parte de tu información → Seguidores y seguidos**,
   formato **JSON** y período **Desde el principio**.
2. **Esperá el mail** de Instagram y descargá el `.zip`.
3. **Abrí la app** ([online](https://TU-USUARIO.github.io/quien-no-me-sigue/) o el archivo
   `quien-no-me-sigue.html` descargado) y arrastrá el ZIP.

Vas a ver tres listas: **no te siguen**, **no los seguís** y **se siguen mutuamente**. Podés buscar,
ordenar, marcar las cuentas que ya revisaste y exportar a CSV.

### Tres formas de usarla

| Forma               | Cómo                                                                                                                                       | Ideal para                               |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------- |
| **Web**             | Abrir el link de GitHub Pages                                                                                                              | Usarla rápido, desde cualquier lado      |
| **App instalada**   | En la web, _Instalar app_ desde el menú del navegador (Chrome, Edge, Safari)                                                               | Tenerla en el escritorio o celular       |
| **Archivo offline** | Descargar `quien-no-me-sigue.html` de [Releases](https://github.com/TU-USUARIO/quien-no-me-sigue/releases/latest) y abrirlo con doble clic | Compartirla por WhatsApp, pendrive, etc. |

Funciona en las versiones actuales de Chrome, Edge, Firefox y Safari (16.4 o superior).

## Desarrollo

Requisitos: Node.js 22 o superior.

```bash
npm install
npm run dev            # servidor de desarrollo en http://localhost:5173
npm run demo:export    # genera demo/instagram-demo.zip con usuarios inventados
```

| Comando            | Qué hace                                                      |
| ------------------ | ------------------------------------------------------------- |
| `npm run build`    | Genera `dist/` (un único `index.html` autocontenido + PWA)    |
| `npm run preview`  | Sirve el build localmente                                     |
| `npm test`         | Tests unitarios (Vitest)                                      |
| `npm run test:e2e` | Tests end-to-end en Chromium, escritorio y móvil (Playwright) |
| `npm run check`    | Lint + formato + tipos + tests unitarios                      |

La primera vez que corras los tests end-to-end, instalá el navegador con
`npx playwright install chromium`.

### Estructura

```
src/
├── core/        Lógica pura, sin DOM: lector de ZIP, parser de Instagram, comparación, CSV
├── ui/          Interfaz: render, eventos, almacenamiento de "revisados"
├── pwa/         Service worker para instalar la app y usarla sin conexión
└── styles/      CSS con tokens y modo oscuro
tests/
├── unit/        Tests de src/core
├── e2e/         Tests en navegador real, incluidos los de privacidad
└── helpers/     Generador de ZIPs y exportaciones falsas
scripts/         Herramientas de desarrollo
docs/            Arquitectura y capturas
```

Más detalles en [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Publicar

- **GitHub Pages:** en _Settings → Pages_, elegí **Source: GitHub Actions**. Cada push a `main`
  publica la app.
- **Release offline:** creá un tag (`git tag v1.0.0 && git push --tags`) y se publica un Release
  con `quien-no-me-sigue.html` adjunto.

## Contribuir

¡Bienvenidas las mejoras! Leé [CONTRIBUTING.md](CONTRIBUTING.md). Para reportar un problema de
seguridad, mirá [SECURITY.md](SECURITY.md).

## Aviso

Proyecto independiente, sin relación con Instagram ni Meta. "Instagram" es una marca de Meta
Platforms, Inc.

## Licencia

[MIT](LICENSE)
