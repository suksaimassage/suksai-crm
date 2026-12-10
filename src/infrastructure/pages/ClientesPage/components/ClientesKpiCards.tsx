/**
 * ClientesKpiCards — four KPI cards of the client list: Total clientes,
 * Nuevos (30 días), Recurrencia and Gasto medio. Values come from
 * `useClientes().kpi`; numbers / currency / percent use Intl in the UI
 * language. Bars are decorative (the value is in the text).
 */

import type { ReactElement, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@infra/components/ui/core/Skeleton';
import type { IClientesKPIData } from '../Clientes.types';
import { resolveClientesLocale } from '../clientes.view';
import { IcoCycle, IcoEuro, IcoSparkle, IcoUser } from './clientes.icons';
import {
  StyledKpiBar,
  StyledKpiCard,
  StyledKpiContainer,
  StyledKpiIcon,
  StyledKpiLabel,
  StyledKpiList,
  StyledKpiMain,
  StyledKpiSub,
  StyledKpiSubShort,
  StyledKpiValue,
} from './ClientesKpiCards.styles';
import type { TKpiBarTone } from './ClientesKpiCards.styles';

interface IClientesKpiCardsProps {
  readonly kpi: IClientesKPIData;
  readonly isLoading: boolean;
}

interface IKpiCardProps {
  readonly icon: ReactNode;
  readonly label: string;
  readonly value: string;
  readonly sub: string;
  readonly subShort?: string;
  readonly bar?: { readonly pct: number; readonly tone: TKpiBarTone };
  readonly isLoading: boolean;
}

const KpiCard = ({
  icon,
  label,
  value,
  sub,
  subShort,
  bar,
  isLoading,
}: IKpiCardProps): ReactElement => (
  <StyledKpiCard>
    <StyledKpiIcon aria-hidden="true">{icon}</StyledKpiIcon>
    <StyledKpiLabel>{label}</StyledKpiLabel>
    <StyledKpiMain>
      {isLoading ? (
        <Skeleton variant="text" width="60%" height="28px" />
      ) : (
        <>
          <StyledKpiValue>{value}</StyledKpiValue>
          <StyledKpiSub>{sub}</StyledKpiSub>
          {subShort !== undefined && <StyledKpiSubShort>{subShort}</StyledKpiSubShort>}
        </>
      )}
    </StyledKpiMain>
    {bar !== undefined && (
      <StyledKpiBar aria-hidden="true" $pct={isLoading ? 0 : bar.pct} $tone={bar.tone} />
    )}
  </StyledKpiCard>
);

export const ClientesKpiCards = ({ kpi, isLoading }: IClientesKpiCardsProps): ReactElement => {
  const { t, i18n } = useTranslation('clientes');
  const locale = resolveClientesLocale(i18n.language);

  const integer = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const percent = new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 0 });
  const euros = new Intl.NumberFormat(locale, {
    style: 'currency',
    currency: 'EUR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const totalSub = `${t('kpiCard.nuevos', { count: kpi.nuevos30Dias })} · ${t('kpiCard.inactivos', {
    count: kpi.inactivos,
  })}`;

  return (
    <StyledKpiContainer aria-label={t('kpiCard.groupLabel')}>
      <StyledKpiList>
        <KpiCard
          icon={<IcoUser />}
          label={t('kpi.totalClientes')}
          value={integer.format(kpi.totalClientes)}
          sub={totalSub}
          bar={{ pct: kpi.nuevosPctTotal, tone: 'lotus' }}
          isLoading={isLoading}
        />
        <KpiCard
          icon={<IcoSparkle />}
          label={t('kpi.nuevos30Dias')}
          value={integer.format(kpi.nuevos30Dias)}
          sub={t('kpiCard.nuevosSub', { pct: percent.format(kpi.nuevosPctTotal / 100) })}
          bar={{ pct: kpi.nuevosPctTotal, tone: 'lotus' }}
          isLoading={isLoading}
        />
        <KpiCard
          icon={<IcoCycle />}
          label={t('kpi.recurrencia')}
          value={percent.format(kpi.recurrenciaPct / 100)}
          sub={t('kpiCard.recurrenciaSub')}
          bar={{ pct: kpi.recurrenciaPct, tone: 'gold' }}
          isLoading={isLoading}
        />
        <KpiCard
          icon={<IcoEuro />}
          label={t('kpi.gastoMedio')}
          value={euros.format(kpi.gastoMedioCliente)}
          sub={t('kpiCard.gastoSub')}
          subShort={t('kpiCard.gastoSubShort')}
          isLoading={isLoading}
        />
      </StyledKpiList>
    </StyledKpiContainer>
  );
};
