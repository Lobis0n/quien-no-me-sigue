/**
 * Genera una exportación de Instagram inventada para probar la app a mano.
 *
 *   npm run demo:export            → demo/instagram-demo.zip
 *
 * Todos los usuarios son ficticios.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { followersJson, followingJson } from '../tests/helpers/instagram-export.ts';
import { makeZip } from '../tests/helpers/make-zip.ts';

const FIRST = [
  'ana',
  'beto',
  'caro',
  'dani',
  'eli',
  'fede',
  'gabi',
  'hernan',
  'ines',
  'juli',
  'lola',
  'manu',
  'nico',
  'ole',
  'pau',
  'rami',
  'sofi',
  'tomi',
  'vale',
  'zoe',
];
const LAST = ['garcia', 'lopez', 'martinez', 'romero', 'sosa', 'diaz', 'alvarez', 'torres'];
const STYLE = [
  (f: string, l: string) => `${f}.${l}`,
  (f: string, l: string) => `${f}_${l}`,
  (f: string, l: string) => `${f}${l}.ok`,
];
const BRANDS = [
  'cafe.del.puerto',
  'libreria.la.esquina',
  'club.de.ajedrez',
  'panaderia.sol',
  'radio.barrio',
  'festival.de.cine',
  'taller.de.foto',
];

let seed = 42;
const rand = () => (seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31;
const now = Math.floor(Date.UTC(2026, 9, 1) / 1000);
const DAY = 86_400;

const people = FIRST.flatMap((f, i) => LAST.map((l, j) => STYLE[(i + j) % STYLE.length]!(f, l)));
const followers: [string, number][] = [];
const following: [string, number][] = [];

for (const user of people) {
  const r = rand();
  const t = now - Math.floor(rand() * 900) * DAY;
  if (r < 0.65) {
    followers.push([user, t]);
    following.push([user, t + DAY]);
  } else if (r < 0.85) {
    following.push([user, t]);
  } else {
    followers.push([user, t]);
  }
}
for (const brand of BRANDS) following.push([brand, now - Math.floor(rand() * 300) * DAY]);
following.push(['__deleted__demo1', now - 500 * DAY]);

const dir = 'connections/followers_and_following';
const zip = makeZip([
  { name: `${dir}/followers_1.json`, content: followersJson(followers) },
  { name: `${dir}/following.json`, content: followingJson(following) },
]);

mkdirSync('demo', { recursive: true });
writeFileSync('demo/instagram-demo.zip', zip);
// eslint-disable-next-line no-console
console.log(
  `demo/instagram-demo.zip → ${followers.length} seguidores, ${following.length} seguidos`,
);
