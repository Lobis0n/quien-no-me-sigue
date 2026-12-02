import { AppError } from './errors';
import { classifyFile, parseFile } from './instagram';
import type { AccountMap, RelationshipData, SourceFile } from './types';
import { readZip } from './zip';

/** Archivo de entrada mínimo: compatible con `File` del navegador y fácil de simular en tests. */
export interface InputFile {
  readonly name: string;
  readonly webkitRelativePath?: string;
  arrayBuffer(): Promise<ArrayBuffer>;
  text(): Promise<string>;
}

/** Expande ZIPs y devuelve todos los archivos de entrada como `SourceFile`. */
export async function expandInputs(files: Iterable<InputFile>): Promise<SourceFile[]> {
  const sources: SourceFile[] = [];
  for (const file of files) {
    if (/\.zip$/i.test(file.name)) {
      const bytes = new Uint8Array(await file.arrayBuffer());
      sources.push(...readZip(bytes, file.name));
    } else {
      sources.push({ path: file.webkitRelativePath || file.name, text: () => file.text() });
    }
  }
  return sources;
}

/**
 * Lee seguidores y seguidos de una lista de archivos (uno o varios ZIP, JSON o HTML sueltos).
 * Si Instagram partió la exportación en varios archivos, los combina.
 */
export async function loadRelationships(files: Iterable<InputFile>): Promise<RelationshipData> {
  const sources = await expandInputs(files);
  const followers: AccountMap = new Map();
  const following: AccountMap = new Map();
  let foundFollowers = false;
  let foundFollowing = false;

  for (const source of sources) {
    const kind = classifyFile(source.path);
    if (!kind) continue;
    const target = kind === 'followers' ? followers : following;
    if (kind === 'followers') foundFollowers = true;
    else foundFollowing = true;
    for (const account of parseFile(source.path, await source.text())) {
      if (!target.has(account.username)) target.set(account.username, account.timestamp);
    }
  }

  if (!foundFollowers || !foundFollowing) throw missingFilesError(foundFollowers, foundFollowing);
  return { followers, following };
}

function missingFilesError(foundFollowers: boolean, foundFollowing: boolean): AppError {
  const help =
    'Asegurate de haber descargado la información de “Seguidores y seguidos”. ' +
    'Si Instagram te dio varios ZIP, cargalos todos juntos.';
  if (!foundFollowers && !foundFollowing) {
    return new AppError(
      'MISSING_BOTH',
      `No encontré los archivos de seguidores (followers_1) ni de seguidos (following). ${help}`,
    );
  }
  if (!foundFollowers) {
    return new AppError(
      'MISSING_FOLLOWERS',
      `No encontré el archivo de seguidores (followers_1). ${help}`,
    );
  }
  return new AppError(
    'MISSING_FOLLOWING',
    `No encontré el archivo de seguidos (following). ${help}`,
  );
}
