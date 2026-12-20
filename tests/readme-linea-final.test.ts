import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const LINEA_FINAL = 'corridas en paralelo, punto 54 (1797797688)';
const readme = readFileSync(resolve(__dirname, '..', 'README.md'), 'utf8');

describe('TCW-52 README línea final', () => {
  it('TCW-52 CA1: la última línea no vacía de README.md es exactamente `corridas en paralelo, punto 54 (1797797688)`', () => {
    const lineas = readme.split('\n').filter((l) => l.trim() !== '');
    expect(lineas[lineas.length - 1]).toBe(LINEA_FINAL);
  });

  it('TCW-52 CA1: el título previo queda intacto', () => {
    expect(readme.split('\n')[0]).toBe('# daniel15k-ui');
  });

  it('TCW-52 CA1: el archivo termina en salto de línea', () => {
    expect(readme.endsWith('\n')).toBe(true);
    expect(readme.endsWith(LINEA_FINAL + '\n')).toBe(true);
  });
});
