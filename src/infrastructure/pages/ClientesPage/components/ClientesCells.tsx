/**
 * ClientesCells — value renderers shared by `ClientesTable` and `ClientesCards`.
 *
 * Dates are formatted against a `now` passed by the caller (one `new Date()`
 * per render of the list, so every row agrees on «hoy» / «ayer»).
 */

import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import {
  formatNextCita,
  formatRelativeVisit,
  formatShortDate,
  getFrequencyView,
  getServiceAccent,
  resolveClientesLocale,
} from '../clientes.view';
import { IcoCalendar } from './clientes.icons';
import {
  StyledBar,
  StyledBars,
  StyledCitaPill,
  StyledFrequency,
  StyledMuted,
  StyledSecondLine,
  StyledService,
  StyledServiceDot,
  StyledServiceText,
  StyledTwoLine,
} from './ClientesCells.styles';

const BAR_INDEXES = [0, 1, 2] as const;

export const FrequencyBars = ({
  visitsPerMonth,
}: {
  readonly visitsPerMonth: number;
}): ReactElement => {
  const { t } = useTranslation('clientes');
  const { level, labelKey } = getFrequencyView(visitsPerMonth);
  return (
    <StyledFrequency>
      <StyledBars aria-hidden="true">
        {BAR_INDEXES.map((i) => (
          <StyledBar key={i} $index={i} $level={level} />
        ))}
      </StyledBars>
      {t(labelKey)}
    </StyledFrequency>
  );
};

export const LastVisit = ({
  date,
  now,
}: {
  readonly date: Date | null;
  readonly now: Date;
}): ReactElement => {
  const { t, i18n } = useTranslation('clientes');
  if (date === null) return <StyledMuted>{t('relative.sinVisitas')}</StyledMuted>;
  const locale = resolveClientesLocale(i18n.language);
  return (
    <StyledTwoLine>
      <span>{formatShortDate(date, locale)}</span>
      <StyledSecondLine>{formatRelativeVisit(date, now, t)}</StyledSecondLine>
    </StyledTwoLine>
  );
};

export const NextCita = ({
  date,
  now,
  variant = 'pill',
}: {
  readonly date: Date | null;
  readonly now: Date;
  /** `pill` (table) or `inline` (cards: calendar icon + gold text). */
  readonly variant?: 'pill' | 'inline';
}): ReactElement => {
  const { t, i18n } = useTranslation('clientes');
  if (date === null) {
    return (
      <>
        <StyledMuted aria-hidden="true">—</StyledMuted>
        <VisuallyHidden>{t('table.sinProximaCita')}</VisuallyHidden>
      </>
    );
  }
  const value = formatNextCita(date, now, resolveClientesLocale(i18n.language), t);
  return (
    <StyledCitaPill $plain={variant === 'inline'}>
      {variant === 'inline' && <IcoCalendar />}
      <VisuallyHidden>{`${t('table.proximaCita')}: `}</VisuallyHidden>
      {value}
    </StyledCitaPill>
  );
};

export const ServiceLabel = ({ name }: { readonly name: string | null }): ReactElement => {
  const { t } = useTranslation('clientes');
  if (name === null) {
    return (
      <>
        <StyledMuted aria-hidden="true">—</StyledMuted>
        <VisuallyHidden>{t('table.sinServicio')}</VisuallyHidden>
      </>
    );
  }
  return (
    <StyledService>
      <StyledServiceDot aria-hidden="true" $accent={getServiceAccent(name)} />
      <StyledServiceText title={name}>{name}</StyledServiceText>
    </StyledService>
  );
};
