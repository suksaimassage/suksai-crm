import styled, { css } from 'styled-components';
import type { TAgendaEvtVariant, TEstadoCita } from '@domain/types';
import type { TTheme } from '@infra/styles/themes/light.theme';

// ── Shared helpers ────────────────────────────────────────────────────────────

const hairline = (theme: TTheme): string =>
  `${theme.border.width.xs} ${theme.border.style.solid} ${
    theme.isDark ? theme.border.color.neutral.light : theme.color.neutralWarm[200]
  }`;

/** `brand.ink` has no dark variant → dark mode swaps to text tokens. */
const inkStrong = (theme: TTheme): string =>
  theme.isDark ? theme.color.text.primary[100] : theme.color.brand.ink[900];

const inkMuted = (theme: TTheme): string =>
  theme.isDark ? theme.color.text.muted : theme.color.brand.ink[500];

const groupBg = (theme: TTheme): string =>
  theme.isDark ? theme.color.background.light : theme.color.neutralWarm[100];

// ── Responsive table (container query on the card, not the viewport) ──────────
//
// The list card's width depends on the layout around it (rail on the right ≥ xl,
// below the view < xl), so the viewport is a poor proxy: at 1280 px the card is
// ~860 px but at 1024 px it is ~960 px. The table therefore folds on the CARD's
// own width. Below `LIST_COMPACT_MAX` the SALA column collapses to zero width
// (its <th>/<td> stay in the table so the column keeps its semantics for AT) and
// the room is shown visually under the therapist instead.

const LIST_CONTAINER = 'agenda-list';
/** Card width at/under which the table switches to its compact layout. */
const LIST_COMPACT_MAX = '56rem';

const whenCompact = (rules: ReturnType<typeof css>): ReturnType<typeof css> => css`
  @container ${LIST_CONTAINER} (max-width: ${LIST_COMPACT_MAX}) {
    ${rules}
  }
`;

/** Table columns, in DOM order. */
export type TListColumn =
  | 'hora'
  | 'cliente'
  | 'servicio'
  | 'terapeuta'
  | 'sala'
  | 'estado'
  | 'acciones';

/**
 * Fixed-width columns (table-layout: fixed). Columns not listed (cliente,
 * servicio, terapeuta) share the remaining width equally and truncate with an
 * ellipsis. Widths include the cell padding.
 */
const COLUMN_WIDTH: Partial<
  Record<TListColumn, { readonly wide: string; readonly compact: string }>
> = {
  hora: { wide: '9rem', compact: '8rem' },
  sala: { wide: '7.5rem', compact: '0' },
  estado: { wide: '9rem', compact: '8rem' },
  acciones: { wide: '4rem', compact: '3rem' },
};

const columnWidth = (col: TListColumn | undefined): ReturnType<typeof css> => {
  const width = col !== undefined ? COLUMN_WIDTH[col] : undefined;
  if (width === undefined) return css``;
  return css`
    width: ${width.wide};
    ${whenCompact(css`
      width: ${width.compact};
    `)}
  `;
};

/** Compact layout: the SALA <th>/<td> keep their content for AT but take no space. */
const salaCollapse = (col: TListColumn | undefined): ReturnType<typeof css> =>
  col === 'sala'
    ? whenCompact(css`
        padding: 0;
        overflow: hidden;

        & > * {
          position: absolute;
          width: 1px;
          height: 1px;
          margin: -1px;
          overflow: hidden;
          clip: rect(0, 0, 0, 0);
          white-space: nowrap;
        }
      `)
    : css``;

/** Tighter cell padding in the compact layout (shared by head + body cells). */
const compactCellPadding = whenCompact(css`
  padding-inline: ${({ theme }) => theme.spacing.sm};

  &:first-child {
    padding-left: ${({ theme }) => theme.spacing.md};
  }
`);

const focusRing = css`
  &:focus-visible {
    outline: ${({ theme }) => theme.border.width.sm} solid
      ${({ theme }) => theme.color.intent.focusRing};
    outline-offset: -${({ theme }) => theme.border.width.sm};
  }
`;

/**
 * Service-family accent (dot on desktop, bar on mobile) from the cita's
 * `evtVariant` — the same ritual families the calendar legend uses
 * (gold = tradicional, jungle = espalda/reflexología, lotus = pareja/aroma…).
 */
function evtAccent(variant: TAgendaEvtVariant, theme: TTheme): string {
  switch (variant) {
    case 'gold':
      return theme.color.brand.gold[400];
    case 'jungle':
      return theme.isDark ? theme.color.intent.success : theme.color.brand.jungle[700];
    case 'clay':
      return theme.color.brand.clay[500];
    case 'lotus':
      return theme.isDark ? theme.color.tertiary[300] : theme.color.brand.lotus.text;
    case 'pending':
      return theme.color.brand.gold[400];
    case 'sand':
    case 'break':
      return theme.border.color.neutral.medium;
    case 'unassigned':
      return theme.color.text.tertiary;
  }
}

// ── Shell ─────────────────────────────────────────────────────────────────────

export const StyledList = styled.section`
  /* Named inline-size container: the table folds on the card's width, and the
     card never grows with its content (no page-level horizontal overflow). */
  container: ${LIST_CONTAINER} / inline-size;
  min-width: 0;
  background: ${({ theme }) => theme.color.background.card};
  border: ${({ theme }) => hairline(theme)};
  border-radius: ${({ theme }) => theme.border.radius.xl};
  overflow: hidden;
`;

export const StyledListEmpty = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  padding: ${({ theme }) => theme.spacing['2xl']} ${({ theme }) => theme.spacing.lg};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => inkMuted(theme)};
`;

/** Safety net only — the fixed-layout table is designed to fit its card at every width ≥ md. */
export const StyledListScroll = styled.div`
  overflow-x: auto;
`;

// ── Desktop table ─────────────────────────────────────────────────────────────

export const StyledListTable = styled.table`
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => inkStrong(theme)};
`;

export const StyledListHeadCell = styled.th<{ $align?: 'start' | 'end'; $col?: TListColumn }>`
  padding: ${({ theme }) => theme.spacing.md} ${({ theme }) => theme.spacing.md};
  text-align: ${({ $align = 'start' }) => $align};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  letter-spacing: 0.12em;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  color: ${({ theme }) => inkMuted(theme)};
  ${({ $col }) => columnWidth($col)}

  &:first-child {
    padding-left: ${({ theme }) => theme.spacing.lg};
  }

  ${compactCellPadding}
  ${whenCompact(css`
    white-space: normal;
  `)}
  ${({ $col }) => salaCollapse($col)}
`;

/** « · Sala» suffix of the TERAPEUTA header — only shown in the compact layout. */
export const StyledListHeadSuffix = styled.span`
  display: none;

  ${whenCompact(css`
    display: inline;
  `)}
`;

export const StyledListGroupRow = styled.tr`
  background: ${({ theme }) => groupBg(theme)};
`;

export const StyledListGroupHeader = styled.th`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.lg};
  text-align: start;
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${({ theme }) => inkMuted(theme)};
`;

export const StyledListGroupCount = styled.td`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.lg};
  text-align: end;
  white-space: nowrap;
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) => inkMuted(theme)};
`;

/** Day number inside the group header (own element so it stays queryable). */
export const StyledListDayNumber = styled.span<{ $isToday: boolean }>`
  color: ${({ $isToday, theme }) =>
    $isToday
      ? theme.isDark
        ? theme.color.brand.gold[300]
        : theme.color.brand.clay[600]
      : 'inherit'};
`;

export const StyledListTodayPill = styled.span`
  display: inline-flex;
  align-items: center;
  margin-inline-start: ${({ theme }) => theme.spacing.sm};
  padding: 0 ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[400] : theme.color.brand.ink[900]};
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.ink[900] : theme.color.brand.gold[100]};
  letter-spacing: 0.08em;
`;

export const StyledListRow = styled.tr<{ $selected?: boolean; $optimistic?: boolean }>`
  border-bottom: ${({ theme }) => hairline(theme)};
  background: ${({ $selected, theme }) =>
    $selected
      ? theme.isDark
        ? theme.color.brand.gold.bg
        : theme.color.brand.gold[50]
      : 'transparent'};
  box-shadow: ${({ $selected, theme }) =>
    $selected ? `inset ${theme.border.width.sm} 0 0 0 ${theme.color.brand.gold[400]}` : 'none'};
  opacity: ${({ $optimistic }) => ($optimistic ? 0.6 : 1)};
  cursor: pointer;
  transition: opacity 120ms ease;

  &:hover {
    background: ${({ theme }) =>
      theme.isDark ? theme.color.background.light : theme.color.neutralWarm[50]};
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
  }
`;

export const StyledListCell = styled.td<{
  $muted?: boolean;
  $align?: 'start' | 'end';
  $col?: TListColumn;
}>`
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  height: 44px;
  text-align: ${({ $align = 'start' }) => $align};
  white-space: nowrap;
  color: ${({ $muted, theme }) => ($muted ? inkMuted(theme) : inkStrong(theme))};

  &:first-child {
    padding-left: ${({ theme }) => theme.spacing.lg};
  }

  ${compactCellPadding}
  ${({ $col }) => salaCollapse($col)}
`;

/** TERAPEUTA cell body: name, plus the room underneath in the compact layout. */
export const StyledListStack = styled.span`
  display: flex;
  flex-direction: column;
  min-width: 0;
  max-width: 100%;

  & > * {
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

/**
 * Room shown under the therapist when the SALA column is collapsed. Visual
 * duplicate only (aria-hidden in the markup): the SALA cell keeps the
 * accessible value.
 */
export const StyledListInlineSala = styled.span`
  display: none;
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => inkMuted(theme)};

  ${whenCompact(css`
    display: block;
  `)}
`;

export const StyledListTime = styled.span`
  font-variant-numeric: tabular-nums;
  font-weight: ${({ theme }) => theme.typography.weight.medium};
`;

export const StyledListClientCell = styled.span`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  min-width: 0;
  max-width: 100%;
`;

export const StyledListAvatar = styled.span`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  /* Gold-400 + ink in both themes (gold-700 read olive on the petrol surface). */
  background: ${({ theme }) => theme.color.brand.gold[400]};
  color: ${({ theme }) => theme.color.brand.ink[900]};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
`;

export const StyledListItemClient = styled.span<{ $struck?: boolean }>`
  min-width: 0;
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  text-decoration: ${({ $struck }) => ($struck ? 'line-through' : 'none')};
  opacity: ${({ $struck }) => ($struck ? 0.7 : 1)};
`;

export const StyledListService = styled.span`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  min-width: 0;
  max-width: 100%;
`;

export const StyledListServiceDot = styled.span<{ $variant: TAgendaEvtVariant }>`
  flex-shrink: 0;
  width: 6px;
  height: 6px;
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ $variant, theme }) => evtAccent($variant, theme)};
`;

export const StyledListEllipsis = styled.span`
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const StyledListActionsButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border: none;
  border-radius: ${({ theme }) => theme.border.radius.md};
  background: transparent;
  color: ${({ theme }) => inkMuted(theme)};
  font-size: ${({ theme }) => theme.typography.size.md};
  line-height: 1;
  cursor: pointer;

  &:hover,
  &[aria-expanded='true'] {
    background: ${({ theme }) =>
      theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]};
    color: ${({ theme }) => inkStrong(theme)};
  }

  ${focusRing}
`;

// ── Status pill ───────────────────────────────────────────────────────────────

function estadoBadgeStyles(estado: TEstadoCita, theme: TTheme): string {
  switch (estado) {
    case 'completada':
      return `background:${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};color:${theme.isDark ? theme.color.text.primary[100] : theme.color.brand.ink[700]};border-color:transparent;`;
    case 'confirmada':
      return `background:${theme.color.brand.gold.bg};color:${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};border-color:${theme.color.brand.gold.border};`;
    case 'en_curso':
      return `background:${theme.isDark ? theme.color.brand.clay[600] : theme.color.brand.clay.bg};color:${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.clay[600]};border-color:${theme.color.brand.clay.border};`;
    case 'pendiente':
      return `background:${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]};color:${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};border-color:${theme.color.brand.gold.pendingBorder};border-style:dashed;`;
    case 'cancelada':
      return `background:${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]};color:${inkMuted(theme)};border-color:${theme.isDark ? theme.border.color.neutral.light : theme.color.neutralWarm[300]};`;
    case 'no_presentado':
      return `background:${theme.color.brand.lotus.bg};color:${theme.isDark ? theme.color.tertiary[300] : theme.color.brand.lotus.text};border-color:${theme.color.brand.lotus.border};`;
    case 'sin_asignar':
      return `background:${theme.isDark ? theme.color.background.dark : theme.color.neutralWarm[50]};color:${theme.color.text.muted};border-color:${theme.border.color.neutral.light};border-style:dashed;`;
  }
}

export const StyledListStatusBadge = styled.span<{ $estado: TEstadoCita }>`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xs};
  padding: ${({ theme }) => theme.spacing.xxs} ${({ theme }) => theme.spacing.sm};
  border-radius: ${({ theme }) => theme.border.radius.full};
  border: ${({ theme }) => theme.border.width.xs} solid;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  white-space: nowrap;

  ${({ $estado, theme }) => estadoBadgeStyles($estado, theme)}
`;

/** Leading estado glyph inside the status pill (aria-hidden). */
export const StyledListStatusGlyph = styled.span`
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  line-height: 1;
`;

// ── Footer (pagination / load more) ───────────────────────────────────────────

export const StyledListFooter = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.lg};
  border-top: ${({ theme }) => hairline(theme)};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => inkMuted(theme)};

  @media (max-width: ${({ theme }) => theme.breakpoint.md}) {
    padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  }
`;

export const StyledListRange = styled.p`
  margin: 0;
`;

export const StyledListPager = styled.nav`
  display: inline-flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.sm};
  color: ${({ theme }) => inkStrong(theme)};
`;

export const StyledListPagerButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ theme }) =>
    theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100]};
  color: ${({ theme }) => inkStrong(theme)};
  cursor: pointer;

  &:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  ${focusRing}
`;

export const StyledListPagerLabel = styled.span`
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
`;

export const StyledListLoadMore = styled.button`
  min-height: 32px;
  padding: 0 ${({ theme }) => theme.spacing.xs};
  border: none;
  background: transparent;
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${({ theme }) =>
    theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
  cursor: pointer;

  ${focusRing}
`;

// ── Mobile cards ──────────────────────────────────────────────────────────────

export const StyledListMobileGroup = styled.section`
  & + & {
    border-top: ${({ theme }) => hairline(theme)};
  }
`;

export const StyledListMobileGroupHeader = styled.h3`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.sm};
  margin: 0;
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  background: ${({ theme }) => groupBg(theme)};
  font-family: ${({ theme }) => theme.typography.font.body};
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  font-weight: ${({ theme }) => theme.typography.weight.bold};
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${({ theme }) => inkMuted(theme)};
`;

export const StyledListMobileGroupCount = styled.span`
  font-weight: ${({ theme }) => theme.typography.weight.regular};
  letter-spacing: normal;
  text-transform: none;
`;

export const StyledListMobileItems = styled.ul`
  list-style: none;
  margin: 0;
  padding: 0;
`;

export const StyledListMobileItem = styled.li`
  & + & {
    border-top: ${({ theme }) => hairline(theme)};
  }
`;

export const StyledListMobileRow = styled.div<{ $selected?: boolean; $optimistic?: boolean }>`
  display: grid;
  grid-template-columns: auto auto minmax(0, 1fr) auto;
  align-items: start;
  gap: ${({ theme }) => theme.spacing.sm};
  padding: ${({ theme }) => theme.spacing.sm} ${({ theme }) => theme.spacing.md};
  font-family: ${({ theme }) => theme.typography.font.body};
  background: ${({ $selected, theme }) =>
    $selected
      ? theme.isDark
        ? theme.color.brand.gold.bg
        : theme.color.brand.gold[50]
      : 'transparent'};
  opacity: ${({ $optimistic }) => ($optimistic ? 0.6 : 1)};
  cursor: pointer;

  ${focusRing}
`;

export const StyledListMobileTime = styled.span`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 40px;
  font-variant-numeric: tabular-nums;
`;

export const StyledListMobileStart = styled.span`
  font-size: ${({ theme }) => theme.typography.size.sm};
  font-weight: ${({ theme }) => theme.typography.weight.semibold};
  color: ${({ theme }) => inkStrong(theme)};
`;

export const StyledListMobileEnd = styled.span`
  font-size: ${({ theme }) => theme.typography.size['2xs']};
  color: ${({ theme }) => inkMuted(theme)};
`;

export const StyledListMobileBar = styled.span<{ $variant: TAgendaEvtVariant }>`
  align-self: stretch;
  width: ${({ theme }) => theme.border.width.md};
  border-radius: ${({ theme }) => theme.border.radius.full};
  background: ${({ $variant, theme }) => evtAccent($variant, theme)};
`;

export const StyledListMobileMeta = styled.span`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxs};
  min-width: 0;
  font-size: ${({ theme }) => theme.typography.size.xs};
  color: ${({ theme }) => inkMuted(theme)};

  & > * {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

export const StyledListMobileClient = styled(StyledListItemClient)`
  font-size: ${({ theme }) => theme.typography.size.sm};
  color: ${({ theme }) => inkStrong(theme)};
`;
