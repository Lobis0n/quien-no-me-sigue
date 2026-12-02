# Cómo contribuir

¡Gracias por querer sumar! Algunas pautas para que sea fácil.

## Preparar el entorno

```bash
npm install
npx playwright install chromium   # solo la primera vez, para los tests end-to-end
npm run dev
```

Para probar a mano sin usar tus datos reales: `npm run demo:export` y cargá `demo/instagram-demo.zip`.

## Antes de abrir un pull request

```bash
npm run check      # lint, formato, tipos y tests unitarios
npm run test:e2e   # tests en navegador
```

## Reglas del proyecto

1. **Nada de conexiones externas.** No agregues CDNs, fuentes remotas, analytics ni llamadas a APIs.
   Los tests de privacidad lo verifican.
2. **Nada de dependencias en tiempo de ejecución** sin discutirlo antes en un issue. Las
   `devDependencies` están bien.
3. **Nunca subas datos reales** de Instagram: ni ZIPs, ni JSON, ni nombres de usuario de personas
   reales en tests, issues o capturas.
4. **La lógica va en `src/core/`** (sin DOM) y lleva tests unitarios. `src/ui/` solo muestra.
5. Si Instagram cambia el formato de la exportación, agregá un test con un ejemplo inventado del
   formato nuevo en `tests/unit/instagram.test.ts`.

## Estilo

- TypeScript estricto. Identificadores en inglés; textos de la interfaz y comentarios en español.
- Prettier y ESLint deciden el formato (`npm run format`).
- Commits cortos y en imperativo, por ejemplo: `Agrega soporte para followers_2.json`.
