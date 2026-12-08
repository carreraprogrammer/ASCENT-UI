import { buildTransferPayload, impliedRate, needsTwoAmounts, rateDeltaPct } from './accountTransfer';

const usd = { id: '2', currency: 'USD' as const };
const cop = { id: '1', currency: 'COP' as const };

describe('accountTransfer (ASC-6)', () => {
  it('pide dos montos solo cuando las monedas difieren', () => {
    expect(needsTwoAmounts(usd, cop)).toBe(true);
    expect(needsTwoAmounts(cop, { id: '3', currency: 'COP' })).toBe(false);
    expect(needsTwoAmounts(null, cop)).toBe(false);
  });

  it('deriva la tasa implícita en COP por USD sin importar la dirección', () => {
    expect(impliedRate(usd, cop, 1700, 5800000)).toBeCloseTo(3411.76, 2);
    expect(impliedRate(cop, usd, 6000000, 1700)).toBeCloseTo(3529.41, 2);
    expect(impliedRate(usd, cop, 0, 100)).toBeNull();
  });

  it('compara la tasa implícita con la TRM', () => {
    expect(rateDeltaPct(3411.76, 3476)).toBeCloseTo(-1.85, 1);
    expect(rateDeltaPct(null, 3476)).toBeNull();
  });

  it('arma el payload: dos montos reales si las monedas difieren, uno solo si son iguales', () => {
    expect(buildTransferPayload({ from: usd, to: cop, fromAmount: 1700, toAmount: 5800000, date: '2026-12-10', description: ' Monetización ', clientKey: 'k' }))
      .toEqual({ from_account_id: 2, to_account_id: 1, from_amount: 1700, to_amount: 5800000, date: '2026-12-10', description: 'Monetización', client_key: 'k' });
    expect(buildTransferPayload({ from: cop, to: { id: '3', currency: 'COP' }, fromAmount: 100000, toAmount: 999, date: '2026-12-10', description: '', clientKey: 'k' }))
      .toEqual({ from_account_id: 1, to_account_id: 3, from_amount: 100000, to_amount: 100000, date: '2026-12-10', client_key: 'k' });
  });
});
