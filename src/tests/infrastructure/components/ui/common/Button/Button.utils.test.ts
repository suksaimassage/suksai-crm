/**
 * Button.utils — outlined variant colour resolution.
 *
 * Asserts which theme TOKEN each state resolves to (not CSS output): in dark
 * mode the neutral outlined button uses the text tokens so «Cancelar» stays
 * legible on the dark surface; every other colour/mode keeps the palette steps.
 */
import { describe, it, expect } from 'vitest';
import { getButtonVariantColors } from '@infra/components/ui/common/Button/Button.utils';
import { lightTheme } from '@infra/styles/themes/light.theme';
import { darkTheme } from '@infra/styles/themes/dark.theme';

describe('getButtonVariantColors — outlined', () => {
  it('dark + neutral → text uses text.primary and border uses text.secondary', () => {
    const config = getButtonVariantColors('neutral', 'outlined', darkTheme);
    expect(config.color).toBe(darkTheme.color.text.primary);
    expect(config.border).toBe(darkTheme.color.text.secondary);
  });

  it('dark + neutral tokens differ from the neutral palette steps they replace', () => {
    const config = getButtonVariantColors('neutral', 'outlined', darkTheme);
    expect(config.color).not.toBe(darkTheme.color.neutral[500]);
    expect(config.border).not.toBe(darkTheme.color.neutral[700]);
  });

  it('dark + a non-neutral colour keeps palette 500 (text) / 700 (border)', () => {
    const config = getButtonVariantColors('primary', 'outlined', darkTheme);
    expect(config.color).toBe(darkTheme.color.primary[500]);
    expect(config.border).toBe(darkTheme.color.primary[700]);
  });

  it('dark + error → text AND border use the mode-aware text.error token', () => {
    const config = getButtonVariantColors('error', 'outlined', darkTheme);
    expect(config.color).toBe(darkTheme.color.text.error);
    expect(config.border).toBe(darkTheme.color.text.error);
  });

  it('light + error keeps palette 600 for text and border (only dark changed)', () => {
    const config = getButtonVariantColors('error', 'outlined', lightTheme);
    expect(config.color).toBe(lightTheme.color.error[600]);
    expect(config.border).toBe(lightTheme.color.error[600]);
  });

  it('light + neutral keeps palette 600 for text and border (unchanged)', () => {
    const config = getButtonVariantColors('neutral', 'outlined', lightTheme);
    expect(config.color).toBe(lightTheme.color.neutral[600]);
    expect(config.border).toBe(lightTheme.color.neutral[600]);
  });

  it('light + a non-neutral colour keeps palette 600 for text and border', () => {
    const config = getButtonVariantColors('primary', 'outlined', lightTheme);
    expect(config.color).toBe(lightTheme.color.primary[600]);
    expect(config.border).toBe(lightTheme.color.primary[600]);
  });

  it('outlined background is always transparent', () => {
    expect(getButtonVariantColors('neutral', 'outlined', darkTheme).background).toBe('transparent');
    expect(getButtonVariantColors('neutral', 'outlined', lightTheme).background).toBe(
      'transparent',
    );
  });
});
