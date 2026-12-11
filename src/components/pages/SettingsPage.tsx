import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { soundEffects } from '../../utils/soundEffects';
import { ChangePasswordModal } from '../admin/ChangePasswordModal';

export const SettingsPage: React.FC = () => {
  const { user, isAdmin, signOut } = useAuth();
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState<boolean>(false);

  return (
    <div className="w-full py-10 md:py-16">
      <div className="max-w-2xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="pb-4 border-b border-[#2e2e2e]">
          <span className="text-xs font-mono uppercase tracking-wider text-[#3ecf8e]">
            Configuración
          </span>
          <h1 className="text-2xl sm:text-3xl font-medium text-[#fafafa] tracking-tight mt-1">
            Cuenta y Seguridad
          </h1>
        </div>

        <div className="p-6 rounded-2xl bg-[#161616] border border-[#2e2e2e] space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#242424]">
            <div>
              <span className="text-xs text-[#898989] block">Correo de la cuenta</span>
              <span className="text-sm font-mono text-[#fafafa]">
                {user?.email ?? 'Sesión activa'}
              </span>
            </div>
            <span className="px-3 py-1 rounded-full text-xs font-mono bg-[#1f4b37] text-[#3ecf8e] border border-[#3ecf8e]/30 self-start sm:self-auto">
              {isAdmin ? 'Administrador' : 'Usuario'}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                setIsPasswordModalOpen(true);
              }}
              className="px-4 py-2 rounded-xl bg-[#242424] hover:bg-[#2e2e2e] border border-[#393939] text-xs font-medium text-[#fafafa] transition-colors cursor-pointer"
            >
              Cambiar Contraseña
            </button>

            <button
              type="button"
              onClick={async () => {
                soundEffects.playClick();
                await signOut();
              }}
              className="px-4 py-2 rounded-xl bg-red-950/20 hover:bg-red-950/40 border border-red-500/30 text-xs font-medium text-red-400 transition-colors cursor-pointer"
            >
              Cerrar Sesión
            </button>
          </div>
        </div>
      </div>

      <ChangePasswordModal
        isOpen={isPasswordModalOpen}
        onClose={() => setIsPasswordModalOpen(false)}
      />
    </div>
  );
};
