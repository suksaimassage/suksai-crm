/**
 * DashboardPanel.tsx
 *
 * Compound card shared by every Dashboard overview block:
 *
 *   <DashboardPanel labelledBy={titleId}>
 *     <DashboardPanel.Header titleId={titleId} title="Agenda de hoy" link={{ to, label }} />
 *     …content…
 *   </DashboardPanel>
 *
 * plus the loading skeleton and inline error/empty states every panel uses.
 */

import type { ReactElement, ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Skeleton } from '@infra/components/ui/core/Skeleton';
import { Empty } from '@infra/components/ui/common/Empty';
import {
  StyledPanel,
  StyledPanelHeader,
  StyledPanelHeading,
  StyledPanelLink,
  StyledPanelState,
  StyledPanelTitle,
  StyledSkeletonStack,
} from './DashboardPanel.styles';

/** Routes the panel header links may point to. */
export type TPanelLinkTarget =
  | '/dashboard/agenda'
  | '/dashboard/clientes'
  | '/dashboard/terapeutas';

interface IPanelRootProps {
  readonly labelledBy: string;
  readonly children: ReactNode;
  readonly className?: string;
  readonly 'aria-busy'?: boolean;
}

const PanelRoot = ({
  labelledBy,
  children,
  className,
  'aria-busy': ariaBusy,
}: IPanelRootProps): ReactElement => (
  <StyledPanel aria-labelledby={labelledBy} className={className} aria-busy={ariaBusy}>
    {children}
  </StyledPanel>
);

interface IPanelHeaderProps {
  readonly titleId: string;
  readonly title: string;
  /** Extra element next to the title (count badge, peak pill…). */
  readonly adornment?: ReactNode;
  /** Right-aligned content before the link (legend…). */
  readonly aside?: ReactNode;
  readonly link?: { readonly to: TPanelLinkTarget; readonly label: string };
}

const PanelHeader = ({
  titleId,
  title,
  adornment,
  aside,
  link,
}: IPanelHeaderProps): ReactElement => (
  <StyledPanelHeader>
    <StyledPanelHeading>
      <StyledPanelTitle id={titleId}>{title}</StyledPanelTitle>
      {adornment}
    </StyledPanelHeading>
    {aside}
    {link !== undefined && (
      <StyledPanelLink as={Link} to={link.to}>
        {link.label}
      </StyledPanelLink>
    )}
  </StyledPanelHeader>
);

interface IPanelSkeletonProps {
  readonly rows?: number;
  readonly rowHeight?: number;
}

/** Placeholder rows shown while the dashboard data loads. */
const PanelSkeleton = ({ rows = 3, rowHeight = 48 }: IPanelSkeletonProps): ReactElement => (
  <StyledSkeletonStack aria-hidden="true">
    {Array.from({ length: rows }, (_, i) => (
      <Skeleton key={i} variant="rectangular" width="100%" height={rowHeight} />
    ))}
  </StyledSkeletonStack>
);

interface IPanelMessageProps {
  readonly kind: 'error' | 'empty';
  readonly title?: string;
  readonly description?: string;
}

/** Inline error (data failed) or empty state inside a panel. */
const PanelMessage = ({ kind, title, description }: IPanelMessageProps): ReactElement => {
  const { t } = useTranslation('dashboard');
  return (
    // No role here: `Empty preset="error"` already renders its own role="alert".
    <StyledPanelState>
      <Empty
        preset={kind === 'error' ? 'error' : 'no-data'}
        size="sm"
        title={title ?? (kind === 'error' ? t('overview.errorTitle') : undefined)}
        description={description ?? (kind === 'error' ? t('overview.errorDescription') : undefined)}
      />
    </StyledPanelState>
  );
};

export const DashboardPanel = Object.assign(PanelRoot, {
  Header: PanelHeader,
  Skeleton: PanelSkeleton,
  Message: PanelMessage,
});
