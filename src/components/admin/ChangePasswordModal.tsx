import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { soundEffects } from '../../utils/soundEffects';

interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose }) => {
  const { updatePassword } = useAuth();
  const [newPassword, setNewPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (newPassword.length < 6) {
      setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }

    setIsSubmitting(true);
    soundEffects.playClick();

    const { error } = await updatePassword(newPassword);
    setIsSubmitting(false);

    if (error) {
      setErrorMsg(error);
      return;
    }

    soundEffects.playSuccessChime();
    setSuccessMsg('¡Contraseña actualizada exitosamente!');
    setTimeout(() => {
      onClose();
      setSuccessMsg(null);
      setNewPassword('');
      setConfirmPassword('');
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#121212]/80 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#181818] border border-[#2e2e2e] rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-[#2e2e2e]">
          <h3 className="text-base font-medium text-[#fafafa]">Cambiar Contraseña</h3>
          <button
            onClick={onClose}
            className="text-[#898989] hover:text-[#fafafa] transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-950/30 border border-red-500/40 rounded-xl text-xs text-red-400">
            {errorMsg}
          </div>
        )}

        {successMsg && (
          <div className="p-3 bg-[#1f4b37]/40 border border-[#3ecf8e]/40 rounded-xl text-xs text-[#3ecf8e]">
            {successMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs text-[#b4b4b4]">Nueva Contraseña</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              required
              className="w-full px-3.5 py-2 rounded-xl bg-[#121212] border border-[#2e2e2e] text-xs text-[#fafafa] focus:outline-none focus:border-[#3ecf8e]"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs text-[#b4b4b4]">Confirmar Contraseña</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repite la nueva contraseña"
              required
              className="w-full px-3.5 py-2 rounded-xl bg-[#121212] border border-[#2e2e2e] text-xs text-[#fafafa] focus:outline-none focus:border-[#3ecf8e]"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-[#242424] hover:bg-[#2e2e2e] text-xs text-[#b4b4b4] hover:text-[#fafafa] rounded-xl border border-[#393939] transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 bg-[#3ecf8e] hover:bg-[#3ecf8e]/90 text-xs font-semibold text-[#121212] rounded-xl transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? 'Guardando...' : 'Actualizar'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
