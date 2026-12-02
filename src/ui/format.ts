const LOCALE = 'es-AR';

export const formatNumber = (n: number): string => n.toLocaleString(LOCALE);

export function formatDate(timestamp: number | null): string {
  if (!timestamp) return '';
  return new Date(timestamp * 1000).toLocaleDateString(LOCALE, {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export const plural = (n: number, one: string, many: string): string => (n === 1 ? one : many);

export const profileUrl = (username: string): string =>
  `https://www.instagram.com/${encodeURIComponent(username)}/`;
