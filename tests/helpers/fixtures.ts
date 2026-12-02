/**
 * Exportaciones de Instagram inventadas, con la misma forma que las reales.
 * Nunca uses datos reales de personas en los tests.
 */
import type { InputFile } from '../../src/core';
import { followersJson, followingJson } from './instagram-export';
import { makeZip, type ZipEntryInput } from './make-zip';

export { followersJson, followingJson };
const DIR = 'connections/followers_and_following';

/** Escenario base: ana y beto son mutuos, carla no te sigue, dani te sigue y vos no. */
export const SAMPLE = {
  followers: [
    ['ana.garcia', 1_700_000_100],
    ['beto_ruiz', 1_700_000_200],
    ['dani.lopez', 1_700_000_300],
  ] as [string, number][],
  following: [
    ['ana.garcia', 1_700_000_100],
    ['beto_ruiz', 1_700_000_200],
    ['carla.mendez', 1_700_000_400],
    ['__deleted__abc123', 1_600_000_000],
  ] as [string, number][],
};

export function sampleZipEntries(extra: ZipEntryInput[] = []): ZipEntryInput[] {
  return [
    { name: `${DIR}/followers_1.json`, content: followersJson(SAMPLE.followers) },
    { name: `${DIR}/following.json`, content: followingJson(SAMPLE.following) },
    { name: `${DIR}/close_friends.json`, content: '{}' },
    ...extra,
  ];
}

export const sampleZip = () => makeZip(sampleZipEntries());

/** Simula un `File` del navegador. */
export function fakeFile(name: string, content: string | Uint8Array, relativePath = ''): InputFile {
  const bytes = typeof content === 'string' ? new TextEncoder().encode(content) : content;
  return {
    name,
    webkitRelativePath: relativePath,
    arrayBuffer: async () =>
      bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer,
    text: async () => new TextDecoder().decode(bytes),
  };
}
