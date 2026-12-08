import { useMemo, useState } from 'react';
import { Button } from '../../atoms/Button';
import { DateInput } from '../../atoms/DateInput';
import { NumberInput } from '../../atoms/NumberInput';
import { SelectInput } from '../../atoms/SelectInput';
import { TextInput } from '../../atoms/TextInput';
import type { AccountTransferPayload, FinancialAccount } from '../../../types/finance.types';
import {
  buildTransferPayload,
  formatRate,
  impliedRate,
  needsTwoAmounts,
  newClientKey,
  rateDeltaPct,
  type TransferSide,
} from '../../../utils/accountTransfer';
import styles from '../ComposerForm.module.css';

// ASC-6: traslado entre cuentas propias. No es ingreso ni gasto. Si las monedas difieren se
// registran los dos montos reales (lo que sale y lo que entra); la API manda la diferencia
// contra la TRM a "Costos financieros".

const todayIso = (): string => {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
};

const sideOf = (accounts: FinancialAccount[], id: string): (TransferSide & { account: FinancialAccount }) | null => {
  const account = accounts.find((item) => item.id === id);
  return account ? { id: account.id, currency: account.attributes.currency, account } : null;
};

export interface AccountTransferComposerProps {
  accounts: FinancialAccount[];
  loading?: boolean;
  onSubmit: (payload: AccountTransferPayload) => Promise<void>;
  onCancel?: () => void;
}

export const AccountTransferComposer = ({ accounts, loading, onSubmit, onCancel }: AccountTransferComposerProps) => {
  const [fromId, setFromId] = useState('');
  const [toId, setToId] = useState('');
  const [fromAmount, setFromAmount] = useState<number | ''>('');
  const [toAmount, setToAmount] = useState<number | ''>('');
  const [date, setDate] = useState(todayIso());
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Una llave por envío: los reintentos del mismo formulario no duplican el traslado.
  const [clientKey, setClientKey] = useState(newClientKey);

  const options = useMemo(
    () => accounts
      .filter((account) => !account.attributes.archived)
      .map((account) => ({ value: account.id, label: `${account.attributes.name} · ${account.attributes.currency}` })),
    [accounts],
  );

  const from = sideOf(accounts, fromId);
  const to = sideOf(accounts, toId);
  const twoAmounts = needsTwoAmounts(from, to);
  const rate = from && to && twoAmounts ? impliedRate(from, to, Number(fromAmount || 0), Number(toAmount || 0)) : null;
  const foreign = twoAmounts ? (from?.currency !== 'COP' ? from : to) : null;
  const reference = foreign?.account.attributes.exchange_rate?.rate ?? null;
  const delta = rateDeltaPct(rate, reference);

  const reset = () => {
    setFromId('');
    setToId('');
    setFromAmount('');
    setToAmount('');
    setDate(todayIso());
    setDescription('');
    setError(null);
    setClientKey(newClientKey());
  };

  const handleSubmit = async () => {
    if (!from || !to) {
      setError('Elige la cuenta de origen y la de destino.');
      return;
    }
    if (from.id === to.id) {
      setError('El traslado necesita dos cuentas distintas.');
      return;
    }
    if (!(Number(fromAmount) > 0) || (twoAmounts && !(Number(toAmount) > 0))) {
      setError(twoAmounts ? 'Escribe lo que salió y lo que entró, los dos mayores que cero.' : 'Escribe un monto mayor que cero.');
      return;
    }

    setError(null);
    try {
      await onSubmit(buildTransferPayload({
        from,
        to,
        fromAmount: Number(fromAmount),
        toAmount: Number(toAmount || 0),
        date,
        description,
        clientKey,
      }));
      reset();
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'No fue posible registrar el traslado.');
    }
  };

  const handleCancel = () => {
    reset();
    onCancel?.();
  };

  const amountFormat = (currency?: string) => (currency && currency !== 'COP' ? 'decimal' : 'currency');

  return (
    <section className={styles.panel}>
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <p className={styles.sectionEyebrow}>Traslado</p>
            <h3 className={styles.sectionTitle}>Entre tus cuentas</h3>
          </div>
          <p className={styles.sectionText}>
            Mover plata entre tus cuentas no es ingreso ni gasto. Si cambias de moneda, escribe lo que salió y
            lo que entró: la diferencia contra la TRM queda como costo financiero.
          </p>
        </div>

        <div className={styles.grid}>
          <SelectInput
            name="transfer-from"
            label="Desde"
            value={fromId}
            onChange={(value) => setFromId(String(value))}
            options={options}
            placeholder="Cuenta de origen"
            required
          />
          <SelectInput
            name="transfer-to"
            label="Hacia"
            value={toId}
            onChange={(value) => setToId(String(value))}
            options={options}
            placeholder="Cuenta de destino"
            required
          />
          {twoAmounts ? (
            <>
              <NumberInput
                name="transfer-from-amount"
                label={`Sale (${from?.currency})`}
                value={fromAmount}
                onChange={setFromAmount}
                format={amountFormat(from?.currency)}
                step={from?.currency === 'COP' ? undefined : 0.01}
                required
              />
              <NumberInput
                name="transfer-to-amount"
                label={`Entra (${to?.currency})`}
                value={toAmount}
                onChange={setToAmount}
                format={amountFormat(to?.currency)}
                step={to?.currency === 'COP' ? undefined : 0.01}
                required
              />
              <p className={`${styles.sectionText} ${styles.spanTwo}`} data-testid="implied-rate">
                {rate != null ? `Tasa implícita ${formatRate(rate)} COP/${foreign?.currency}` : 'Tasa implícita: escribe los dos montos'}
                {reference ? ` · TRM ${formatRate(reference)}` : ' · TRM sin dato'}
                {delta != null ? ` (${delta > 0 ? '+' : ''}${formatRate(delta)} %)` : ''}
              </p>
            </>
          ) : (
            <div className={styles.spanTwo}>
              <NumberInput
                name="transfer-amount"
                label={from ? `Monto (${from.currency})` : 'Monto'}
                value={fromAmount}
                onChange={setFromAmount}
                format={amountFormat(from?.currency)}
                step={from && from.currency !== 'COP' ? 0.01 : undefined}
                required
              />
            </div>
          )}
          <DateInput name="transfer-date" label="Fecha" value={date} onChange={setDate} required />
          <TextInput
            name="transfer-description"
            label="Descripción (opcional)"
            value={description}
            onChange={setDescription}
          />
        </div>
      </div>

      {error ? <p className={styles.error}>{error}</p> : null}

      <div className={styles.actions} data-composer-actions>
        <Button label="Cancelar" variant="ghost" onClick={handleCancel} />
        <Button label="Registrar traslado" onClick={() => void handleSubmit()} loading={loading} />
      </div>
    </section>
  );
};
