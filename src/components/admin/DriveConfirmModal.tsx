import React from 'react';
import { AlertTriangle, X } from 'lucide-react';

export function DriveConfirmModal({
  open,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  destructive = false,
  loading = false,
  onCancel,
  onConfirm,
  children,
}: {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  loading?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  children?: React.ReactNode;
}) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="drive-confirm-title"
      className="fixed inset-0 z-50 bg-[#3D241C]/45 backdrop-blur-xs flex items-center justify-center p-4"
    >
      <div className="w-full max-w-md bg-[#FDFBFA] rounded-2xl border border-[#C59B5F]/35 shadow-xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            {destructive && (
              <div className="w-9 h-9 rounded-lg bg-[#FCEAF2] border border-[#EC6BA9]/40 flex items-center justify-center shrink-0 text-rose-700">
                <AlertTriangle className="w-4 h-4" />
              </div>
            )}
            <div>
              <h3 id="drive-confirm-title" className="font-serif text-2xl text-[#3D241C]">
                {title}
              </h3>
              <p className="text-sm text-[#59463F] mt-1 leading-relaxed">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            aria-label="Cerrar confirmación"
            className="p-1.5 rounded-lg text-[#6D5851] hover:bg-[#F6F0EE] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {children}

        <div className="flex flex-wrap justify-end gap-2.5 pt-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            className="px-4 py-2.5 min-h-[42px] rounded-lg border border-[#C59B5F]/35 bg-white hover:bg-[#F6F0EE] text-xs font-semibold uppercase tracking-wider text-[#3D241C] cursor-pointer disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={`px-5 py-2.5 min-h-[42px] rounded-lg text-xs font-semibold uppercase tracking-wider cursor-pointer disabled:opacity-60 ${
              destructive
                ? 'bg-rose-700 hover:bg-rose-800 text-white'
                : 'btn-brand-sky text-[#3D241C]'
            }`}
          >
            {loading ? 'Procesando...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
