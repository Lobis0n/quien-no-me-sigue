import { describe, expect, it } from 'vitest';
import { compareRelationships, loadRelationships, queryAccounts, toCsv } from '../../src/core';
import { makeZip } from '../helpers/make-zip';
import { fakeFile, followersJson, followingJson, SAMPLE, sampleZip } from '../helpers/fixtures';

const names = (list: readonly { username: string }[]) => list.map((a) => a.username);

describe('loadRelationships + compareRelationships', () => {
  it('compara a partir del ZIP de Instagram', async () => {
    const data = await loadRelationships([fakeFile('instagram.zip', sampleZip())]);
    const result = compareRelationships(data);
    expect(names(result.notFollowingBack)).toEqual(['carla.mendez']);
    expect(names(result.fans)).toEqual(['dani.lopez']);
    expect(names(result.mutual).sort()).toEqual(['ana.garcia', 'beto_ruiz']);
    expect(result.deletedCount).toBe(1);
    expect(result.followersCount).toBe(3);
    expect(result.followingCount).toBe(4);
  });

  it('acepta los JSON sueltos y desde una carpeta', async () => {
    const data = await loadRelationships([
      fakeFile(
        'followers_1.json',
        followersJson(SAMPLE.followers),
        'export/connections/followers_1.json',
      ),
      fakeFile('following.json', followingJson(SAMPLE.following)),
    ]);
    expect(names(compareRelationships(data).notFollowingBack)).toEqual(['carla.mendez']);
  });

  it('combina exportaciones partidas en varios ZIP y varios followers_N', async () => {
    const part1 = makeZip([
      { name: 'followers_1.json', content: followersJson([['ana', 1]]) },
      { name: 'followers_2.json', content: followersJson([['beto', 2]]) },
    ]);
    const part2 = makeZip([
      {
        name: 'following.json',
        content: followingJson([
          ['ana', 1],
          ['carla', 3],
        ]),
      },
    ]);
    const data = await loadRelationships([fakeFile('p1.zip', part1), fakeFile('p2.zip', part2)]);
    const result = compareRelationships(data);
    expect(names(result.notFollowingBack)).toEqual(['carla']);
    expect(names(result.fans)).toEqual(['beto']);
  });

  it.each([
    [[], 'MISSING_BOTH'],
    [[{ name: 'following.json', content: followingJson([]) }], 'MISSING_FOLLOWERS'],
    [[{ name: 'followers_1.json', content: followersJson([]) }], 'MISSING_FOLLOWING'],
  ])('avisa qué archivo falta', async (entries, code) => {
    const zip = makeZip([{ name: 'likes.json', content: '[]' }, ...entries]);
    await expect(loadRelationships([fakeFile('x.zip', zip)])).rejects.toMatchObject({ code });
  });
});

describe('queryAccounts', () => {
  const accounts = [
    { username: 'beto', timestamp: 2 },
    { username: 'ana', timestamp: 3 },
    { username: 'carla', timestamp: 1 },
  ];

  it('ordena por fecha y alfabéticamente', () => {
    expect(names(queryAccounts(accounts, { sort: 'newest' }))).toEqual(['ana', 'beto', 'carla']);
    expect(names(queryAccounts(accounts, { sort: 'oldest' }))).toEqual(['carla', 'beto', 'ana']);
    expect(names(queryAccounts(accounts, { sort: 'alphabetical' }))).toEqual([
      'ana',
      'beto',
      'carla',
    ]);
  });

  it('busca con o sin @ y excluye revisados', () => {
    expect(names(queryAccounts(accounts, { search: '@AN' }))).toEqual(['ana']);
    expect(names(queryAccounts(accounts, { exclude: new Set(['ana']) }))).toEqual([
      'beto',
      'carla',
    ]);
  });

  it('no modifica la lista original', () => {
    const copy = [...accounts];
    queryAccounts(accounts, { sort: 'alphabetical' });
    expect(accounts).toEqual(copy);
  });
});

describe('toCsv', () => {
  it('escapa comillas, comas y fórmulas', () => {
    const csv = toCsv([
      ['a', 'b,c'],
      ['"x"', '=SUMA(1)'],
    ]);
    expect(csv).toBe('﻿a,"b,c"\r\n"""x""",\'=SUMA(1)\r\n');
  });
});
