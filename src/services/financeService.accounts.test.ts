// ASC-6: el servicio habla el contrato de cuentas en varias monedas de la API.
const { get, post, patch } = vi.hoisted(() => ({ get: vi.fn(), post: vi.fn(), patch: vi.fn() }));
vi.mock('./api', () => ({ api: { get, post, patch, delete: vi.fn() } }));

import { financeService } from './financeService';

beforeEach(() => { get.mockReset(); post.mockReset(); patch.mockReset(); });

describe('financeService — cuentas (ASC-6)', () => {
  it('lista las cuentas con su moneda, saldo y el total en COP', async () => {
    get.mockResolvedValue({ data: {
      data: [{ id: '2', type: 'financial_accounts', attributes: { name: 'ARQ', currency: 'USD', kind: 'asset', is_default: false, archived: false, balance: 850, balance_cop: 2954600, exchange_rate: null } }],
      meta: { main_currency: 'COP', total_cop: 2954600, note: 'Incluye 850,00 USD a TRM de hoy (3.476,00)' },
    } });
    const res = await financeService.fetchFinancialAccounts();
    expect(get).toHaveBeenCalledWith('/api/v1/financial_accounts', { params: { include_archived: undefined } });
    expect(res.data[0].attributes.currency).toBe('USD');
    expect(res.meta.total_cop).toBe(2954600);
    expect(res.meta.note).toMatch(/USD a TRM de hoy/);
  });

  it('crea y edita una cuenta con moneda y tipo', async () => {
    post.mockResolvedValue({ data: { data: { id: '2', attributes: { name: 'ARQ', currency: 'USD' } } } });
    const created = await financeService.createFinancialAccount({ name: 'ARQ', currency: 'USD', kind: 'asset' });
    expect(post).toHaveBeenCalledWith('/api/v1/financial_accounts', { name: 'ARQ', currency: 'USD', kind: 'asset' });
    expect(created.id).toBe('2');

    patch.mockResolvedValue({ data: { data: { id: '2', attributes: { name: 'ARQ USD' } } } });
    await financeService.updateFinancialAccount('2', { name: 'ARQ USD' });
    expect(patch).toHaveBeenCalledWith('/api/v1/financial_accounts/2', { name: 'ARQ USD' });
  });

  it('registra el saldo inicial como ajuste (endpoint propio, no una transacción)', async () => {
    post.mockResolvedValue({ data: { data: { id: '9', attributes: {} } } });
    await financeService.recordInitialBalance('2', { amount: 850, date: '2026-12-03' });
    expect(post).toHaveBeenCalledWith('/api/v1/financial_accounts/2/initial_balance', { amount: 850, date: '2026-12-03' });
  });

  it('crea el traslado con los dos montos y la llave de idempotencia', async () => {
    post.mockResolvedValue({ data: { data: { id: '3', attributes: { created: true } } } });
    const payload = { from_account_id: 2, to_account_id: 1, from_amount: 1700, to_amount: 5800000, date: '2026-12-10', client_key: 'k-1' };
    await financeService.createAccountTransfer(payload);
    expect(post).toHaveBeenCalledWith('/api/v1/account_transfers', payload);
  });

  it('consulta la TRM de una fecha', async () => {
    get.mockResolvedValue({ data: { data: { currency: 'USD', rate: 3476, rate_date: '2026-12-07', source_date: '2026-12-05', fallback: true, source: 'trm' } } });
    const rate = await financeService.fetchExchangeRate('USD', '2026-12-07');
    expect(get).toHaveBeenCalledWith('/api/v1/exchange_rates', { params: { currency: 'USD', date: '2026-12-07' } });
    expect(rate.fallback).toBe(true);
  });
});
