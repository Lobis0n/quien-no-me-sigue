import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { expect, test, type Page } from '@playwright/test';
import { makeZip } from '../helpers/make-zip';
import { sampleZip } from '../helpers/fixtures';

// Carpeta temporal con ruta ASCII: los nombres de test con acentos rompen setInputFiles.
const TMP = mkdtempSync(join(tmpdir(), 'qnms-e2e-'));
let counter = 0;

function writeZip(name: string, bytes: Uint8Array): string {
  const path = join(TMP, `${++counter}-${name}`);
  writeFileSync(path, bytes);
  return path;
}

async function uploadSample(page: Page, zipPath: string) {
  await page.locator('#input-zip').setInputFiles(zipPath);
  await expect(page.locator('#result-view')).toBeVisible();
}

const statValue = (page: Page, label: string) =>
  page
    .locator('.stat')
    .filter({ has: page.locator('.l', { hasText: new RegExp(`^${label}$`) }) })
    .locator('.n');

test.describe('flujo principal', () => {
  test('muestra quién no te sigue a partir del ZIP', async ({ page }) => {
    const zip = writeZip('instagram.zip', sampleZip());
    await page.goto('./');
    await uploadSample(page, zip);

    await expect(statValue(page, 'Te siguen')).toHaveText('3');
    await expect(statValue(page, 'Seguís')).toHaveText('4');
    await expect(page.locator('.row .user')).toHaveText(['@carla.mendez']);
    await expect(page.locator('#deleted-message')).toContainText('1 cuenta que ya no existe');

    await page.locator('button.stat', { hasText: 'No los seguís' }).click();
    await expect(page.locator('.row .user')).toHaveText(['@dani.lopez']);

    await page.locator('button.stat', { hasText: 'mutuamente' }).click();
    await page.locator('#search').fill('beto');
    await expect(page.locator('.row .user')).toHaveText(['@beto_ruiz']);
  });

  test('recuerda las cuentas revisadas al recargar', async ({ page }) => {
    const zip = writeZip('instagram.zip', sampleZip());
    await page.goto('./');
    await uploadSample(page, zip);
    await page.getByRole('checkbox', { name: 'Marcar @carla.mendez como revisado' }).check();
    await expect(page.locator('#reviewed-line')).toHaveText('Revisadas: 1 de 1');

    await page.reload();
    await uploadSample(page, zip);
    await expect(page.locator('.row.done .user')).toHaveText(['@carla.mendez']);
    await page.locator('#hide-reviewed').check();
    await expect(page.locator('.empty')).toHaveText('No hay cuentas que coincidan.');
  });

  test('exporta la lista a CSV', async ({ page }, info) => {
    test.skip(info.project.name === 'mobile', 'Las descargas se prueban en escritorio');
    const zip = writeZip('instagram.zip', sampleZip());
    await page.goto('./');
    await uploadSample(page, zip);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.locator('#export-csv').click(),
    ]);
    expect(download.suggestedFilename()).toBe('no_te_siguen.csv');
    const content = await (await download.createReadStream()).toArray();
    expect(Buffer.concat(content).toString('utf8')).toContain(
      'carla.mendez,https://www.instagram.com/carla.mendez/',
    );
  });

  test('explica qué falta si el ZIP no es el correcto', async ({ page }) => {
    const zip = writeZip('otro.zip', makeZip([{ name: 'likes.json', content: '[]' }]));
    await page.goto('./');
    await page.locator('#input-zip').setInputFiles(zip);
    await expect(page.locator('#load-message')).toContainText('No encontré los archivos');
    await expect(page.locator('#result-view')).toBeHidden();
  });
});

test.describe('privacidad', () => {
  test('no hace ninguna conexión fuera de la página', async ({ page }) => {
    const external: string[] = [];
    page.on('request', (req) => {
      const url = new URL(req.url());
      if (!['localhost', ''].includes(url.hostname) && !url.protocol.startsWith('blob'))
        external.push(req.url());
    });
    const zip = writeZip('instagram.zip', sampleZip());
    await page.goto('./');
    await uploadSample(page, zip);
    expect(external).toEqual([]);
  });

  test('la CSP bloquea conexiones salientes', async ({ page }) => {
    await page.goto('./');
    const csp = await page
      .locator('meta[http-equiv="Content-Security-Policy"]')
      .getAttribute('content');
    expect(csp).toContain("connect-src 'none'");
    expect(csp).toContain("default-src 'none'");
    const blocked = await page.evaluate(async () => {
      try {
        await fetch('https://example.com/');
        return false;
      } catch {
        return true;
      }
    });
    expect(blocked).toBe(true);
  });

  test('funciona abriendo el archivo directamente (sin servidor)', async ({ page }) => {
    const zip = writeZip('instagram.zip', sampleZip());
    await page.goto(pathToFileURL(resolve('dist/index.html')).href);
    await uploadSample(page, zip);
    await expect(page.locator('.row .user')).toHaveText(['@carla.mendez']);
  });
});

test.describe('PWA', () => {
  test('se puede usar sin conexión después de la primera visita', async ({ page, context }) => {
    await page.goto('./');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByRole('heading', { name: '¿Quién no me sigue?' })).toBeVisible();
    await uploadSample(page, writeZip('offline.zip', sampleZip()));
    await expect(page.locator('.row .user')).toHaveText(['@carla.mendez']);
  });
});
