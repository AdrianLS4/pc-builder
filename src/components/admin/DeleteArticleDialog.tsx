import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { AdminArticleRecord } from './articleFormSchema';

interface DeleteArticleDialogProps {
  article: AdminArticleRecord | null;
  isDeleting: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteArticleDialog: React.FC<DeleteArticleDialogProps> = ({
  article,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}) => {
  if (!article) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-article-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
    >
      <div className="w-full max-w-md rounded-2xl border border-red-500/30 bg-[#181818] p-6 space-y-4 shadow-2xl">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/10 text-red-400">
            <AlertTriangle size={18} aria-hidden="true" />
          </span>
          <div className="min-w-0 space-y-1">
            <h3 id="delete-article-title" className="text-base font-semibold text-[#fafafa]">
              ¿Eliminar artículo del catálogo?
            </h3>
            <p className="text-xs text-[#b4b4b4] leading-relaxed">
              Esta acción borrará <strong className="text-white">{article.name}</strong> de tu catálogo para siempre.
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="rounded-xl border border-[#333] bg-[#242424] px-4 py-2 text-xs font-medium text-[#d4d4d4] hover:bg-[#2e2e2e] cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="rounded-xl bg-red-500 px-4 py-2 text-xs font-semibold text-white hover:bg-red-400 cursor-pointer disabled:opacity-50"
          >
            {isDeleting ? 'Eliminando...' : 'Sí, eliminar'}
          </button>
        </div>
      </div>
    </div>
  );
};
