# Seguridad

## Modelo de amenazas

La app procesa datos personales (tus seguidores y seguidos). Su garantía principal es que **esos
datos nunca salen del navegador**. Se apoya en:

- Una Content Security Policy con `connect-src 'none'` y scripts permitidos solo por hash SHA-256.
- Cero dependencias de terceros en tiempo de ejecución.
- Render sin `innerHTML` a partir de datos del archivo.
- Tests end-to-end que fallan ante cualquier conexión externa.

## Reportar una vulnerabilidad

Si encontrás una forma de que la app filtre datos, ejecute código no previsto o se conecte a un
servidor, **no abras un issue público**. Usá
[_Report a vulnerability_](../../security/advisories/new) en la pestaña _Security_ del repositorio.

Incluí los pasos para reproducirlo y, si hace falta un archivo, uno con datos inventados.
