/**
 * rituales.icons.tsx — decorative inline SVG icons of the RitualesPage UI.
 * All are `aria-hidden`: the accessible name always comes from the control.
 * Size is set by the consumer's CSS (`svg { width; height }`), stroke uses
 * `currentColor`.
 */

import type { ReactElement } from 'react';

const svgProps = {
  viewBox: '0 0 24 24',
  fill: 'none',
  'aria-hidden': true,
  focusable: false,
} as const;

const stroke = {
  stroke: 'currentColor',
  strokeWidth: 1.7,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

export const IcoPlus = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M12 5v14M5 12h14" {...stroke} />
  </svg>
);

export const IcoSearch = (): ReactElement => (
  <svg {...svgProps}>
    <circle cx="11" cy="11" r="6.5" {...stroke} />
    <path d="m20 20-4.2-4.2" {...stroke} />
  </svg>
);

export const IcoSort = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M8 19V5M4.5 8.5 8 5l3.5 3.5M16 5v14M12.5 15.5 16 19l3.5-3.5" {...stroke} />
  </svg>
);

export const IcoChevronDown = (): ReactElement => (
  <svg {...svgProps}>
    <path d="m6 9 6 6 6-6" {...stroke} />
  </svg>
);

export const IcoList = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M5 7h14M5 12h14M5 17h14" {...stroke} />
  </svg>
);

export const IcoGrid = (): ReactElement => (
  <svg {...svgProps}>
    <rect x="4.5" y="4.5" width="6" height="6" rx="1.2" {...stroke} />
    <rect x="13.5" y="4.5" width="6" height="6" rx="1.2" {...stroke} />
    <rect x="4.5" y="13.5" width="6" height="6" rx="1.2" {...stroke} />
    <rect x="13.5" y="13.5" width="6" height="6" rx="1.2" {...stroke} />
  </svg>
);

export const IcoClose = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M6.5 6.5l11 11M17.5 6.5l-11 11" {...stroke} />
  </svg>
);

export const IcoClock = (): ReactElement => (
  <svg {...svgProps}>
    <circle cx="12" cy="12" r="8" {...stroke} />
    <path d="M12 7.5V12l3 2" {...stroke} />
  </svg>
);

export const IcoPin = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z" {...stroke} />
    <circle cx="12" cy="10" r="2.3" {...stroke} />
  </svg>
);

export const IcoPencil = (): ReactElement => (
  <svg {...svgProps}>
    <path
      d="M4.5 19.5 5.3 15.6 15.7 5.2a1.9 1.9 0 0 1 2.7 0l.4.4a1.9 1.9 0 0 1 0 2.7L8.4 18.7Z"
      {...stroke}
    />
    <path d="M13.8 7.1l3.1 3.1" {...stroke} />
  </svg>
);

export const IcoDots = (): ReactElement => (
  <svg {...svgProps}>
    <circle cx="6" cy="12" r="1.4" fill="currentColor" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    <circle cx="18" cy="12" r="1.4" fill="currentColor" />
  </svg>
);

export const IcoPower = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M12 4v7" {...stroke} />
    <path d="M7.2 7.3a7 7 0 1 0 9.6 0" {...stroke} />
  </svg>
);

export const IcoRestore = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M5 12a7 7 0 1 0 2.1-5" {...stroke} />
    <path d="M5 4.5V8h3.5" {...stroke} />
  </svg>
);

export const IcoTrash = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M5 7h14M10 7V5h4v2M7 7l.8 12h8.4L17 7" {...stroke} />
  </svg>
);

// ── KPI glyphs ───────────────────────────────────────────────────────────────

export const IcoLotus = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M5 9.5 12 16l7-6.5" {...stroke} />
    <path d="M8.5 7.5 12 11l3.5-3.5" {...stroke} />
  </svg>
);

export const IcoEuro = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M17 6.5a6.5 6.5 0 1 0 0 11M5 10.5h8M5 13.5h8" {...stroke} />
  </svg>
);

export const IcoCategories = (): ReactElement => (
  <svg {...svgProps}>
    <rect x="5" y="5" width="5.5" height="5.5" rx="1" {...stroke} />
    <rect x="13.5" y="5" width="5.5" height="5.5" rx="1" {...stroke} />
    <rect x="5" y="13.5" width="5.5" height="5.5" rx="1" {...stroke} />
    <rect x="13.5" y="13.5" width="5.5" height="5.5" rx="1" {...stroke} />
  </svg>
);

export const IcoCalendar = (): ReactElement => (
  <svg {...svgProps}>
    <rect x="4" y="5.5" width="16" height="14.5" rx="2" {...stroke} />
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" {...stroke} />
  </svg>
);
