// TCW-56 CA1: la última línea no vacía del README es exactamente la indicada.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ultimaLineaNoVacia = (): string => {
  const lineas = readFileSync(join(__dirname, '..', 'README.md'), 'utf8').split(/\r?\n/);
  while (lineas.length > 0 && lineas[lineas.length - 1].trim() === '') lineas.pop();
  return lineas[lineas.length - 1];
};

describe('README', () => {
  it('TCW-56 CA1: la última línea no vacía del README es «corridas en paralelo, punto 57 (1797800756)»', () => {
    expect(ultimaLineaNoVacia()).toBe('corridas en paralelo, punto 57 (1797800756)');
  });
});
