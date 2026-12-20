import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const LINEA_FINAL = 'TCW-52 (1797799986)';
const LINEA_VIEJA = 'corridas en paralelo, punto 54 (1797797688)';
const readme = readFileSync(resolve(__dirname, '..', 'README.md'), 'utf8');

describe('TCW-52 README línea final', () => {
  it('TCW-52 CA1: la última línea no vacía de README.md es exactamente `TCW-52 (1797799986)`', () => {
    const lineas = readme.split('\n').filter((l) => l.trim() !== '');
    expect(lineas[lineas.length - 1]).toBe(LINEA_FINAL);
  });

  it('TCW-52 CA2: la primera línea sigue siendo `# daniel15k-ui`', () => {
    expect(readme.split('\n')[0]).toBe('# daniel15k-ui');
  });

  it('TCW-52 CA3: el archivo termina en salto de línea justo después de esa línea', () => {
    expect(readme.endsWith(LINEA_FINAL + '\n')).toBe(true);
    expect(readme.endsWith('\n\n')).toBe(false);
  });

  it('TCW-52 CA4: la línea anterior `corridas en paralelo, punto 54 (1797797688)` ya no está en README.md', () => {
    expect(readme.split('\n')).not.toContain(LINEA_VIEJA);
    expect(readme).not.toContain(LINEA_VIEJA);
  });
});
