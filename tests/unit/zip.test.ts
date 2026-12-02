import { describe, expect, it } from 'vitest';
import { AppError, readZip } from '../../src/core';
import { makeZip } from '../helpers/make-zip';

describe('readZip', () => {
  it('lee entradas comprimidas con deflate y sin compresión', async () => {
    const zip = makeZip([
      { name: 'a/deflate.json', content: '{"hola":"mundo"}' },
      { name: 'b/store.txt', content: 'ñandú', method: 'store' },
    ]);
    const files = readZip(zip);
    expect(files.map((f) => f.path)).toEqual(['a/deflate.json', 'b/store.txt']);
    expect(await files[0]!.text()).toBe('{"hola":"mundo"}');
    expect(await files[1]!.text()).toBe('ñandú');
  });

  it('descomprime archivos grandes', async () => {
    const big = 'x'.repeat(2_000_000);
    const [file] = readZip(makeZip([{ name: 'big.txt', content: big }]));
    expect((await file!.text()).length).toBe(big.length);
  });

  it('rechaza archivos que no son ZIP', () => {
    const notZip = new TextEncoder().encode('esto no es un zip');
    expect(() => readZip(notZip, 'datos.zip')).toThrowError(AppError);
    expect(() => readZip(notZip, 'datos.zip')).toThrowError(/datos\.zip/);
  });

  it('informa cuando el ZIP está cifrado', async () => {
    const [file] = readZip(makeZip([{ name: 'x.json', content: '[]', encrypted: true }]));
    await expect(file!.text()).rejects.toMatchObject({ code: 'ENCRYPTED_ZIP' });
  });

  it('omite las carpetas', () => {
    const files = readZip(makeZip([{ name: 'carpeta/', content: '', method: 'store' }]));
    expect(files).toEqual([]);
  });
});
