/**
 * centros.icons.tsx — decorative inline SVG icons of the CentrosPage.
 * All are `aria-hidden`: the accessible name always comes from the control or
 * the adjacent text. Default size 1em; the consumer's CSS (`svg { width;
 * height }`) sets the final size. Stroke uses `currentColor`.
 */

import type { ReactElement } from 'react';

const svgProps = {
  // 1em default (e.g. inside DropdownMenu items); consumer CSS overrides it.
  width: '1em',
  height: '1em',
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

export const IcoEye = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" {...stroke} />
    <circle cx="12" cy="12" r="2.8" {...stroke} />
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
    <path d="M12 21s6.5-5.6 6.5-11a6.5 6.5 0 1 0-13 0c0 5.4 6.5 11 6.5 11Z" {...stroke} />
    <circle cx="12" cy="10" r="2.3" {...stroke} />
  </svg>
);

export const IcoClock = (): ReactElement => (
  <svg {...svgProps}>
    <circle cx="12" cy="12" r="8.5" {...stroke} />
    <path d="M12 7.5V12l3 2" {...stroke} />
  </svg>
);

export const IcoPhone = (): ReactElement => (
  <svg {...svgProps}>
    <path
      d="M6.5 4h3l1.5 4-2 1.2a10 10 0 0 0 5.8 5.8l1.2-2 4 1.5v3a2 2 0 0 1-2.2 2A16 16 0 0 1 4.5 6.2 2 2 0 0 1 6.5 4Z"
      {...stroke}
    />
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
      d="M4.5 19.5 5.5 15 15.8 4.7a1.8 1.8 0 0 1 2.5 0l1 1a1.8 1.8 0 0 1 0 2.5L9 18.5Z"
      {...stroke}
    />
    <path d="m14 6.5 3.5 3.5" {...stroke} />
  </svg>
);

/** Sala / door glyph. */
export const IcoDoor = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M6 20.5V4.5a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v16M4 20.5h16" {...stroke} />
    <path d="M14.5 12.5v.5" {...stroke} />
  </svg>
);

export const IcoPerson = (): ReactElement => (
  <svg {...svgProps}>
    <circle cx="12" cy="8.5" r="3.5" {...stroke} />
    <path d="M5 19.5c.8-3.4 3.6-5.5 7-5.5s6.2 2.1 7 5.5" {...stroke} />
  </svg>
);

export const IcoWarning = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M12 4 21 19.5H3Z" {...stroke} />
    <path d="M12 10v4.5M12 17.2v.1" {...stroke} />
  </svg>
);

export const IcoEuro = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M17 6.5a6.5 6.5 0 1 0 0 11M5 10.5h8M5 13.5h8" {...stroke} />
  </svg>
);

export const IcoDotsVertical = (): ReactElement => (
  <svg {...svgProps}>
    <circle cx="12" cy="5.5" r="1.3" fill="currentColor" />
    <circle cx="12" cy="12" r="1.3" fill="currentColor" />
    <circle cx="12" cy="18.5" r="1.3" fill="currentColor" />
  </svg>
);

export const IcoPower = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M12 3.5v8M7.2 6.5a7 7 0 1 0 9.6 0" {...stroke} />
  </svg>
);

export const IcoTrash = (): ReactElement => (
  <svg {...svgProps}>
    <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13" {...stroke} />
  </svg>
);
