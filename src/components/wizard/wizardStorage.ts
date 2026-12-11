import { ProposalTier, WizardAnswers, WizardBuildProposal } from './wizardTypes';

export interface WizardSessionState {
  answers: WizardAnswers;
  currentStep: number;
  isFinished: boolean;
  proposals: WizardBuildProposal[];
  activeTierFilter: 'all' | ProposalTier;
  savedAt: number;
}

const WIZARD_SESSION_KEY = 'pcbuilder_wizard_session_v1';

/**
 * Persiste el estado del asistente en sessionStorage para conservar
 * las propuestas generadas al navegar al detalle y volver atrás.
 */
export const wizardStorage = {
  saveSession(state: Omit<WizardSessionState, 'savedAt'>): void {
    if (typeof window === 'undefined') return;
    try {
      const payload: WizardSessionState = {
        ...state,
        savedAt: Date.now(),
      };
      sessionStorage.setItem(WIZARD_SESSION_KEY, JSON.stringify(payload));
    } catch {
      // Ignorar si sessionStorage no está disponible o excede cuota
    }
  },

  loadSession(): WizardSessionState | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = sessionStorage.getItem(WIZARD_SESSION_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as Partial<WizardSessionState>;
      if (!parsed || !parsed.answers || !Array.isArray(parsed.proposals)) {
        return null;
      }
      return {
        answers: parsed.answers,
        currentStep: typeof parsed.currentStep === 'number' ? parsed.currentStep : 1,
        isFinished: Boolean(parsed.isFinished),
        proposals: parsed.proposals,
        activeTierFilter: parsed.activeTierFilter ?? 'all',
        savedAt: typeof parsed.savedAt === 'number' ? parsed.savedAt : Date.now(),
      };
    } catch {
      return null;
    }
  },

  hasFinishedSession(): boolean {
    const session = this.loadSession();
    return Boolean(session?.isFinished && session.proposals.length > 0);
  },
};
