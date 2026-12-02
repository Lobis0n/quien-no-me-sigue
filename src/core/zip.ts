/**
 * Lector mínimo de archivos ZIP, sin dependencias.
 *
 * Soporta entradas sin compresión (stored) y comprimidas con deflate, además de ZIP64.
 * Descomprime con `DecompressionStream`, que está disponible en todos los navegadores
 * modernos y en Node 18+. Solo descomprime las entradas que se leen.
 */
import { AppError } from './errors';
import type { SourceFile } from './types';

const SIG_EOCD = 0x06054b50;
const SIG_ZIP64_LOCATOR = 0x07064b50;
const SIG_ZIP64_EOCD = 0x06064b50;
const SIG_CENTRAL = 0x02014b50;
const SIG_LOCAL = 0x04034b50;
const MAX_COMMENT = 0xffff;
const U16_MAX = 0xffff;
const U32_MAX = 0xffffffff;

const METHOD_STORED = 0;
const METHOD_DEFLATE = 8;
const FLAG_ENCRYPTED = 0x1;

interface CentralEntry {
  name: string;
  flags: number;
  method: number;
  compressedSize: number;
  localHeaderOffset: number;
}

const decoder = new TextDecoder('utf-8');

export function readZip(bytes: Uint8Array, fileName = 'archivo'): SourceFile[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const invalid = () =>
    new AppError('INVALID_ZIP', `"${fileName}" no parece un archivo ZIP válido.`);

  const eocd = findEndOfCentralDirectory(view);
  if (eocd < 0) throw invalid();

  let count = view.getUint16(eocd + 10, true);
  let centralOffset = view.getUint32(eocd + 16, true);

  if (count === U16_MAX || centralOffset === U32_MAX) {
    const locator = eocd - 20;
    if (locator >= 0 && view.getUint32(locator, true) === SIG_ZIP64_LOCATOR) {
      const zip64 = Number(view.getBigUint64(locator + 8, true));
      if (zip64 + 56 <= bytes.length && view.getUint32(zip64, true) === SIG_ZIP64_EOCD) {
        count = Number(view.getBigUint64(zip64 + 32, true));
        centralOffset = Number(view.getBigUint64(zip64 + 48, true));
      }
    }
  }

  const entries: CentralEntry[] = [];
  let p = centralOffset;
  for (let i = 0; i < count; i++) {
    if (p + 46 > bytes.length || view.getUint32(p, true) !== SIG_CENTRAL) throw invalid();
    const nameLength = view.getUint16(p + 28, true);
    const extraLength = view.getUint16(p + 30, true);
    const commentLength = view.getUint16(p + 32, true);
    const entry: CentralEntry = {
      name: decoder.decode(bytes.subarray(p + 46, p + 46 + nameLength)),
      flags: view.getUint16(p + 8, true),
      method: view.getUint16(p + 10, true),
      compressedSize: view.getUint32(p + 20, true),
      localHeaderOffset: view.getUint32(p + 42, true),
    };
    const uncompressedSize = view.getUint32(p + 24, true);
    applyZip64Extra(view, p + 46 + nameLength, extraLength, entry, uncompressedSize);
    entries.push(entry);
    p += 46 + nameLength + extraLength + commentLength;
  }

  return entries
    .filter((e) => !e.name.endsWith('/'))
    .map((e) => ({ path: e.name, text: () => readEntry(bytes, view, e, invalid) }));
}

function findEndOfCentralDirectory(view: DataView): number {
  const min = Math.max(0, view.byteLength - 22 - MAX_COMMENT);
  for (let i = view.byteLength - 22; i >= min; i--) {
    if (view.getUint32(i, true) === SIG_EOCD) return i;
  }
  return -1;
}

function applyZip64Extra(
  view: DataView,
  start: number,
  length: number,
  entry: CentralEntry,
  uncompressedSize: number,
): void {
  if (
    entry.compressedSize !== U32_MAX &&
    uncompressedSize !== U32_MAX &&
    entry.localHeaderOffset !== U32_MAX
  ) {
    return;
  }
  let q = start;
  const end = start + length;
  while (q + 4 <= end) {
    const id = view.getUint16(q, true);
    const size = view.getUint16(q + 2, true);
    if (id === 0x0001) {
      // Los campos aparecen en este orden y solo si el valor de 32 bits está saturado.
      let r = q + 4;
      if (uncompressedSize === U32_MAX) r += 8;
      if (entry.compressedSize === U32_MAX) {
        entry.compressedSize = Number(view.getBigUint64(r, true));
        r += 8;
      }
      if (entry.localHeaderOffset === U32_MAX) {
        entry.localHeaderOffset = Number(view.getBigUint64(r, true));
      }
      return;
    }
    q += 4 + size;
  }
}

async function readEntry(
  bytes: Uint8Array,
  view: DataView,
  entry: CentralEntry,
  invalid: () => AppError,
): Promise<string> {
  if (entry.flags & FLAG_ENCRYPTED) {
    throw new AppError('ENCRYPTED_ZIP', 'El ZIP está protegido con contraseña.');
  }
  const local = entry.localHeaderOffset;
  if (local + 30 > bytes.length || view.getUint32(local, true) !== SIG_LOCAL) throw invalid();
  const dataStart =
    local + 30 + view.getUint16(local + 26, true) + view.getUint16(local + 28, true);
  const data = bytes.subarray(dataStart, dataStart + entry.compressedSize);

  if (entry.method === METHOD_STORED) return decoder.decode(data);
  if (entry.method === METHOD_DEFLATE) return inflateToText(data);
  throw new AppError(
    'UNSUPPORTED_COMPRESSION',
    'El ZIP usa un tipo de compresión no soportado. Descomprimilo y elegí la carpeta.',
  );
}

async function inflateToText(data: Uint8Array): Promise<string> {
  if (typeof DecompressionStream === 'undefined') {
    throw new AppError(
      'UNSUPPORTED_BROWSER',
      'Tu navegador es muy antiguo para abrir archivos ZIP. Actualizalo, o descomprimí el ZIP y elegí la carpeta.',
    );
  }
  const stream = new Blob([data as BlobPart])
    .stream()
    .pipeThrough(new DecompressionStream('deflate-raw'));
  return new Response(stream).text();
}
