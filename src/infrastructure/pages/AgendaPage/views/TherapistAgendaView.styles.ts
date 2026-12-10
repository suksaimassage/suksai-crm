/**
 * TherapistAgendaView.styles.ts
 *
 * Masajista agenda (redesign Fase 2 · bloque D): header card with the
 * Mi día / Mi semana segmented control, the page layout (main panel + side
 * rail), the shared side-panel primitives (stat grid, schedule rows, upcoming
 * list) and the «Tu jornada» timeline.
 *
 *   ≥ lg   main panel + 340px side rail
 *   md–lg  main panel full width; side panels below (2 columns, last spans)
 *   < md   everything stacked
 *
 * The brand palette has no dark override, so every brand colour that would lose
 * contrast on a dark surface is gated by `theme.isDark`.
 */

import styled, { css } from 'styled-components';
import type { DefaultTheme } from 'styled-components';

// ─── Shared colour helpers ──────────────────────────────────────────────────

/** Warm tinted surface (date badges, «Descanso» row, past cards). */
export const warmSurface = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[100];

/** Clay accent text («· en 30 min», «AHORA»), readable on both themes. */
export const clayText = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.brand.clay[500] : theme.color.brand.clay[600];

/** Jungle accent (active cita bar / node). */
export const jungleAccent = (theme: DefaultTheme): string =>
  theme.isDark ? theme.color.intent.success : theme.color.brand.jungle[700];

// ─── Header card ────────────────────────────────────────────────────────────

export const StyledHeaderCard = styled.section`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    padding: calc(${theme.spacing.md} + ${theme.spacing.xs});
    background: ${theme.color.background.card};
    border: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    border-radius: ${theme.border.radius.xl};
    box-shadow: ${theme.effect.shadow.outer.xs};

    @media (min-width: ${theme.breakpoint.md}) {
      flex-direction: row;
      align-items: center;
      justify-content: space-between;
      gap: ${theme.spacing.lg};
    }
  `}
`;

export const StyledHeaderText = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xs};
    min-width: 0;
  `}
`;

export const StyledHeaderEyebrow = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    letter-spacing: 0.14em;
    text-transform: uppercase;
    color: ${theme.isDark ? theme.color.primary[300] : theme.color.brand.jungle[700]};
  `}
`;

/** Page title of the masajista agenda («Buenas tardes, Malee.» / «Tu semana, Malee.») → the view's only h1. */
export const StyledHeaderTitle = styled.h1`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.15;
    color: ${theme.color.text.primary};

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size['3xl']};
    }
  `}
`;

export const StyledHeaderSummary = styled.p`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    line-height: ${theme.typography.type.body.lineHeight.xs};
    color: ${theme.color.text.secondary};
  `}
`;

// ─── Segmented control (Mi día / Mi semana) ─────────────────────────────────

export const StyledSegmented = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    align-items: center;
    flex-shrink: 0;
    height: 40px;
    padding: ${theme.spacing.xs};
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.neutralWarm[200]};

    @media (min-width: ${theme.breakpoint.md}) {
      width: 240px;
    }
  `}
`;

export const StyledSegment = styled.button`
  ${({ theme }) => css`
    height: 100%;
    min-width: 0;
    padding: 0 ${theme.spacing.md};
    border: none;
    border-radius: ${theme.border.radius.full};
    background: transparent;
    color: ${theme.color.text.secondary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.medium};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    cursor: pointer;
    transition: opacity ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

    &[aria-pressed='true'] {
      background: ${theme.color.background.card};
      color: ${theme.color.text.primary};
      font-weight: ${theme.typography.weight.semibold};
      box-shadow: ${theme.effect.shadow.outer.sm};
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 1px;
    }

    @media (prefers-reduced-motion: reduce) {
      transition: none;
    }
  `}
`;

// ─── Page layout ────────────────────────────────────────────────────────────

export const StyledAgendaStack = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
  `}
`;

export const StyledAgendaLayout = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${theme.spacing.md};
    align-items: start;

    @media (min-width: ${theme.breakpoint.lg}) {
      grid-template-columns: minmax(0, 1fr) 340px;
    }
  `}
`;

/**
 * Side rail: stacked on mobile; two columns on tablet (the last panel spans
 * the full row); a single column beside the main panel from lg.
 */
export const StyledSideRail = styled.aside`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${theme.spacing.md};
    min-width: 0;

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: repeat(2, minmax(0, 1fr));

      > :last-child {
        grid-column: 1 / -1;
      }
    }

    @media (min-width: ${theme.breakpoint.lg}) {
      grid-template-columns: minmax(0, 1fr);

      > :last-child {
        grid-column: auto;
      }
    }
  `}
`;

// ─── Panels ─────────────────────────────────────────────────────────────────

export const StyledPanel = styled.section`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.md};
    min-width: 0;
    padding: calc(${theme.spacing.md} + ${theme.spacing.xs});
    background: ${theme.color.background.card};
    border: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    border-radius: ${theme.border.radius.xl};
    box-shadow: ${theme.effect.shadow.outer.xs};
  `}
`;

export const StyledPanelHeader = styled.header`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: ${theme.spacing.sm};
    min-width: 0;
  `}
`;

/** Card titles («Tu jornada», «Tu turno», «Próximas»…) sit directly under the page h1. */
export const StyledPanelTitle = styled.h2`
  ${({ theme }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size['2xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.2;
    color: ${theme.color.text.primary};
  `}
`;

/** Warm summary pill of a panel header («3 citas · 2h 45m en sala»). */
export const StyledPanelPill = styled.span`
  ${({ theme }) => css`
    display: inline-flex;
    align-items: center;
    min-height: 24px;
    padding: ${theme.spacing.xxs} ${theme.spacing.md};
    border-radius: ${theme.border.radius.full};
    background: ${theme.isDark ? theme.color.background.elevated : theme.color.brand.gold.bg};
    color: ${theme.color.text.primary};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.semibold};
    white-space: nowrap;
  `}
`;

/** «VER AGENDA» — a button styled as the board's uppercase header link. */
export const StyledPanelLinkButton = styled.button`
  ${({ theme }) => css`
    flex-shrink: 0;
    padding: 0;
    border: none;
    background: none;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    font-weight: ${theme.typography.weight.bold};
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: ${theme.isDark ? theme.color.brand.gold[300] : theme.color.brand.gold[700]};
    border-radius: ${theme.border.radius.xs};
    cursor: pointer;

    &:hover {
      text-decoration: underline;
      text-underline-offset: 3px;
    }

    &:focus-visible {
      outline: 2px solid ${theme.color.intent.focusRing};
      outline-offset: 3px;
    }
  `}
`;

/** Generic loading / error / empty line inside a panel. */
export const StyledPanelState = styled.p<{ readonly $tone?: 'muted' | 'error' }>`
  ${({ theme, $tone = 'muted' }) => css`
    margin: 0;
    padding: ${theme.spacing.lg} 0;
    text-align: center;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    color: ${$tone === 'error' ? theme.color.text.error : theme.color.text.muted};
  `}
`;

// ─── Stat grid («Tu turno», «Tu balance») ───────────────────────────────────

export const StyledStatGrid = styled.dl`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${theme.spacing.lg} ${theme.spacing.md};
    margin: 0;
  `}
`;

export const StyledStat = styled.div`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    min-width: 0;
  `}
`;

/**
 * Stat value. Numbers stay one line at 3xl. `$text` (a free-text value such as
 * «Más realizado» → a service name) uses a smaller size and may take two lines
 * before clamping, so names like «Masaje en Pareja» are not cut on one line.
 */
export const StyledStatValue = styled.dd<{ readonly $text?: boolean }>`
  ${({ theme, $text = false }) => css`
    margin: 0;
    font-family: ${theme.typography.font.display};
    font-size: ${$text ? theme.typography.size['2xl'] : theme.typography.size['3xl']};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.1;
    color: ${theme.color.text.primary};
    overflow: hidden;

    ${$text
      ? css`
          display: -webkit-box;
          -webkit-box-orient: vertical;
          -webkit-line-clamp: 2;
          line-clamp: 2;
          overflow-wrap: anywhere;
        `
      : css`
          white-space: nowrap;
          text-overflow: ellipsis;
        `}
  `}
`;

export const StyledStatLabel = styled.dt`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
  `}
`;

// ─── Schedule rows («Tu horario») ───────────────────────────────────────────

export const StyledScheduleList = styled.dl`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    margin: 0;

    > div {
      display: flex;
      align-items: baseline;
      justify-content: space-between;
      gap: ${theme.spacing.md};
      padding: ${theme.spacing.xs} 0;
      border-top: ${theme.border.width.xs} solid ${theme.border.color.neutral.light};
    }

    > div:first-child {
      border-top: none;
    }

    dt {
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.sm};
      color: ${theme.color.text.secondary};
    }

    dd {
      margin: 0;
      min-width: 0;
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.sm};
      font-weight: ${theme.typography.weight.semibold};
      color: ${theme.color.text.primary};
      text-align: right;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }
  `}
`;

// ─── Upcoming list («Próximos días», «Por venir») ───────────────────────────

/**
 * `$rowOnTablet`: «Próximos días» lays its items in a row of three on tablet
 * (md–lg), where the panel spans the full width under the timeline.
 */
export const StyledUpcomingList = styled.ul<{ readonly $rowOnTablet?: boolean }>`
  ${({ theme, $rowOnTablet = false }) => css`
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${theme.spacing.md};
    margin: 0;
    padding: 0;
    list-style: none;

    ${$rowOnTablet &&
    css`
      @media (min-width: ${theme.breakpoint.md}) and (max-width: calc(${theme.breakpoint
          .lg} - 1px)) {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }
    `}
  `}
`;

export const StyledUpcomingItem = styled.li`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
    column-gap: ${theme.spacing.md};
    min-width: 0;
  `}
`;

export const StyledDayBadge = styled.span<{ readonly $today?: boolean }>`
  ${({ theme, $today = false }) => css`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    width: 44px;
    height: 44px;
    border-radius: ${theme.border.radius.md};
    background: ${warmSurface(theme)};
    color: ${theme.color.text.primary};
    line-height: 1;

    > span:first-child {
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size['2xs']};
      font-weight: ${theme.typography.weight.bold};
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: ${$today ? clayText(theme) : theme.color.text.muted};
    }

    > span:last-child {
      margin-top: ${theme.spacing.xxs};
      font-family: ${theme.typography.font.display};
      font-size: ${theme.typography.size.lg};
    }
  `}
`;

export const StyledUpcomingInfo = styled.div`
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

export const StyledUpcomingTitle = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.sm};
    font-weight: ${theme.typography.weight.semibold};
    color: ${theme.color.text.primary};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

export const StyledUpcomingMeta = styled.span`
  ${({ theme }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  `}
`;

// ─── Timeline («Tu jornada») ────────────────────────────────────────────────

/*
 * Rail geometry: [time 64px][spine 24px][card 1fr]. The vertical line is centred
 * on the spine column (64 + 24/2 = 76px) and every node is centred on it. The
 * px literals of the spine are an accepted geometry exception — colours and
 * typography stay tokenised. Mobile narrows the time gutter to 52px (→ 64px).
 */
const SPINE = { gutter: 64, gutterSm: 52, column: 24 } as const;

export const StyledTimeline = styled.ol`
  ${({ theme }) => css`
    --spine-x: ${SPINE.gutterSm + SPINE.column / 2}px;
    position: relative;
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.sm};
    margin: 0;
    padding: ${theme.spacing.sm} 0 0;
    list-style: none;

    &::before {
      content: '';
      position: absolute;
      top: ${theme.spacing.lg};
      bottom: ${theme.spacing.sm};
      left: var(--spine-x);
      width: 1px;
      background: ${theme.border.color.neutral.light};
    }

    @media (min-width: ${theme.breakpoint.md}) {
      --spine-x: ${SPINE.gutter + SPINE.column / 2}px;
    }
  `}
`;

const rowGrid = css`
  ${({ theme }) => css`
    position: relative;
    display: grid;
    grid-template-columns: ${SPINE.gutterSm}px ${SPINE.column}px minmax(0, 1fr);
    align-items: start;

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: ${SPINE.gutter}px ${SPINE.column}px minmax(0, 1fr);
    }
  `}
`;

export const StyledTimelineRow = styled.li`
  ${rowGrid}
`;

export const StyledTimelineWhen = styled.div`
  ${({ theme }) => css`
    grid-column: 1;
    display: flex;
    flex-direction: column;
    padding-top: ${theme.spacing.md};
  `}
`;

export const StyledTimelineTime = styled.span<{ readonly $muted: boolean }>`
  ${({ theme, $muted }) => css`
    font-family: ${theme.typography.font.display};
    font-size: ${theme.typography.size.xl};
    font-weight: ${theme.typography.weight.medium};
    line-height: 1.1;
    color: ${$muted ? theme.color.text.muted : theme.color.text.primary};

    @media (min-width: ${theme.breakpoint.md}) {
      font-size: ${theme.typography.size['2xl']};
    }
  `}
`;

export const StyledTimelineDuration = styled.span`
  ${({ theme }) => css`
    margin-top: ${theme.spacing.xxs};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
  `}
`;

export type TNodeTone = 'past' | 'active' | 'muted';

export const StyledTimelineNode = styled.span<{ readonly $tone: TNodeTone }>`
  ${({ theme, $tone }) => {
    const ring =
      $tone === 'active'
        ? jungleAccent(theme)
        : $tone === 'past'
          ? theme.isDark
            ? theme.color.text.muted
            : theme.color.brand.ink[500]
          : theme.border.color.neutral.medium;
    return css`
      grid-column: 2;
      justify-self: center;
      position: relative;
      z-index: 1;
      width: 12px;
      height: 12px;
      margin-top: calc(${theme.spacing.md} + ${theme.spacing.sm});
      border-radius: ${theme.border.radius.full};
      border: 2px solid ${ring};
      background: ${$tone === 'past' ? ring : theme.color.background.card};
    `;
  }}
`;

export type TCardTone = 'past' | 'next' | 'default' | 'inactive';

const cardSurface = (theme: DefaultTheme, tone: TCardTone): string => {
  switch (tone) {
    case 'past':
    case 'inactive':
      return warmSurface(theme);
    case 'next':
      return theme.isDark ? theme.color.brand.gold.bg : theme.color.brand.gold[50];
    case 'default':
      return theme.color.background.card;
  }
};

const cardAccent = (theme: DefaultTheme, tone: TCardTone): string =>
  tone === 'past' || tone === 'inactive'
    ? theme.isDark
      ? theme.color.text.muted
      : theme.color.brand.ink[500]
    : jungleAccent(theme);

/**
 * The card shell. Rendered as an `<article>` for actionable citas (the «Nota» /
 * «Completar» buttons are the interactive elements) and `as="button"` for
 * terminal ones, where the whole card re-opens the quick-edit modal.
 */
export const StyledTimelineCard = styled.article<{ readonly $tone: TCardTone }>`
  ${({ theme, $tone }) => css`
    grid-column: 3;
    position: relative;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${theme.spacing.sm};
    width: 100%;
    min-width: 0;
    margin: 0;
    padding: ${theme.spacing.md} ${theme.spacing.md} ${theme.spacing.md}
      calc(${theme.spacing.md} + ${theme.spacing.sm});
    text-align: left;
    font: inherit;
    color: inherit;
    background: ${cardSurface(theme, $tone)};
    border: ${theme.border.width.xs} solid
      ${$tone === 'next' ? theme.color.brand.gold.border : theme.border.color.neutral.light};
    border-radius: ${theme.border.radius.lg};
    opacity: ${$tone === 'past' || $tone === 'inactive' ? 0.78 : 1};

    /* Accent bar inside the card (the board's coloured left rule). */
    &::before {
      content: '';
      position: absolute;
      top: ${theme.spacing.md};
      bottom: ${theme.spacing.md};
      left: ${theme.spacing.sm};
      width: 3px;
      border-radius: ${theme.border.radius.full};
      background: ${cardAccent(theme, $tone)};
    }

    @media (min-width: ${theme.breakpoint.md}) {
      grid-template-columns: minmax(0, 1fr) auto;
      align-items: end;
      column-gap: ${theme.spacing.md};
    }

    &:is(button) {
      appearance: none;
      cursor: pointer;
      transition: transform ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

      @media (hover: hover) and (pointer: fine) {
        &:hover {
          transform: translateY(-1px);
        }
      }

      &:focus-visible {
        outline: 2px solid ${theme.color.intent.focusRing};
        outline-offset: 2px;
      }

      @media (prefers-reduced-motion: reduce) {
        transition: none;

        &:hover {
          transform: none;
        }
      }
    }
  `}
`;

export const StyledCardBody = styled.span`
  ${({ theme }) => css`
    display: flex;
    flex-direction: column;
    gap: ${theme.spacing.xxs};
    min-width: 0;

    @media (min-width: ${theme.breakpoint.md}) {
      grid-column: 1 / -1;
    }
  `}
`;

export const StyledCardHead = styled.span`
  ${({ theme }) => css`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: ${theme.spacing.sm};
    min-width: 0;
    margin-bottom: ${theme.spacing.xxs};
  `}
`;

export const StyledCardClient = styled.span`
  ${({ theme }) => css`
    min-width: 0;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.md};
    font-weight: ${theme.typography.weight.semibold};
    color: ${theme.color.text.primary};
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  `}
`;

export const StyledCardLine = styled.span<{ readonly $tone?: 'primary' | 'muted' | 'clay' }>`
  ${({ theme, $tone = 'muted' }) => css`
    font-family: ${theme.typography.font.body};
    font-size: ${$tone === 'primary' ? theme.typography.size.sm : theme.typography.size.xs};
    font-weight: ${$tone === 'clay'
      ? theme.typography.weight.semibold
      : theme.typography.weight.regular};
    line-height: ${theme.typography.type.body.lineHeight.xs};
    color: ${$tone === 'primary'
      ? theme.color.text.primary
      : $tone === 'clay'
        ? clayText(theme)
        : theme.color.text.muted};
  `}
`;

export const StyledCardNote = styled.span`
  ${({ theme }) => css`
    margin-top: ${theme.spacing.xs};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    line-height: ${theme.typography.type.body.lineHeight.xs};
    color: ${theme.color.text.secondary};
    overflow-wrap: anywhere;
  `}
`;

/**
 * Actions: two equal buttons under the content on mobile; bottom-right of the
 * card (beside the note line) from md.
 */
export const StyledCardActions = styled.div`
  ${({ theme }) => css`
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${theme.spacing.sm};
    margin-top: ${theme.spacing.xs};

    @media (min-width: ${theme.breakpoint.md}) {
      grid-column: 2;
      display: flex;
      margin-top: 0;
    }
  `}
`;

/** Pill buttons of the card: «Nota» (outline) · «Completar» (dark). */
export const StyledCardButton = styled.button<{ readonly $variant: 'outline' | 'dark' }>`
  ${({ theme, $variant }) => {
    const dark = $variant === 'dark';
    const { color, isDark } = theme;
    const bg = dark
      ? isDark
        ? color.brand.gold[400]
        : color.brand.ink[900]
      : color.background.card;
    const fg = dark ? (isDark ? color.brand.ink[900] : color.brand.shell.text) : color.text.primary;
    return css`
      display: inline-flex;
      align-items: center;
      justify-content: center;
      height: 36px;
      min-width: 0;
      padding: 0 ${theme.spacing.lg};
      border-radius: ${theme.border.radius.full};
      border: ${theme.border.width.xs} solid
        ${dark ? 'transparent' : theme.border.color.neutral.medium};
      background: ${bg};
      color: ${fg};
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.sm};
      font-weight: ${theme.typography.weight.semibold};
      white-space: nowrap;
      cursor: pointer;
      transition: opacity ${theme.transition.duration.fast} ${theme.transition.timing.easeOut};

      @media (hover: hover) and (pointer: fine) {
        &:hover {
          opacity: 0.86;
        }
      }

      &:focus-visible {
        outline: 2px solid ${theme.color.intent.focusRing};
        outline-offset: 2px;
      }

      @media (min-width: ${theme.breakpoint.md}) {
        min-width: 88px;
      }

      @media (prefers-reduced-motion: reduce) {
        transition: none;
      }
    `;
  }}
`;

export type TEstadoPillTone = 'success' | 'warning' | 'neutral' | 'info' | 'error' | 'gold';

const pillColors = (
  theme: DefaultTheme,
  tone: TEstadoPillTone,
): { readonly bg: string; readonly fg: string } => {
  const { color, isDark } = theme;
  // Dark: tinted zones mix to olive/brown on petrol — use the neutral lift and
  // keep the state colour in the text.
  const zone = (lightZone: string): string => (isDark ? color.brand.gold.bg : lightZone);
  switch (tone) {
    case 'success':
      return { bg: zone(color.intent.successZone), fg: color.text.success };
    case 'warning':
      return { bg: zone(color.intent.warningZone), fg: color.text.warning };
    case 'info':
      return { bg: zone(color.intent.infoZone), fg: color.text.info };
    case 'error':
      return { bg: zone(color.intent.errorZone), fg: color.text.error };
    case 'gold':
      return {
        bg: color.brand.gold.bg,
        fg: isDark ? color.brand.gold[300] : color.brand.gold[700],
      };
    case 'neutral':
      return {
        bg: isDark ? color.background.light : color.background.neutral,
        fg: color.text.secondary,
      };
  }
};

export const StyledEstadoPill = styled.span<{ readonly $tone: TEstadoPillTone }>`
  ${({ theme, $tone }) => {
    const { bg, fg } = pillColors(theme, $tone);
    return css`
      display: inline-flex;
      align-items: center;
      flex-shrink: 0;
      min-height: 22px;
      padding: ${theme.spacing.xxs} ${theme.spacing.sm};
      border-radius: ${theme.border.radius.full};
      background: ${bg};
      color: ${fg};
      font-family: ${theme.typography.font.body};
      font-size: ${theme.typography.size.xs};
      font-weight: ${theme.typography.weight.semibold};
      white-space: nowrap;
    `;
  }}
`;

/** «AHORA · 11:00» marker: clay pill over the gutter + clay rule to the right. */
export const StyledNowMarker = styled.li`
  ${({ theme }) => css`
    position: relative;
    display: flex;
    align-items: center;
    min-height: 20px;

    &::after {
      content: '';
      flex: 1;
      height: 2px;
      background: ${clayText(theme)};
    }
  `}
`;

export const StyledNowLabel = styled.span`
  ${({ theme }) => css`
    flex-shrink: 0;
    padding: ${theme.spacing.xxs} ${theme.spacing.sm};
    border-radius: ${theme.border.radius.full};
    background: ${clayText(theme)};
    color: ${theme.isDark ? theme.color.background.dark : theme.color.text.inverse};
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size['2xs']};
    font-weight: ${theme.typography.weight.bold};
    letter-spacing: 0.06em;
    text-transform: uppercase;
    white-space: nowrap;
  `}
`;

/** «Descanso · 14:00 – 15:00» — sits in the card column, no node. */
export const StyledBreakRow = styled.li`
  ${rowGrid}
`;

export const StyledBreakCard = styled.span`
  ${({ theme }) => css`
    grid-column: 3;
    display: block;
    padding: ${theme.spacing.sm} ${theme.spacing.md};
    border-radius: ${theme.border.radius.lg};
    background: ${warmSurface(theme)};
    text-align: center;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.secondary};
  `}
`;

/** «19:00 · Fin de turno» closing row. */
export const StyledEndRow = styled.li`
  ${rowGrid}
  align-items: center;
`;

export const StyledEndDot = styled.span`
  ${({ theme }) => css`
    grid-column: 2;
    justify-self: center;
    position: relative;
    z-index: 1;
    width: 8px;
    height: 8px;
    border-radius: ${theme.border.radius.full};
    background: ${theme.border.color.neutral.medium};
  `}
`;

export const StyledEndText = styled.span`
  ${({ theme }) => css`
    grid-column: 3;
    font-family: ${theme.typography.font.body};
    font-size: ${theme.typography.size.xs};
    color: ${theme.color.text.muted};
  `}
`;
