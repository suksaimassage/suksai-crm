/**
 * RitualesKpiCards — four KPI cards of the Masajes catalogue: Masajes activos,
 * Precio medio, Categorías (segmented bar coloured per category) and
 * Reservas / mes. Figures come from `computeRitualesKPI` (active services,
 * final prices) and `useReservasMes`. Bars are decorative (the value is text).
 */

import type { ReactElement, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@infra/components/ui/core/Skeleton';
import type { IRitualesKPI } from '@infra/utils/rituales.stats';
import type { TTipoServicioId } from '@domain/types';
import { formatEuros, shortCategoriaLabel } from './rituales.utils';
import type { TCategoriaTone } from './rituales.utils';
import { IcoCalendar, IcoCategories, IcoEuro, IcoLotus } from './rituales.icons';
import {
  StyledKpiBar,
  StyledKpiCard,
  StyledKpiContainer,
  StyledKpiIcon,
  StyledKpiLabel,
  StyledKpiList,
  StyledKpiMain,
  StyledKpiSegment,
  StyledKpiSegments,
  StyledKpiSub,
  StyledKpiValue,
} from './RitualesKpiCards.styles';

export interface IKpiCategoriaSegment {
  readonly id: TTipoServicioId;
  readonly tone: TCategoriaTone;
  /** Active services of the category (segment weight). */
  readonly count: number;
}

interface IRitualesKpiCardsProps {
  readonly kpi: IRitualesKPI;
  readonly segments: readonly IKpiCategoriaSegment[];
  readonly reservasMes: number | null;
  readonly isReservasLoading: boolean;
  readonly isLoading: boolean;
  readonly locale: string;
}

interface IKpiCardProps {
  readonly icon: ReactNode;
  readonly label: string;
  readonly value: string;
  readonly sub: string;
  readonly isLoading: boolean;
  readonly bar: ReactNode;
}

const KpiCard = ({ icon, label, value, sub, isLoading, bar }: IKpiCardProps): ReactElement => (
  <StyledKpiCard>
    <StyledKpiIcon aria-hidden="true">{icon}</StyledKpiIcon>
    <StyledKpiLabel>{label}</StyledKpiLabel>
    <StyledKpiMain>
      {isLoading ? (
        <Skeleton variant="text" width="50%" height="28px" />
      ) : (
        <>
          <StyledKpiValue>{value}</StyledKpiValue>
          {sub !== '' && <StyledKpiSub>{sub}</StyledKpiSub>}
        </>
      )}
    </StyledKpiMain>
    {bar}
  </StyledKpiCard>
);

export const RitualesKpiCards = ({
  kpi,
  segments,
  reservasMes,
  isReservasLoading,
  isLoading,
  locale,
}: IRitualesKpiCardsProps): ReactElement => {
  const { t } = useTranslation('rituales');
  const integer = new Intl.NumberFormat(locale, { maximumFractionDigits: 0 });
  const empty = t('kpi.empty');

  const activosPct = kpi.enCarta > 0 ? (kpi.activos / kpi.enCarta) * 100 : 0;
  const precioValue = kpi.precioMedio === null ? empty : formatEuros(kpi.precioMedio, locale);
  const precioSub =
    kpi.precioMin === null || kpi.precioMax === null
      ? ''
      : t('kpi.precioRango', {
          min: formatEuros(kpi.precioMin, locale),
          max: formatEuros(kpi.precioMax, locale),
        });
  const categoriasSub = kpi.categorias.map((c) => shortCategoriaLabel(c.nombre)).join(' · ');
  const visibleSegments = segments.filter((s) => s.count > 0);

  return (
    <StyledKpiContainer aria-label={t('kpi.groupLabel')}>
      <StyledKpiList>
        <KpiCard
          icon={<IcoLotus />}
          label={t('kpi.activos')}
          value={integer.format(kpi.activos)}
          sub={t('kpi.activosSub', {
            activos: integer.format(kpi.activos),
            total: integer.format(kpi.enCarta),
          })}
          isLoading={isLoading}
          bar={<StyledKpiBar aria-hidden="true" $pct={isLoading ? 0 : activosPct} $tone="jungle" />}
        />
        <KpiCard
          icon={<IcoEuro />}
          label={t('kpi.precioMedio')}
          value={precioValue}
          sub={precioSub}
          isLoading={isLoading}
          bar={<StyledKpiBar aria-hidden="true" $pct={0} $tone="gold" />}
        />
        <KpiCard
          icon={<IcoCategories />}
          label={t('kpi.categorias')}
          value={integer.format(kpi.categorias.length)}
          sub={categoriasSub}
          isLoading={isLoading}
          bar={
            <StyledKpiSegments aria-hidden="true">
              {!isLoading &&
                visibleSegments.map((s) => (
                  <StyledKpiSegment key={s.id} $tone={s.tone} $weight={s.count} />
                ))}
            </StyledKpiSegments>
          }
        />
        <KpiCard
          icon={<IcoCalendar />}
          label={t('kpi.reservasMes')}
          value={reservasMes === null ? empty : integer.format(reservasMes)}
          sub={t('kpi.reservasSub')}
          isLoading={isLoading || isReservasLoading}
          bar={<StyledKpiBar aria-hidden="true" $pct={0} $tone="gold" />}
        />
      </StyledKpiList>
    </StyledKpiContainer>
  );
};
