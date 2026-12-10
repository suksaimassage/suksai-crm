/**
 * ServicioModal.parts — presentational pieces of `ServicioModal`
 * (redesign «Masajes», modales.png / modales-tablet.png):
 *
 *   - ServicioPreview   «Vista previa» card (≥ xl aside; decorative → aria-hidden)
 *   - ServicioSummary   «Resumen» list (≥ xl aside; real `<dl>` for AT)
 *   - ServicioPriceBar  «Precio final» bar with one-line summary (< xl)
 *   - ServicioCentroPicker  card checkboxes + «N de M · Seleccionar/Quitar todos»
 *
 * Component audit (Step 0): `common/CentroCheckboxList` renders plain Checkbox
 * rows with an optional «Principal» radio and no select-all action; `common/` is
 * read-only and the board's bordered cards with a pin icon are specific to this
 * modal, so the picker lives here (native checkboxes inside a fieldset).
 */
import type { ReactElement } from 'react';
import { useTranslation } from 'react-i18next';
import type { ICentro } from '@domain/models';
import type { TCentroId, TEstadoServicio } from '@domain/types';
import { formatEuros } from './servicio.presentation';
import type { TServicioTone } from './servicio.presentation';
import * as S from './ServicioModal.styles';

// ── Icons (decorative) ────────────────────────────────────────────────────────

export const IcoClose = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export const IcoPlus = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

export const IcoMinus = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

/** Category glyph (lotus-like double chevron of the board). */
export const IcoServicio = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M7 8l5 4 5-4M7 13l5 4 5-4"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IcoClock = (): ReactElement => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.6" />
    <path d="M12 7.5V12l3 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
  </svg>
);

export const IcoPin = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0113 0C18.5 15.4 12 21 12 21z"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="10" r="2.3" stroke="currentColor" strokeWidth="1.6" />
  </svg>
);

export const IcoChevronDown = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M6 9l6 6 6-6"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IcoWarning = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M12 9v4M12 17h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

export const IcoPencil = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path
      d="M4 20h4L19 9l-4-4L4 16v4zM14 6l4 4"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const IcoDots = (): ReactElement => (
  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="6" cy="12" r="1.5" fill="currentColor" />
    <circle cx="12" cy="12" r="1.5" fill="currentColor" />
    <circle cx="18" cy="12" r="1.5" fill="currentColor" />
  </svg>
);

// ── Draft view model ──────────────────────────────────────────────────────────

/** What the form currently describes — fed to the preview, summary and bar. */
export interface IServicioDraftView {
  readonly code: string;
  readonly categoria: string | null;
  readonly tone: TServicioTone;
  readonly estado: TEstadoServicio;
  readonly nombre: string;
  readonly descripcion: string;
  /** Minutes, null when the field is empty / not a number. */
  readonly duracion: number | null;
  /** Euros, null when the field is empty / invalid. */
  readonly precioBase: number | null;
  /** Active discount (1–100), null when off or invalid. */
  readonly descuento: number | null;
  /** Sessions when «bono» is on, else null. */
  readonly sesiones: number | null;
  readonly centrosCount: number;
  /** Euros after discount, null when the base price is unknown. */
  readonly precioFinal: number | null;
}

// ── Preview card ──────────────────────────────────────────────────────────────

interface IServicioPreviewProps {
  readonly draft: IServicioDraftView;
  readonly locale: string;
}

/** Visual replica of the catalogue card — decorative (the summary carries the data). */
export const ServicioPreview = ({ draft, locale }: IServicioPreviewProps): ReactElement => {
  const { t } = useTranslation('rituales');
  const hasNombre = draft.nombre.trim() !== '';

  return (
    <S.StyledPreviewCard aria-hidden="true">
      <S.StyledPreviewHead $tone={draft.tone}>
        <S.StyledPreviewGlyph $tone={draft.tone}>
          <IcoServicio />
        </S.StyledPreviewGlyph>
        <S.StyledPreviewHeadText>
          <S.StyledPreviewCode>{draft.code}</S.StyledPreviewCode>
          <S.StyledPreviewCategory $tone={draft.tone}>
            {draft.categoria ?? t('modal.preview.sinCategoria')}
          </S.StyledPreviewCategory>
        </S.StyledPreviewHeadText>
        <S.StyledEstadoPill>{t(`modal.preview.estado.${draft.estado}`)}</S.StyledEstadoPill>
      </S.StyledPreviewHead>

      <S.StyledPreviewBody>
        <S.StyledPreviewName $placeholder={!hasNombre}>
          {hasNombre ? draft.nombre : t('modal.preview.nombrePlaceholder')}
        </S.StyledPreviewName>
        {draft.descripcion.trim() !== '' && (
          <S.StyledPreviewDescription>{draft.descripcion}</S.StyledPreviewDescription>
        )}
        <S.StyledPreviewTags>
          {draft.duracion !== null && (
            <S.StyledPreviewTag $variant="neutral">
              <IcoClock />
              {t('modal.preview.duracion', { min: draft.duracion })}
            </S.StyledPreviewTag>
          )}
          {draft.sesiones !== null && (
            <S.StyledPreviewTag $variant="gold">{t('modal.preview.bono')}</S.StyledPreviewTag>
          )}
        </S.StyledPreviewTags>
        <S.StyledPreviewMeta>
          <IcoPin />
          {t('modal.preview.centros', { count: draft.centrosCount })}
        </S.StyledPreviewMeta>
        <S.StyledPreviewFoot>
          <S.StyledPreviewPrice>{formatEuros(draft.precioFinal ?? 0, locale)}</S.StyledPreviewPrice>
          <S.StyledPreviewActions>
            <S.StyledPreviewFakeButton>
              <IcoPencil />
              {t('modal.preview.edit')}
            </S.StyledPreviewFakeButton>
            <S.StyledPreviewFakeButton>
              <IcoDots />
            </S.StyledPreviewFakeButton>
          </S.StyledPreviewActions>
        </S.StyledPreviewFoot>
      </S.StyledPreviewBody>
    </S.StyledPreviewCard>
  );
};

// ── Summary ───────────────────────────────────────────────────────────────────

interface IServicioSummaryProps {
  readonly draft: IServicioDraftView;
  readonly locale: string;
  readonly titleId: string;
}

export const ServicioSummary = ({
  draft,
  locale,
  titleId,
}: IServicioSummaryProps): ReactElement => {
  const { t } = useTranslation('rituales');
  const empty = t('modal.precioFinal.empty');

  return (
    <section aria-labelledby={titleId}>
      <S.StyledAsideTitle id={titleId}>{t('modal.sections.summary')}</S.StyledAsideTitle>
      <S.StyledSummaryList>
        <dt>{t('modal.summary.duracion')}</dt>
        <dd>
          {draft.duracion !== null ? t('modal.preview.duracion', { min: draft.duracion }) : empty}
        </dd>
        <dt>{t('modal.summary.precioBase')}</dt>
        <dd>{draft.precioBase !== null ? formatEuros(draft.precioBase, locale) : empty}</dd>
        <dt>{t('modal.summary.descuento')}</dt>
        <dd>
          {draft.descuento !== null
            ? t('modal.summary.descuentoValue', { pct: draft.descuento })
            : t('modal.summary.sinDescuento')}
        </dd>
        <dt>{t('modal.summary.bono')}</dt>
        <dd>
          {draft.sesiones !== null ? (
            <S.StyledSummaryAccent>
              {t('modal.summary.sesiones', { count: draft.sesiones })}
            </S.StyledSummaryAccent>
          ) : (
            t('modal.summary.no')
          )}
        </dd>
        <dt>{t('modal.summary.centros')}</dt>
        <dd>{draft.centrosCount}</dd>
      </S.StyledSummaryList>
      <S.StyledSummaryTotal>
        <span>{t('modal.summary.precioFinal')}</span>
        <S.StyledPreviewPrice>
          {draft.precioFinal !== null ? formatEuros(draft.precioFinal, locale) : empty}
        </S.StyledPreviewPrice>
      </S.StyledSummaryTotal>
    </section>
  );
};

// ── Precio final bar (tablet / phone) ─────────────────────────────────────────

interface IServicioPriceBarProps {
  readonly draft: IServicioDraftView;
  readonly locale: string;
}

export const ServicioPriceBar = ({ draft, locale }: IServicioPriceBarProps): ReactElement => {
  const { t } = useTranslation('rituales');
  const empty = t('modal.precioFinal.empty');

  const meta = [
    draft.duracion !== null ? t('modal.summary.barDuracion', { min: draft.duracion }) : null,
    draft.sesiones !== null
      ? t('modal.summary.sesiones', { count: draft.sesiones })
      : t('modal.summary.barSinBono'),
    draft.descuento !== null
      ? t('modal.summary.descuentoValue', { pct: draft.descuento })
      : t('modal.summary.barSinDescuento'),
    t('modal.summary.barCentros', { count: draft.centrosCount }),
  ]
    .filter((part): part is string => part !== null)
    .join(' · ');

  return (
    <S.StyledPriceBar>
      <S.StyledPriceBarText>
        <S.StyledPriceBarLabel>{t('modal.summary.precioFinal')}</S.StyledPriceBarLabel>
        <S.StyledPriceBarMeta>{meta}</S.StyledPriceBarMeta>
      </S.StyledPriceBarText>
      <S.StyledPreviewPrice>
        {draft.precioFinal !== null ? formatEuros(draft.precioFinal, locale) : empty}
      </S.StyledPreviewPrice>
    </S.StyledPriceBar>
  );
};

// ── Centro picker ─────────────────────────────────────────────────────────────

interface IServicioCentroPickerProps {
  readonly centros: readonly ICentro[];
  readonly selected: readonly TCentroId[];
  readonly onChange: (ids: readonly TCentroId[]) => void;
  readonly isLoading: boolean;
  readonly isError: boolean;
  readonly disabled: boolean;
  readonly titleId: string;
}

export const ServicioCentroPicker = ({
  centros,
  selected,
  onChange,
  isLoading,
  isError,
  disabled,
  titleId,
}: IServicioCentroPickerProps): ReactElement => {
  const { t } = useTranslation('rituales');

  const selectedSet = new Set(selected);
  const selectedCount = centros.filter((centro) => selectedSet.has(centro.id)).length;
  const allSelected = centros.length > 0 && selectedCount === centros.length;

  const toggle = (id: TCentroId, checked: boolean) => {
    onChange(checked ? [...selected, id] : selected.filter((current) => current !== id));
  };

  // Ids outside the listed (active) centros are kept: «Seleccionar / Quitar
  // todos» only acts on what the user can see.
  const toggleAll = () => {
    const listed = centros.map((centro) => centro.id);
    const listedSet = new Set(listed);
    const others = selected.filter((id) => !listedSet.has(id));
    onChange(allSelected ? others : [...others, ...listed]);
  };

  const renderContent = (): ReactElement => {
    if (isLoading) {
      return (
        <S.StyledCentroGrid aria-busy="true">
          <S.StyledCentroSkeleton aria-hidden="true" />
          <S.StyledCentroSkeleton aria-hidden="true" />
          <S.StyledFieldNote role="status">{t('modal.centros.loading')}</S.StyledFieldNote>
        </S.StyledCentroGrid>
      );
    }
    if (isError) {
      return <S.StyledFormBanner role="alert">{t('modal.centros.error')}</S.StyledFormBanner>;
    }
    if (centros.length === 0) {
      return <S.StyledFieldNote>{t('modal.centros.empty')}</S.StyledFieldNote>;
    }
    return (
      <S.StyledCentroGrid>
        {centros.map((centro) => {
          const checked = selectedSet.has(centro.id);
          return (
            <S.StyledCentroCard key={centro.id} $checked={checked} $disabled={disabled}>
              <S.StyledCentroCheckbox
                type="checkbox"
                checked={checked}
                disabled={disabled}
                onChange={(event) => {
                  toggle(centro.id, event.currentTarget.checked);
                }}
              />
              <S.StyledCentroName>{centro.nombre}</S.StyledCentroName>
              <S.StyledCentroPin aria-hidden="true">
                <IcoPin />
              </S.StyledCentroPin>
            </S.StyledCentroCard>
          );
        })}
      </S.StyledCentroGrid>
    );
  };

  return (
    <S.StyledCentroFieldset aria-labelledby={titleId}>
      <S.StyledSectionHead>
        <S.StyledSectionTitle id={titleId}>{t('modal.sections.centros')}</S.StyledSectionTitle>
        {!isLoading && !isError && centros.length > 0 && (
          <S.StyledCentrosMeta>
            <span aria-live="polite">
              {t('modal.centros.count', { selected: selectedCount, total: centros.length })}
            </span>
            {' · '}
            <S.StyledLinkButton type="button" onClick={toggleAll} disabled={disabled}>
              {allSelected ? t('modal.centros.clearAll') : t('modal.centros.selectAll')}
            </S.StyledLinkButton>
          </S.StyledCentrosMeta>
        )}
      </S.StyledSectionHead>
      {renderContent()}
    </S.StyledCentroFieldset>
  );
};
