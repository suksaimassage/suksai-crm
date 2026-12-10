/**
 * agendaGrid.icons.tsx — line icons for the admin agenda grid + detail popover.
 * Decorative only: every icon is `aria-hidden` and inherits `currentColor`; the
 * meaning always lives in adjacent text or the control's accessible name.
 */
import React from 'react';

interface IAgendaIconProps {
  readonly size?: number;
}

const base = (size: number): React.SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
});

export const IcoAgendaClock = ({ size = 16 }: IAgendaIconProps): React.ReactElement => (
  <svg {...base(size)}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 7.5V12l3 2" />
  </svg>
);

/** Lotus/leaf mark — the service ("ritual") row. */
export const IcoAgendaService = ({ size = 16 }: IAgendaIconProps): React.ReactElement => (
  <svg {...base(size)}>
    <path d="M12 19c-4-1.5-6.5-4.5-7-9 3 .3 5.5 1.8 7 4.5 1.5-2.7 4-4.2 7-4.5-.5 4.5-3 7.5-7 9Z" />
    <path d="M12 14.5c-1-2.5-1-5 0-8.5 1 3.5 1 6 0 8.5Z" />
  </svg>
);

export const IcoAgendaUser = ({ size = 16 }: IAgendaIconProps): React.ReactElement => (
  <svg {...base(size)}>
    <circle cx="12" cy="8.5" r="3.5" />
    <path d="M5 19.5c1.2-3.3 3.8-5 7-5s5.8 1.7 7 5" />
  </svg>
);

export const IcoAgendaPin = ({ size = 16 }: IAgendaIconProps): React.ReactElement => (
  <svg {...base(size)}>
    <path d="M12 20.5s-6-5.6-6-10.5a6 6 0 1 1 12 0c0 4.9-6 10.5-6 10.5Z" />
    <circle cx="12" cy="10" r="2.2" />
  </svg>
);

export const IcoAgendaClose = ({ size = 16 }: IAgendaIconProps): React.ReactElement => (
  <svg {...base(size)}>
    <path d="M7 7l10 10M17 7 7 17" />
  </svg>
);

export const IcoAgendaChevronRight = ({ size = 16 }: IAgendaIconProps): React.ReactElement => (
  <svg {...base(size)}>
    <path d="m10 7 5 5-5 5" />
  </svg>
);
