/** Un archivo de entrada, venga de un ZIP, de la carpeta o suelto. */
export interface SourceFile {
  /** Ruta relativa (por ejemplo `connections/followers_and_following/following.json`). */
  readonly path: string;
  text(): Promise<string>;
}

/** Una cuenta de Instagram con la fecha (en segundos Unix) de la relación, si se conoce. */
export interface Account {
  readonly username: string;
  readonly timestamp: number | null;
}

/** Usuario → timestamp. Conserva la primera aparición de cada usuario. */
export type AccountMap = Map<string, number | null>;

export interface RelationshipData {
  readonly followers: AccountMap;
  readonly following: AccountMap;
}

export interface Comparison {
  /** Cuentas que seguís y no te siguen. */
  readonly notFollowingBack: readonly Account[];
  /** Cuentas que te siguen y vos no seguís. */
  readonly fans: readonly Account[];
  /** Cuentas que se siguen mutuamente. */
  readonly mutual: readonly Account[];
  /** Cuentas eliminadas o desactivadas que seguís y no te siguen. */
  readonly deletedCount: number;
  readonly followersCount: number;
  readonly followingCount: number;
}

export type ListKey = 'notFollowingBack' | 'fans' | 'mutual';
