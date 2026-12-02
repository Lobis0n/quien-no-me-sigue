import { describe, expect, it } from 'vitest';
import { classifyFile, parseHtml, parseJson } from '../../src/core';
import { followersJson, followingJson } from '../helpers/fixtures';

describe('classifyFile', () => {
  it.each([
    ['connections/followers_and_following/followers_1.json', 'followers'],
    ['followers_12.json', 'followers'],
    ['followers.html', 'followers'],
    ['carpeta\\following.json', 'following'],
    ['following.html', 'following'],
  ])('%s → %s', (path, kind) => {
    expect(classifyFile(path)).toBe(kind);
  });

  it.each([
    'close_friends.json',
    'recently_unfollowed_profiles.json',
    'pending_follow_requests.json',
    '__MACOSX/connections/followers_1.json',
    'connections/._following.json',
  ])('ignora %s', (path) => {
    expect(classifyFile(path)).toBeNull();
  });
});

describe('parseJson', () => {
  it('lee el formato de seguidores (value + timestamp)', () => {
    expect(parseJson(followersJson([['Ana.Garcia', 10]]))).toEqual([
      { username: 'ana.garcia', timestamp: 10 },
    ]);
  });

  it('lee el formato de seguidos (title)', () => {
    expect(parseJson(followingJson([['beto_ruiz', 20]]))).toEqual([
      { username: 'beto_ruiz', timestamp: 20 },
    ]);
  });

  it('usa el enlace si no hay usuario ni título', () => {
    const json = JSON.stringify([
      { string_list_data: [{ href: 'https://www.instagram.com/_u/carla.m/' }] },
    ]);
    expect(parseJson(json)).toEqual([{ username: 'carla.m', timestamp: null }]);
  });

  it('acepta cualquier clave de lista (formatos futuros)', () => {
    const json = JSON.stringify({ relationships_followers: [{ title: 'dani' }] });
    expect(parseJson(json)).toEqual([{ username: 'dani', timestamp: null }]);
  });

  it('descarta entradas vacías', () => {
    expect(parseJson('[{}, {"string_list_data": []}]')).toEqual([]);
  });

  it('da un error claro si el JSON está dañado', () => {
    expect(() => parseJson('{roto', 'x/following.json')).toThrowError(/following\.json/);
  });
});

describe('parseHtml', () => {
  it('extrae perfiles y descarta otros enlaces de Instagram', () => {
    const html = `
      <a target="_blank" href="https://www.instagram.com/ana">ana</a>
      <a href='https://instagram.com/_u/Beto/'>beto</a>
      <a href="https://www.instagram.com/ana">duplicado</a>
      <a href="https://help.instagram.com/123">ayuda</a>
      <a href="https://www.instagram.com/p/C0d1g0/">publicación</a>
      <a href="https://example.com/ana">otro sitio</a>`;
    expect(parseHtml(html).map((a) => a.username)).toEqual(['ana', 'beto']);
  });
});
