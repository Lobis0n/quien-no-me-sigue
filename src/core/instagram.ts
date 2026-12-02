/**
 * Interpretación de los archivos que entrega Instagram en "Descargar tu información".
 *
 * Formatos conocidos (JSON):
 *   followers_1.json → [{ string_list_data: [{ href, value, timestamp }] }, ...]
 *   following.json   → { relationships_following: [{ title, string_list_data: [{ href, timestamp }] }] }
 * También se acepta la exportación en HTML, donde cada cuenta es un enlace al perfil.
 */
import { AppError } from './errors';
import type { Account } from './types';

export type FileKind = 'followers' | 'following';

const FOLLOWERS_FILE = /^followers(?:_\d+)?\.(?:json|html?)$/i;
const FOLLOWING_FILE = /^following(?:_\d+)?\.(?:json|html?)$/i;
const JUNK_PATH = /(?:^|\/)(?:__MACOSX\/|\._)/;
const PROFILE_URL =
  /^https?:\/\/(?:www\.)?instagram\.com\/(?:_u\/)?([A-Za-z0-9._]+)\/?(?:[?#].*)?$/i;
const HREF_ATTR = /\bhref\s*=\s*(["'])(.*?)\1/gi;

export const DELETED_PREFIX = '__deleted__';

export function baseName(path: string): string {
  return path.split(/[\\/]/).pop() ?? path;
}

/** Indica si un archivo es de seguidores, de seguidos o ninguno de los dos. */
export function classifyFile(path: string): FileKind | null {
  if (JUNK_PATH.test(path.replace(/\\/g, '/'))) return null;
  const name = baseName(path);
  if (FOLLOWERS_FILE.test(name)) return 'followers';
  if (FOLLOWING_FILE.test(name)) return 'following';
  return null;
}

export function usernameFromUrl(url: string | undefined | null): string {
  const match = PROFILE_URL.exec((url ?? '').trim());
  return match?.[1] ?? '';
}

export function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@/, '').toLowerCase();
}

interface StringListItem {
  href?: string;
  value?: string;
  timestamp?: number;
}
interface RelationshipItem {
  title?: string;
  string_list_data?: StringListItem[];
}

export function parseJson(text: string, path = 'archivo'): Account[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new AppError('INVALID_JSON', `No se pudo leer "${baseName(path)}": el JSON está dañado.`);
  }
  const items = extractItems(data);
  const accounts: Account[] = [];
  for (const item of items) {
    const first = item?.string_list_data?.[0] ?? {};
    const username = normalizeUsername(
      first.value || item?.title || usernameFromUrl(first.href) || '',
    );
    if (username) {
      accounts.push({
        username,
        timestamp: typeof first.timestamp === 'number' ? first.timestamp : null,
      });
    }
  }
  return accounts;
}

function extractItems(data: unknown): RelationshipItem[] {
  if (Array.isArray(data)) return data as RelationshipItem[];
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>;
    const known = record.relationships_following ?? record.relationships_followers;
    if (Array.isArray(known)) return known as RelationshipItem[];
    const firstArray = Object.values(record).find(Array.isArray);
    if (firstArray) return firstArray as RelationshipItem[];
  }
  return [];
}

export function parseHtml(text: string): Account[] {
  const seen = new Set<string>();
  const accounts: Account[] = [];
  for (const match of text.matchAll(HREF_ATTR)) {
    const username = normalizeUsername(usernameFromUrl(decodeEntities(match[2] ?? '')));
    if (username && !seen.has(username)) {
      seen.add(username);
      accounts.push({ username, timestamp: null });
    }
  }
  return accounts;
}

function decodeEntities(value: string): string {
  return value.replace(/&amp;/g, '&');
}

export function parseFile(path: string, text: string): Account[] {
  return /\.json$/i.test(path) ? parseJson(text, path) : parseHtml(text);
}

export function isDeleted(username: string): boolean {
  return username.startsWith(DELETED_PREFIX);
}
