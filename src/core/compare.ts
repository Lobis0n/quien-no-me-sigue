import { isDeleted } from './instagram';
import type { Account, Comparison, RelationshipData } from './types';

/** Cruza seguidores y seguidos. Las cuentas eliminadas se cuentan aparte. */
export function compareRelationships({ followers, following }: RelationshipData): Comparison {
  const notFollowingBack: Account[] = [];
  const mutual: Account[] = [];
  const fans: Account[] = [];
  let deletedCount = 0;

  for (const [username, timestamp] of following) {
    if (isDeleted(username)) {
      if (!followers.has(username)) deletedCount++;
      continue;
    }
    (followers.has(username) ? mutual : notFollowingBack).push({ username, timestamp });
  }

  for (const [username, timestamp] of followers) {
    if (!isDeleted(username) && !following.has(username)) fans.push({ username, timestamp });
  }

  return {
    notFollowingBack,
    fans,
    mutual,
    deletedCount,
    followersCount: followers.size,
    followingCount: following.size,
  };
}

export type SortOrder = 'newest' | 'oldest' | 'alphabetical';

export interface ListQuery {
  search?: string;
  sort?: SortOrder;
  exclude?: ReadonlySet<string>;
}

/** Filtra y ordena una lista sin modificar la original. */
export function queryAccounts(accounts: readonly Account[], query: ListQuery = {}): Account[] {
  const search = (query.search ?? '').trim().toLowerCase().replace(/^@/, '');
  const { exclude } = query;
  const result = accounts.filter(
    (a) => (!search || a.username.includes(search)) && !exclude?.has(a.username),
  );
  const byName = (a: Account, b: Account) => a.username.localeCompare(b.username);
  switch (query.sort ?? 'newest') {
    case 'alphabetical':
      return result.sort(byName);
    case 'oldest':
      return result.sort((a, b) => (a.timestamp ?? 0) - (b.timestamp ?? 0) || byName(a, b));
    case 'newest':
      return result.sort((a, b) => (b.timestamp ?? 0) - (a.timestamp ?? 0) || byName(a, b));
  }
}
