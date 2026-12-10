import { useState } from 'react';
import { useDeleteCentro } from '@infra/hooks/useDeleteCentro';
import { useActiveCitasByCentro } from '@infra/hooks/useActiveCitasByCentro';
import type { TCentroId } from '@domain/types';

// ── Types ───────────────────────────────────────────────────────────────────

export interface IUseCentroDeletionResult {
  /** True while the active-citas guard check is in flight. */
  readonly isChecking: boolean;
  /** True when the block dialog should be shown (active citas exist). */
  readonly guardOpen: boolean;
  /** Active citas found by the guard check (for the block dialog). */
  readonly guardCount: number;
  /** True when the destructive confirmation dialog should be shown. */
  readonly confirmOpen: boolean;
  /** True while the delete (deactivate) mutation is in flight. */
  readonly isDeleting: boolean;
  /**
   * Runs the active-citas guard for a centro. If citas exist, opens the block
   * dialog; otherwise opens the confirmation dialog. A failed check fails open
   * to the confirmation dialog (same behaviour as `useSalaDeletion`; the write
   * is still RLS-protected server-side).
   */
  readonly requestDelete: (centroId: TCentroId) => Promise<void>;
  /** Deactivates the requested centro. Resolves true on success, false otherwise. */
  readonly confirmDelete: () => Promise<boolean>;
  readonly closeGuard: () => void;
  readonly cancelConfirm: () => void;
  /** Resets all deletion state (call on host close). */
  readonly reset: () => void;
}

// ── Hook ──────────────────────────────────────────────────────────────────────

/**
 * Centro delete flow — mirror of `useSalaDeletion`: active-citas guard (next 30
 * days), block dialog, confirmation dialog and the delete mutation. «Eliminar»
 * is a soft delete (`activo = false`), reactivable from «Editar centro».
 *
 * Cache invalidation is owned by `useDeleteCentro`.
 */
export function useCentroDeletion(): IUseCentroDeletionResult {
  const [pendingCentroId, setPendingCentroId] = useState<TCentroId | null>(null);
  const [guardOpen, setGuardOpen] = useState(false);
  const [guardCount, setGuardCount] = useState(0);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [isChecking, setIsChecking] = useState(false);

  const deleteMutation = useDeleteCentro();
  const { check } = useActiveCitasByCentro();

  const requestDelete = async (centroId: TCentroId): Promise<void> => {
    setPendingCentroId(centroId);
    setIsChecking(true);
    try {
      const count = await check(centroId);
      if (count > 0) {
        setGuardCount(count);
        setGuardOpen(true);
      } else {
        setConfirmOpen(true);
      }
    } catch {
      // Fail open to confirmation — the write remains RLS-protected.
      setConfirmOpen(true);
    } finally {
      setIsChecking(false);
    }
  };

  const confirmDelete = async (): Promise<boolean> => {
    if (pendingCentroId === null) return false;
    try {
      await deleteMutation.mutateAsync(pendingCentroId);
      setConfirmOpen(false);
      setPendingCentroId(null);
      return true;
    } catch {
      // Keep the confirmation open so the user can retry; the caller toasts.
      return false;
    }
  };

  const closeGuard = (): void => {
    setGuardOpen(false);
    setGuardCount(0);
    setPendingCentroId(null);
  };

  const cancelConfirm = (): void => {
    setConfirmOpen(false);
    setPendingCentroId(null);
  };

  const reset = (): void => {
    setGuardOpen(false);
    setGuardCount(0);
    setConfirmOpen(false);
    setPendingCentroId(null);
  };

  return {
    isChecking,
    guardOpen,
    guardCount,
    confirmOpen,
    isDeleting: deleteMutation.isPending,
    requestDelete,
    confirmDelete,
    closeGuard,
    cancelConfirm,
    reset,
  };
}
