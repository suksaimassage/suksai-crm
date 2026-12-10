/**
 * WorkScheduleCalendar.icons.tsx — decorative inline SVG glyphs (aria-hidden).
 * Every interactive element that uses one carries its own accessible name.
 */

const svgProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  'aria-hidden': true,
  focusable: false,
} as const;

export const ChevLeftIcon = (): React.ReactElement => (
  <svg {...svgProps}>
    <polyline points="15 18 9 12 15 6" />
  </svg>
);

export const ChevRightIcon = (): React.ReactElement => (
  <svg {...svgProps}>
    <polyline points="9 18 15 12 9 6" />
  </svg>
);

export const CloseIcon = (): React.ReactElement => (
  <svg {...svgProps}>
    <line x1="18" y1="6" x2="6" y2="18" />
    <line x1="6" y1="6" x2="18" y2="18" />
  </svg>
);

export const PlusIcon = (): React.ReactElement => (
  <svg {...svgProps}>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </svg>
);

/** ↻ — recurring (read-only) schedule marker. */
export const RecurIcon = (): React.ReactElement => (
  <svg {...svgProps}>
    <path d="M21 12a9 9 0 0 1-15.5 6.2" />
    <path d="M3 12a9 9 0 0 1 15.5-6.2" />
    <polyline points="18.5 2 18.5 6 14.5 6" />
    <polyline points="5.5 22 5.5 18 9.5 18" />
  </svg>
);

export const CalendarIcon = (): React.ReactElement => (
  <svg {...svgProps}>
    <rect x="3" y="5" width="18" height="16" rx="2" />
    <line x1="3" y1="10" x2="21" y2="10" />
    <line x1="8" y1="3" x2="8" y2="7" />
    <line x1="16" y1="3" x2="16" y2="7" />
  </svg>
);

export const ClockIcon = (): React.ReactElement => (
  <svg {...svgProps}>
    <circle cx="12" cy="12" r="9" />
    <polyline points="12 7 12 12 15 14" />
  </svg>
);

export const AlertIcon = (): React.ReactElement => (
  <svg {...svgProps}>
    <path d="M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    <line x1="12" y1="9" x2="12" y2="13" />
    <line x1="12" y1="17" x2="12.01" y2="17" />
  </svg>
);
