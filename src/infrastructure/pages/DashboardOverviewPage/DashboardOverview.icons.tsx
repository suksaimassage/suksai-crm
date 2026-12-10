/**
 * DashboardOverview.icons.tsx
 *
 * Decorative stroke icons of the Dashboard overview (Phosphor-light style,
 * 1.5px stroke, currentColor). Always aria-hidden: the surrounding control or
 * label carries the accessible name.
 */

import type { ReactElement, ReactNode } from 'react';

interface IIconProps {
  readonly size?: number;
}

const Svg = ({
  size = 18,
  children,
}: {
  readonly size?: number;
  readonly children: ReactNode;
}): ReactElement => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 18 18"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
  >
    {children}
  </svg>
);

export const IcoCalendar = ({ size }: IIconProps): ReactElement => (
  <Svg size={size}>
    <path d="M3 3.5h12a1 1 0 0 1 1 1V15a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4.5a1 1 0 0 1 1-1zM2 7.5h14M6 2v3M12 2v3" />
  </Svg>
);

export const IcoCoin = ({ size }: IIconProps): ReactElement => (
  <Svg size={size}>
    <circle cx="9" cy="9" r="7" />
    <path d="M10.8 6.3a2.4 2.4 0 0 0-1.8-.8c-1.2 0-2 .7-2 1.6 0 2.2 4 1.2 4 3.4 0 .9-.9 1.7-2 1.7a2.5 2.5 0 0 1-2-.9M9 4.5v1M9 12.2v1.3" />
  </Svg>
);

export const IcoBars = ({ size }: IIconProps): ReactElement => (
  <Svg size={size}>
    <path d="M3 15.5h12M5 13V9.5M8 13V6M11 13V8M14 13V4.5" />
  </Svg>
);

export const IcoCheckCircle = ({ size }: IIconProps): ReactElement => (
  <Svg size={size}>
    <circle cx="9" cy="9" r="7" />
    <path d="M6 9.2l2 2 4-4.2" />
  </Svg>
);

export const IcoMapPin = ({ size }: IIconProps): ReactElement => (
  <Svg size={size}>
    <path d="M9 16s5-4.6 5-8.6A5 5 0 0 0 4 7.4C4 11.4 9 16 9 16z" />
    <circle cx="9" cy="7.4" r="1.8" />
  </Svg>
);

export const IcoCaret = ({ size }: IIconProps): ReactElement => (
  <Svg size={size}>
    <path d="M5 7.5l4 4 4-4" />
  </Svg>
);

export const IcoPlus = ({ size }: IIconProps): ReactElement => (
  <Svg size={size}>
    <path d="M9 3.5v11M3.5 9h11" />
  </Svg>
);

/** ⇄ — reassign. */
export const IcoSwap = ({ size }: IIconProps): ReactElement => (
  <Svg size={size}>
    <path d="M3.5 6.5h11M11.5 3.5l3 3-3 3M14.5 11.5h-11M6.5 8.5l-3 3 3 3" />
  </Svg>
);
