/**
 * ClientesPagination — range text, page-size selector (tablet and up) and the
 * pager. Long page lists collapse with ellipses: 1 … p-1 p p+1 … N.
 */

import { useId } from 'react';
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import { VisuallyHidden } from '@infra/components/ui/shared/VisuallyHidden';
import { PAGE_SIZE_OPTIONS } from '../useClientesListState';
import type { TPageSize } from '../useClientesListState';
import { IcoChevronDown, IcoChevronLeft, IcoChevronRight } from './clientes.icons';
import { StyledRoundIconButton } from './clientes.shared.styles';
import {
  StyledEllipsis,
  StyledFooter,
  StyledFooterControls,
  StyledPageButton,
  StyledPager,
  StyledRange,
} from './ClientesPagination.styles';
import { StyledNativeSelect, StyledSelectIcon, StyledSelectPill } from './ClientesToolbar.styles';

type TPageItem = number | 'gap-start' | 'gap-end';

/** Visible page numbers with gaps — all pages when there are 7 or fewer. */
function buildPageItems(page: number, totalPages: number): readonly TPageItem[] {
  if (totalPages <= 7) return Array.from({ length: totalPages }, (_, i) => i + 1);
  const start = Math.max(2, page - 1);
  const end = Math.min(totalPages - 1, page + 1);
  const items: TPageItem[] = [1];
  if (start > 2) items.push('gap-start');
  for (let p = start; p <= end; p += 1) items.push(p);
  if (end < totalPages - 1) items.push('gap-end');
  items.push(totalPages);
  return items;
}

const isPageSize = (value: number): value is TPageSize =>
  (PAGE_SIZE_OPTIONS as readonly number[]).includes(value);

interface IClientesPaginationProps {
  readonly page: number;
  readonly totalPages: number;
  readonly total: number;
  readonly pageSize: TPageSize;
  readonly compact: boolean;
  readonly onPageChange: (page: number) => void;
  readonly onPageSizeChange: (size: TPageSize) => void;
}

export const ClientesPagination = ({
  page,
  totalPages,
  total,
  pageSize,
  compact,
  onPageChange,
  onPageSizeChange,
}: IClientesPaginationProps): ReactElement => {
  const { t } = useTranslation('clientes');
  const sizeId = useId();

  const from = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  const range = compact
    ? t('pagination.rango', { from, to, total })
    : t('pagination.mostrando', { from, to, total, count: total });

  return (
    <StyledFooter>
      <StyledRange aria-live="polite" aria-atomic="true">
        {range}
      </StyledRange>

      <StyledFooterControls>
        {!compact && (
          <StyledSelectPill>
            <VisuallyHidden>
              <label htmlFor={sizeId}>{t('pagination.porPaginaLabel')}</label>
            </VisuallyHidden>
            <StyledNativeSelect
              id={sizeId}
              value={pageSize}
              onChange={(e) => {
                const value = Number(e.target.value);
                if (isPageSize(value)) onPageSizeChange(value);
              }}
            >
              {PAGE_SIZE_OPTIONS.map((size) => (
                <option key={size} value={size}>
                  {t('pagination.porPagina', { count: size })}
                </option>
              ))}
            </StyledNativeSelect>
            <StyledSelectIcon $slot="chevron" aria-hidden="true">
              <IcoChevronDown />
            </StyledSelectIcon>
          </StyledSelectPill>
        )}

        <nav aria-label={t('pagination.label')}>
          <StyledPager>
            <li>
              <StyledRoundIconButton
                type="button"
                $size="md"
                aria-label={t('pagination.anterior')}
                disabled={page <= 1}
                onClick={() => {
                  onPageChange(page - 1);
                }}
              >
                <IcoChevronLeft />
              </StyledRoundIconButton>
            </li>
            {buildPageItems(page, totalPages).map((item) =>
              typeof item === 'number' ? (
                <li key={item}>
                  <StyledPageButton
                    type="button"
                    aria-label={t('pagination.pagina', { page: item })}
                    aria-current={item === page ? 'page' : undefined}
                    onClick={() => {
                      onPageChange(item);
                    }}
                  >
                    {item}
                  </StyledPageButton>
                </li>
              ) : (
                <li key={item} aria-hidden="true">
                  <StyledEllipsis>…</StyledEllipsis>
                </li>
              ),
            )}
            <li>
              <StyledRoundIconButton
                type="button"
                $size="md"
                aria-label={t('pagination.siguiente')}
                disabled={page >= totalPages}
                onClick={() => {
                  onPageChange(page + 1);
                }}
              >
                <IcoChevronRight />
              </StyledRoundIconButton>
            </li>
          </StyledPager>
        </nav>
      </StyledFooterControls>
    </StyledFooter>
  );
};
