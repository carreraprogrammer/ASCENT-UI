import { useEffect, useMemo, useState } from 'react';
import { Button } from '../../atoms/Button';
import { DateInput } from '../../atoms/DateInput';
import { NumberInput } from '../../atoms/NumberInput';
import { SegmentedControl } from '../../atoms/SegmentedControl';
import { TextInput } from '../../atoms/TextInput';
import type {
  AccountCurrency,
  AccountKind,
  FinancialAccount,
  FinancialAccountPayload,
} from '../../../types/finance.types';
import styles from '../ComposerForm.module.css';

// ASC-6: cada cuenta tiene su moneda (COP por defecto) y su tipo. El pasivo deja listo el
// ticket de tarjeta de crédito; hoy no cambia ningún cálculo más allá de restar en el total.
const CURRENCY_OPTIONS = [
  { value: 'COP', label: 'COP' },
  { value: 'USD', label: 'USD' },
];

const KIND_OPTIONS = [
  { value: 'asset', label: 'Activo' },
  { value: 'liability', label: 'Pasivo' },
];

interface Values {
  name: string;
  institution: string;
  currency: AccountCurrency;
  kind: AccountKind;
  initialBalance: number | '';
  initialBalanceDate: string;
  terminacion: string;
  diaCorte: number | '';
  diaLimitePago: number | '';
  diaHabitualPago: number | '';
}

const emptyValues: Values = {
  name: '',
  institution: '',
  currency: 'COP',
  kind: 'asset',
  initialBalance: '',
  initialBalanceDate: '',
  terminacion: '',
  diaCorte: '',
  diaLimitePago: '',
  diaHabitualPago: '',
};

const valuesFromAccount = (account: FinancialAccount | null): Values => {
  if (!account) return emptyValues;
  const attr = account.attributes;
  return {
    name: attr.name,
    institution: attr.institution ?? '',
    currency: attr.currency,
    kind: attr.kind,
    initialBalance: '',
    initialBalanceDate: '',
    terminacion: attr.terminacion ?? '',
    diaCorte: attr.dia_corte ?? '',
    diaLimitePago: attr.dia_limite_pago ?? '',
    diaHabitualPago: attr.dia_habitual_pago ?? '',
  };
};

const toDay = (value: number | ''): number | null => (value === '' ? null : Number(value));

export interface FinancialAccountComposerProps {
  account?: FinancialAccount | null;
  loading?: boolean;
  onCreate: (payload: FinancialAccountPayload) => Promise<void>;
  onUpdate: (id: string, payload: Partial<FinancialAccountPayload>) => Promise<void>;
  onCancel?: () => void;
}

export const FinancialAccountComposer = ({
  account = null,
  loading,
  onCreate,
  onUpdate,
  onCancel,
}: FinancialAccountComposerProps) => {
  const [values, setValues] = useState<Values>(emptyValues);
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(account);
  const submitLabel = useMemo(() => (isEditing ? 'Guardar cambios' : 'Crear cuenta'), [isEditing]);

  useEffect(() => {
    setValues(valuesFromAccount(account));
    setError(null);
  }, [account]);

  const reset = () => {
    setValues(emptyValues);
    setError(null);
  };

  const handleSubmit = async () => {
    if (!values.name.trim()) {
      setError('Escribe el nombre de la cuenta.');
      return;
    }

    const payload: FinancialAccountPayload = {
      name: values.name.trim(),
      currency: values.currency,
      kind: values.kind,
      institution: values.institution.trim() || null,
    };
    // ASC-10: terminación y fechas solo aplican a las tarjetas (pasivos).
    if (values.kind === 'liability') {
      payload.terminacion = values.terminacion.trim() || null;
      payload.dia_corte = toDay(values.diaCorte);
      payload.dia_limite_pago = toDay(values.diaLimitePago);
      payload.dia_habitual_pago = toDay(values.diaHabitualPago);
    }
    // El saldo inicial solo se registra al crear (la API lo guarda como ajuste de saldo).
    if (!isEditing && values.initialBalance !== '' && Number(values.initialBalance) !== 0) {
      payload.initial_balance = Number(values.initialBalance);
      if (values.initialBalanceDate) payload.initial_balance_date = values.initialBalanceDate;
    }

    setError(null);
    try {
      if (account) {
        await onUpdate(account.id, payload);
      } else {
        await onCreate(payload);
        reset();
      }
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'No fue posible guardar la cuenta.');
    }
  };

  const handleCancel = () => {
    reset();
    onCancel?.();
  };

  return (
    <section className={styles.panel}>
      <div className={styles.section}>
        <div className={styles.sectionHeader}>
          <div>
            <p className={styles.sectionEyebrow}>Cuenta</p>
            <h3 className={styles.sectionTitle}>Dónde vive tu dinero</h3>
          </div>
          <p className={styles.sectionText}>
            Cada cuenta lleva su saldo en su propia moneda. Los totales se muestran en COP con la TRM del día.
          </p>
        </div>

        <div className={styles.grid}>
          <div className={styles.spanTwo}>
            <TextInput
              name="financial-account-name"
              label="Nombre"
              value={values.name}
              onChange={(name) => setValues((current) => ({ ...current, name }))}
              required
            />
          </div>
          <SegmentedControl
            name="financial-account-currency"
            label="Moneda"
            value={values.currency}
            options={CURRENCY_OPTIONS}
            onChange={(currency) => setValues((current) => ({ ...current, currency: currency as AccountCurrency }))}
            required
          />
          <SegmentedControl
            name="financial-account-kind"
            label="Tipo"
            value={values.kind}
            options={KIND_OPTIONS}
            onChange={(kind) => setValues((current) => ({ ...current, kind: kind as AccountKind }))}
            required
          />
          <div className={styles.spanTwo}>
            <TextInput
              name="financial-account-institution"
              label="Entidad (opcional)"
              value={values.institution}
              onChange={(institution) => setValues((current) => ({ ...current, institution }))}
            />
          </div>
          {values.kind === 'liability' ? (
            <>
              <TextInput
                name="financial-account-terminacion"
                label="Terminación"
                value={values.terminacion}
                maxLength={4}
                onChange={(terminacion) => setValues((current) => ({ ...current, terminacion }))}
              />
              <NumberInput
                name="financial-account-dia-corte"
                label="Día de corte"
                value={values.diaCorte}
                min={1}
                max={31}
                format="integer"
                onChange={(diaCorte) => setValues((current) => ({ ...current, diaCorte }))}
              />
              <NumberInput
                name="financial-account-dia-limite-pago"
                label="Día límite de pago"
                value={values.diaLimitePago}
                min={1}
                max={31}
                format="integer"
                onChange={(diaLimitePago) => setValues((current) => ({ ...current, diaLimitePago }))}
              />
              <NumberInput
                name="financial-account-dia-habitual-pago"
                label="Día en que sueles pagar"
                value={values.diaHabitualPago}
                min={1}
                max={31}
                format="integer"
                onChange={(diaHabitualPago) => setValues((current) => ({ ...current, diaHabitualPago }))}
              />
            </>
          ) : null}
          {!isEditing ? (
            <>
              <NumberInput
                name="financial-account-initial-balance"
                label={`Saldo inicial en ${values.currency} (opcional)`}
                value={values.initialBalance}
                onChange={(initialBalance) => setValues((current) => ({ ...current, initialBalance }))}
                format={values.currency === 'COP' ? 'currency' : 'decimal'}
                step={values.currency === 'COP' ? undefined : 0.01}
              />
              <DateInput
                name="financial-account-initial-balance-date"
                label="Fecha del saldo (opcional)"
                value={values.initialBalanceDate}
                onChange={(initialBalanceDate) => setValues((current) => ({ ...current, initialBalanceDate }))}
              />
            </>
          ) : null}
        </div>
      </div>

      {error ? <p className={styles.error}>{error}</p> : null}

      <div className={styles.actions} data-composer-actions>
        <Button label="Cancelar" variant="ghost" onClick={handleCancel} />
        <Button label={submitLabel} onClick={() => void handleSubmit()} loading={loading} />
      </div>
    </section>
  );
};
