/**
 * clientes.icons.tsx — decorative inline SVG icons of the ClientesPage.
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

export const IcoDownload = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19.5h14" {...stroke} />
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

export const IcoChevronRight = (): ReactElement => (
  <svg {...svgProps}>
    <path d="m9 6 6 6-6 6" {...stroke} />
  </svg>
);

export const IcoChevronLeft = (): ReactElement => (
  <svg {...svgProps}>
    <path d="m15 6-6 6 6 6" {...stroke} />
  </svg>
);

export const IcoArrowDown = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M12 5v14M6.5 13.5 12 19l5.5-5.5" {...stroke} />
  </svg>
);

export const IcoArrowUp = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M12 19V5M6.5 10.5 12 5l5.5 5.5" {...stroke} />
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

export const IcoCalendar = (): ReactElement => (
  <svg {...svgProps}>
    <rect x="4" y="5.5" width="16" height="14.5" rx="2" {...stroke} />
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" {...stroke} />
  </svg>
);

export const IcoMail = (): ReactElement => (
  <svg {...svgProps}>
    <rect x="3.5" y="5.5" width="17" height="13" rx="2" {...stroke} />
    <path d="m4 7 8 6 8-6" {...stroke} />
  </svg>
);

// ── KPI glyphs ───────────────────────────────────────────────────────────────

export const IcoUser = (): ReactElement => (
  <svg {...svgProps}>
    <circle cx="12" cy="8.5" r="3.5" {...stroke} />
    <path d="M5 19.5c.8-3.4 3.6-5.5 7-5.5s6.2 2.1 7 5.5" {...stroke} />
  </svg>
);

export const IcoSparkle = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M12 4.5 13.6 10.4 19.5 12 13.6 13.6 12 19.5 10.4 13.6 4.5 12 10.4 10.4Z" {...stroke} />
  </svg>
);

export const IcoCycle = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M19 12a7 7 0 0 1-12.2 4.7M5 12a7 7 0 0 1 12.2-4.7" {...stroke} />
    <path d="M17.5 3.8v3.6h-3.6M6.5 20.2v-3.6h3.6" {...stroke} />
  </svg>
);

export const IcoEuro = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M17 6.5a6.5 6.5 0 1 0 0 11M5 10.5h8M5 13.5h8" {...stroke} />
  </svg>
);
