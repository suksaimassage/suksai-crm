/**
 * terapeuta.icons.tsx — decorative inline SVG icons of the Terapeutas UI
 * (TerapeutaCard, KPI strip, page header / toolbar / directory).
 * All are `aria-hidden`: the accessible name always comes from the control.
 * Size is set by the consumer's CSS (`svg { width; height }`); stroke uses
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

export const IcoPin = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z" {...stroke} />
    <circle cx="12" cy="10" r="2.3" {...stroke} />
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

export const IcoClock = (): ReactElement => (
  <svg {...svgProps}>
    <circle cx="12" cy="12" r="8" {...stroke} />
    <path d="M12 7.5V12l3 2" {...stroke} />
  </svg>
);

export const IcoCalendar = (): ReactElement => (
  <svg {...svgProps}>
    <rect x="4" y="5.5" width="16" height="14.5" rx="2" {...stroke} />
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" {...stroke} />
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

export const IcoDotsVertical = (): ReactElement => (
  <svg {...svgProps}>
    <circle cx="12" cy="6" r="1.4" fill="currentColor" />
    <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    <circle cx="12" cy="18" r="1.4" fill="currentColor" />
  </svg>
);

/** A single person — «Equipo activo» KPI and the Directorio page tab. */
export const IcoUser = (): ReactElement => (
  <svg {...svgProps}>
    <circle cx="12" cy="8.5" r="3.5" {...stroke} />
    <path d="M5.5 19.5a6.5 6.5 0 0 1 13 0" {...stroke} />
  </svg>
);

/** An open door — «En sala · ahora» KPI. */
export const IcoDoor = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M6 20V5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v15M4 20h16" {...stroke} />
    <circle cx="14.5" cy="12.5" r="0.9" fill="currentColor" />
  </svg>
);

/** Lotus leaves — masajista role. */
export const IcoLotus = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M5 9.5 12 16l7-6.5" {...stroke} />
    <path d="M8.5 7.5 12 11l3.5-3.5" {...stroke} />
  </svg>
);

/** Reception desk — recepcionista role. */
export const IcoDesk = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M7 20V5h10v15M4.5 20h15M10 9h4" {...stroke} />
  </svg>
);
