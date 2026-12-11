import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { soundEffects } from '../../utils/soundEffects';

interface LoginPageProps {
  onSuccess: () => void;
  onCancel?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess, onCancel }) => {
  const { signIn } = useAuth();
  const [identifier, setIdentifier] = useState<string>('');
  const [password, setPassword] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier.trim() || !password) return;

    setErrorMsg(null);
    setIsSubmitting(true);
    soundEffects.playClick();

    const { error } = await signIn(identifier, password);
    setIsSubmitting(false);

    if (error) {
      setErrorMsg('Acceso no autorizado.');
      return;
    }

    soundEffects.playSuccessChime();
    onSuccess();
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-xs bg-[#141414] border border-[#242424] rounded-2xl p-6 shadow-2xl space-y-4">
        {errorMsg && (
          <div className="p-2.5 bg-red-950/20 border border-red-500/30 rounded-xl text-[11px] text-red-400 text-center font-mono">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3" autoComplete="off">
          <div>
            <input
              type="text"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              placeholder=""
              autoComplete="off"
              spellCheck={false}
              required
              className="w-full px-3.5 py-2 rounded-xl bg-[#121212] border border-[#2e2e2e] text-xs text-[#fafafa] focus:outline-none focus:border-[#3ecf8e] transition-colors font-mono"
            />
          </div>

          <div>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder=""
              autoComplete="off"
              required
              className="w-full px-3.5 py-2 rounded-xl bg-[#121212] border border-[#2e2e2e] text-xs text-[#fafafa] focus:outline-none focus:border-[#3ecf8e] transition-colors font-mono"
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !identifier || !password}
            className="w-full py-2.5 rounded-xl bg-[#202020] hover:bg-[#282828] border border-[#2e2e2e] hover:border-[#3ecf8e] disabled:opacity-30 text-[#fafafa] hover:text-[#3ecf8e] font-semibold text-xs transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <div className="w-3.5 h-3.5 border-2 border-[#3ecf8e] border-t-transparent rounded-full animate-spin" />
            ) : (
              <svg className="w-4 h-4 text-[#898989]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            )}
          </button>

          {onCancel && (
            <button
              type="button"
              onClick={onCancel}
              className="w-full py-1 text-[11px] text-[#555] hover:text-[#888] transition-colors cursor-pointer text-center block"
            >
              •
            </button>
          )}
        </form>
      </div>
    </div>
  );
};
