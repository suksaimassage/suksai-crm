/**
 * Theme palette coherence: the light theme stays in the warm family (hue 67),
 * the dark theme is built on the petrol brand colour #002C36 (hue 217), and the
 * shell header follows the active theme.
 */
import { describe, expect, it } from 'vitest';
import { darkTheme } from '@infra/styles/themes/dark.theme';
import { lightTheme } from '@infra/styles/themes/light.theme';
import { accent, secondary } from '@infra/styles/themes/tokens/colors';

const PETROL = 'oklch(0.27 0.048 217)'; // #002C36

const hueOf = (value: string): number | null => {
  const match = /oklch\(\s*[\d.]+\s+[\d.]+\s+([\d.]+)/.exec(value);
  return match?.[1] === undefined ? null : Number(match[1]);
};

const lightnessOf = (value: string): number => Number(/oklch\(\s*([\d.]+)/.exec(value)?.[1]);

const values = (obj: object): string[] =>
  Object.values(obj).filter((v): v is string => typeof v === 'string');

describe('theme palette', () => {
  it('secondary is the petrol scale with #002C36 as its base', () => {
    expect(secondary[800]).toBe(PETROL);
    for (const value of values(secondary)) expect(hueOf(value)).toBe(217);
  });

  it('the former gold secondary is now the accent scale', () => {
    expect(accent[500]).toBe('oklch(0.76 0.14 79)');
    expect(lightTheme.color.accent[500]).toBe(accent[500]);
    expect(lightTheme.color.accent.primary).toBe(lightTheme.color.primary[400]);
  });

  it('the dark page background is #002C36', () => {
    expect(darkTheme.color.background.light).toBe(PETROL);
  });

  it('dark surfaces, borders and neutral text are petrol (hue 217)', () => {
    const { background, text } = darkTheme.color;
    for (const value of [background.light, background.card, background.elevated, background.dark]) {
      expect(hueOf(value)).toBe(217);
    }
    for (const value of [text.primary, text.secondary, text.muted, text.inverse]) {
      expect(hueOf(value)).toBe(217);
    }
    for (const value of values(darkTheme.border.color.neutral)) expect(hueOf(value)).toBe(217);
  });

  it('light surfaces and text stay warm (no petrol, no teal)', () => {
    const { background, text } = lightTheme.color;
    for (const value of [...values(background), ...values(text)]) {
      expect([204, 217]).not.toContain(hueOf(value));
    }
  });

  it('the shell header bar changes with the theme', () => {
    expect(darkTheme.color.brand.shell.barFrom).not.toBe(lightTheme.color.brand.shell.barFrom);
    expect(darkTheme.color.brand.shell.barTo).not.toBe(lightTheme.color.brand.shell.barTo);
  });

  it('the dark shell bar is deeper than the dark page background', () => {
    expect(lightnessOf(darkTheme.color.brand.shell.barTo)).toBeLessThan(
      lightnessOf(darkTheme.color.background.light),
    );
  });

  it('keeps the solid brand gold shared between themes', () => {
    for (const stop of [50, 100, 300, 400, 700] as const) {
      expect(darkTheme.color.brand.gold[stop]).toBe(lightTheme.color.brand.gold[stop]);
    }
    expect(darkTheme.color.brand.gold.border).toBe(lightTheme.color.brand.gold.border);
  });

  it('dark gold washes carry no gold hue (gold over petrol reads olive)', () => {
    const { gold } = darkTheme.color.brand;
    for (const wash of [gold.bg, gold.bgHero, gold.bgNow, gold.glow]) {
      expect(hueOf(wash)).toBe(217);
    }
  });

  it('dark ink is petrol and deeper than the page; light ink stays warm', () => {
    expect(hueOf(darkTheme.color.brand.ink[900])).toBe(217);
    expect(lightnessOf(darkTheme.color.brand.ink[900])).toBeLessThan(
      lightnessOf(darkTheme.color.background.light),
    );
    expect(hueOf(lightTheme.color.brand.ink[900])).toBe(67);
  });
});
