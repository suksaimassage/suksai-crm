/**
 * Select.createOption.test.tsx — the optional «crear» action shown when a
 * searchable Select finds no options (ISelectCreateOption).
 *
 * Mock strategy: NONE. No i18n provider, so common keys render raw
 * (`select.searchAriaLabel`, `select.noResults`). The panel is portaled to
 * document.body, so queries go through `screen`.
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ThemeProvider as StyledThemeProvider } from 'styled-components';
import type { ReactNode } from 'react';

import { lightTheme } from '@infra/styles/themes/light.theme';
import { Select } from '@infra/components/ui/common/Select';

const Wrapper = ({ children }: { children: ReactNode }) => (
  <StyledThemeProvider theme={lightTheme}>{children}</StyledThemeProvider>
);

const OPTIONS = [
  { value: '1', label: 'Juan Pérez' },
  { value: '2', label: 'Lucía Ramos' },
];

function renderSelect(onCreate = vi.fn(), searchable = true): ReturnType<typeof vi.fn> {
  render(
    <Select
      options={OPTIONS}
      searchable={searchable}
      placeholder="Cliente"
      createOption={{ label: (q) => (q === '' ? 'Crear' : `Crear «${q}»`), onCreate }}
    />,
    { wrapper: Wrapper },
  );
  fireEvent.click(screen.getByRole('button', { name: /Cliente/ }));
  return onCreate;
}

function search(text: string): HTMLElement {
  const input = screen.getByLabelText('select.searchAriaLabel');
  fireEvent.change(input, { target: { value: text } });
  return input;
}

describe('Select — createOption', () => {
  it('is hidden while the search still matches options', () => {
    renderSelect();
    search('Juan');
    expect(screen.getByRole('option', { name: /Juan Pérez/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Crear/ })).not.toBeInTheDocument();
  });

  it('appears under «Sin resultados» with the trimmed query when nothing matches', () => {
    renderSelect();
    search('  Ana López  ');
    expect(screen.getByText('select.noResults')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Crear «Ana López»' })).toBeInTheDocument();
  });

  it('click closes the panel and calls onCreate with the trimmed query', () => {
    const onCreate = renderSelect();
    search(' Ana ');
    fireEvent.click(screen.getByRole('button', { name: 'Crear «Ana»' }));
    expect(onCreate).toHaveBeenCalledWith('Ana');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('Enter in the search runs the action when there are no results', () => {
    const onCreate = renderSelect();
    const input = search('Ana');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCreate).toHaveBeenCalledWith('Ana');
  });

  it('Enter does nothing special while options still match', () => {
    const onCreate = renderSelect();
    const input = search('Juan');
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onCreate).not.toHaveBeenCalled();
  });

  it('without createOption the empty state has no action', () => {
    render(<Select options={OPTIONS} searchable placeholder="Cliente" />, { wrapper: Wrapper });
    fireEvent.click(screen.getByRole('button', { name: /Cliente/ }));
    search('Ana');
    expect(screen.getByText('select.noResults')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Crear/ })).not.toBeInTheDocument();
  });
});
