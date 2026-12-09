import { useEffect, useState } from 'react';
import { useAgentUI } from '../contexts/AgentUIContext';
import { financeService } from '../services/financeService';
import type { CashFlow } from '../types/finance.types';

// ASC-11: lectura del cash_flow para la línea de saldos. Cargando o con fallo devuelve null (no se muestra nada).
export const useCashFlowBalances = (): CashFlow | null => {
  const { dataVersion } = useAgentUI();
  const [cashFlow, setCashFlow] = useState<CashFlow | null>(null);

  useEffect(() => {
    let active = true;
    financeService.fetchCashFlow()
      .then((data) => { if (active) setCashFlow(data); })
      .catch(() => { if (active) setCashFlow(null); });
    return () => { active = false; };
  }, [dataVersion]);

  return cashFlow;
};
