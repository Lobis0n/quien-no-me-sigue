/**
 * Registra el service worker para que la app se pueda instalar y abrir sin conexión
 * cuando se sirve desde un sitio web (por ejemplo, GitHub Pages).
 * Abierta como archivo local (file://) no hace falta: ya funciona sin conexión.
 */
export function registerServiceWorker(): void {
  const servedOverHttp = location.protocol === 'https:' || location.hostname === 'localhost';
  if (!import.meta.env.PROD || !servedOverHttp || !('serviceWorker' in navigator)) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch((error: unknown) => {
      console.warn('No se pudo registrar el service worker', error);
    });
  });
}
