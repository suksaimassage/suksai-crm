/**
 * RitualesIcons — category glyphs of the RitualesPage (card header / list row).
 * They take a `size` prop; all are decorative (`aria-hidden`), the category
 * name is always rendered next to them. The mapping helper (getServiceIcon)
 * lives in rituales.utils.tsx (react-refresh: no non-component exports here).
 */

export interface IIconSizeProps {
  readonly size: number;
}

export const IcoCatSparkle = ({ size }: IIconSizeProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 4.5 13.6 10.4 19.5 12 13.6 13.6 12 19.5 10.4 13.6 4.5 12 10.4 10.4Z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
  </svg>
);

export const IcoCatMassage = ({ size }: IIconSizeProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4 8.5c2.5-3.5 5.5-3.5 8 0s5.5 3.5 8 0"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
    <path
      d="M4 15.5c2.5-3.5 5.5-3.5 8 0s5.5 3.5 8 0"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

export const IcoCatDrop = ({ size }: IIconSizeProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 3c0 0 7 9 7 13a7 7 0 0 1-14 0c0-4 7-13 7-13z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <path
      d="M9 18a3.5 3.5 0 0 0 3.5 2"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
  </svg>
);

export const IcoCatStone = ({ size }: IIconSizeProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <ellipse cx="12" cy="17.5" rx="7" ry="3.5" stroke="currentColor" strokeWidth="1.5" />
    <path
      d="M8.5 11.5c1-1.5 2-1.5 3 0"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    <path
      d="M12.5 9c1-1.5 2-1.5 3 0"
      stroke="currentColor"
      strokeWidth="1.3"
      strokeLinecap="round"
    />
    <path d="M10 6c1-1.5 2-1.5 3 0" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
  </svg>
);

export const IcoCatMoon = ({ size }: IIconSizeProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M21 12.8a9 9 0 1 1-9.8-9.8 7 7 0 0 0 9.8 9.8z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
  </svg>
);

export const IcoCatCouples = ({ size }: IIconSizeProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="9.5" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.5" />
    <circle cx="14.5" cy="12" r="5.5" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

export const IcoCatSports = ({ size }: IIconSizeProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4 8l4-4 4 8 4-4 4 4"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M4 16l4-4 4 8 4-4 4 4"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IcoCatPrenatal = ({ size }: IIconSizeProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M21 12.8a9 9 0 1 1-9.8-9.8 7 7 0 0 0 9.8 9.8z"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    />
    <circle cx="18.5" cy="5.5" r="1.5" fill="currentColor" />
    <circle cx="21" cy="9" r="1" fill="currentColor" />
  </svg>
);

export const IcoCatDefault = ({ size }: IIconSizeProps) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2v20M2 12h20" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    <path
      d="M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4"
      stroke="currentColor"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
  </svg>
);
