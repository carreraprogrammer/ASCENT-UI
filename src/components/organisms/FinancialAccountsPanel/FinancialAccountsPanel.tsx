import { useEffect, useState } from 'react';
import { CurrencyValue } from '../../atoms/CurrencyValue';
import { Spinner } from '../../atoms/Spinner';
import { CrudModal } from '../../molecules/CrudModal';
import { ErrorState } from '../../molecules/ErrorState';
import { AccountTransferComposer } from '../AccountTransferComposer';
import { FinancialAccountComposer } from '../FinancialAccountComposer';
import { useDesktopLayout } from '../../../hooks/useDesktopLayout';
import { financeService } from '../../../services/financeService';
import type {
  AccountTransferPayload,
  FinancialAccount,
  FinancialAccountPayload,
  FinancialAccountsResponse,
} from '../../../types/finance.types';
import styles from './FinancialAccountsPanel.module.css';

// ASC-6: cuentas en varias monedas. Cada cuenta muestra su saldo en su moneda; el total va en
// COP (moneda principal) con las cuentas en otra moneda convertidas a la TRM de hoy, y lo dice.
type ModalState = { type: 'account'; account: FinancialAccount | null } | { type: 'transfer' } | null;

const kindLabel = (account: FinancialAccount): string =>
  account.attributes.kind === 'liability' ? 'Pasivo' : 'Activo';

const ACCOUNT_SUBTITLE = 'Moneda, tipo, saldo inicial y fechas de la tarjeta';

const fractionDigits = (currency: string) => (currency === 'COP' ? 0 : 2);

export const FinancialAccountsPanel = () => {
  const desktop = useDesktopLayout();
  const [data, setData] = useState<FinancialAccountsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      setData(await financeService.fetchFinancialAccounts());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No fue posible cargar las cuentas.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const close = () => setModal(null);

  const run = async (action: () => Promise<unknown>) => {
    setSaving(true);
    try {
      await action();
      close();
      await load();
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = (payload: FinancialAccountPayload) => run(() => financeService.createFinancialAccount(payload));
  const handleUpdate = (id: string, payload: Partial<FinancialAccountPayload>) =>
    run(() => financeService.updateFinancialAccount(id, payload));
  const handleTransfer = (payload: AccountTransferPayload) => run(() => financeService.createAccountTransfer(payload));

  if (loading && !data) return <div className={styles.centered}><Spinner size="lg" /></div>;
  if (error) return <ErrorState message={error} onRetry={() => void load()} />;

  const accounts = data?.data ?? [];
  const accountTitle = modal?.type === 'account' && modal.account ? 'Editar cuenta' : 'Nueva cuenta';

  return (
    <div className={styles.section}>
      <div className={styles.header}>
        <span className={styles.label}>Total en COP</span>
        <span className={styles.total} data-testid="accounts-total">
          <CurrencyValue amount={data?.meta.total_cop ?? 0} currency="COP" />
        </span>
        {data?.meta.note ? <span className={styles.note}>{data.meta.note}</span> : null}
      </div>

      <p className={styles.eyebrow}>Tus cuentas</p>
      {accounts.length === 0 ? (
        <p className={styles.empty}>Aún no hay cuentas registradas.</p>
      ) : (
        <div className={styles.list}>
          {accounts.map((account) => {
            const attr = account.attributes;
            const foreign = attr.currency !== 'COP';
            return (
              <button
                key={account.id || 'principal'}
                type="button"
                className={styles.row}
                data-testid={`financial-account-${account.id || 'principal'}`}
                // La Principal llega sin id mientras no se cree ninguna cuenta (la API no escribe en un GET):
                // todavía no se puede editar.
                disabled={!account.id}
                onClick={() => account.id && setModal({ type: 'account', account })}
              >
                <span className={styles.rowMain}>
                  <span className={styles.rowName}>{attr.name}</span>
                  <span className={styles.rowSub}>
                    {attr.currency} · {kindLabel(account)}
                    {attr.institution ? ` · ${attr.institution}` : ''}
                    {attr.is_default ? ' · Principal' : ''}
                  </span>
                  {attr.kind === 'liability' && attr.terminacion ? (
                    <span className={styles.rowSub}>
                      <span data-testid="account-terminacion">{attr.terminacion}</span>
                      {attr.dia_corte != null ? <span data-testid="account-dia-corte"> · Corte: día {attr.dia_corte}</span> : null}
                      {attr.dia_limite_pago != null ? (
                        <span data-testid="account-dia-limite-pago"> · Límite de pago: día {attr.dia_limite_pago}</span>
                      ) : null}
                      {attr.dia_habitual_pago != null ? (
                        <span data-testid="account-dia-habitual-pago"> · Sueles pagar el {attr.dia_habitual_pago}</span>
                      ) : null}
                      {attr.fechas_supuestas ? (
                        <span data-testid="account-fechas-supuestas"> · Fechas supuestas, sin verificar</span>
                      ) : null}
                    </span>
                  ) : null}
                  {foreign && attr.exchange_rate?.fallback ? (
                    <span className={styles.rowSub}>TRM del último día hábil ({attr.exchange_rate.source_date})</span>
                  ) : null}
                </span>
                <span className={styles.rowRight}>
                  <span
                    className={attr.kind === 'liability' ? styles.amountLiability : styles.amount}
                    data-testid="account-balance"
                  >
                    <CurrencyValue
                      amount={attr.balance}
                      currency={attr.currency}
                      minimumFractionDigits={fractionDigits(attr.currency)}
                      maximumFractionDigits={fractionDigits(attr.currency)}
                    />
                  </span>
                  {foreign ? (
                    <span className={styles.rowSub} data-testid="account-balance-cop">
                      {attr.balance_cop == null ? 'Sin TRM disponible' : <>≈ <CurrencyValue amount={attr.balance_cop} currency="COP" /></>}
                    </span>
                  ) : null}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className={styles.actions}>
        <button type="button" className={styles.link} onClick={() => setModal({ type: 'account', account: null })}>
          Nueva cuenta
        </button>
        {accounts.length > 1 ? (
          <button type="button" className={styles.link} onClick={() => setModal({ type: 'transfer' })}>
            Trasladar
          </button>
        ) : null}
      </div>

      {/* ASC-10: en móvil el editor va en línea (la hoja IonModal no recibe eventos de React en pruebas ni
          deja ver la tarjeta editada al lado); en escritorio sigue el panel lateral. */}
      {modal?.type === 'account' && !desktop ? (
        <section className={styles.editor} aria-label={accountTitle}>
          <h3 className={styles.editorTitle}>{accountTitle}</h3>
          <p className={styles.note}>{ACCOUNT_SUBTITLE}</p>
          <FinancialAccountComposer
            account={modal.account}
            loading={saving}
            onCreate={handleCreate}
            onUpdate={handleUpdate}
            onCancel={close}
          />
        </section>
      ) : null}
      {desktop ? (
        <CrudModal
          isOpen={modal?.type === 'account'}
          title={accountTitle}
          subtitle={ACCOUNT_SUBTITLE}
          onClose={close}
        >
          {modal?.type === 'account' ? (
            <FinancialAccountComposer
              account={modal.account}
              loading={saving}
              onCreate={handleCreate}
              onUpdate={handleUpdate}
              onCancel={close}
            />
          ) : null}
        </CrudModal>
      ) : null}

      <CrudModal
        isOpen={modal?.type === 'transfer'}
        title="Traslado entre cuentas"
        subtitle="No cuenta como ingreso ni como gasto"
        onClose={close}
      >
        {modal?.type === 'transfer' ? (
          <AccountTransferComposer accounts={accounts} loading={saving} onSubmit={handleTransfer} onCancel={close} />
        ) : null}
      </CrudModal>
    </div>
  );
};
