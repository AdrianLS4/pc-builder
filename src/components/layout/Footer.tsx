import React from 'react';
import {
  AtSign,
  Facebook,
  Globe,
  Instagram,
  MessageCircle,
  Music2,
  Send,
  Youtube,
} from 'lucide-react';
import { ActivePage } from '../../types/pcBuilder';
import { soundEffects } from '../../utils/soundEffects';
import {
  DEFAULT_SITE_SETTINGS,
  SocialLinkItem,
  SocialPlatform,
} from '../../services/siteSettingsApi';

const paymentMethods = [
  { name: 'Pago Móvil', image: '/assets/payments/pago-movil.svg' },
  // { name: 'Zelle', image: '/assets/payments/zelle.svg' },
  { name: 'Binance', image: '/assets/payments/binance.svg' },
  // { name: 'PayPal', image: '/assets/payments/paypal.svg' },
];

function renderSocialIcon(platform: SocialPlatform): React.ReactNode {
  switch (platform) {
    case 'instagram':
      return <Instagram size={18} aria-hidden="true" />;
    case 'tiktok':
      return <Music2 size={18} aria-hidden="true" />;
    case 'facebook':
      return <Facebook size={18} aria-hidden="true" />;
    case 'youtube':
      return <Youtube size={18} aria-hidden="true" />;
    case 'x':
      return <AtSign size={18} aria-hidden="true" />;
    case 'whatsapp':
      return <MessageCircle size={18} aria-hidden="true" />;
    case 'telegram':
      return <Send size={18} aria-hidden="true" />;
    default:
      return <Globe size={18} aria-hidden="true" />;
  }
}

interface FooterProps {
  socialLinks?: SocialLinkItem[];
  variant?: 'dark' | 'store';
  onNavigate?: (page: ActivePage) => void;
  onOpenCookieSettings?: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  socialLinks = DEFAULT_SITE_SETTINGS.socialLinks,
  variant = 'dark',
  onNavigate,
  onOpenCookieSettings,
}) => {
  const handleLegalClick = (page: ActivePage) => {
    soundEffects.playClick();
    onNavigate?.(page);
  };

  return (
    <footer className={`ire-footer ${variant === 'store' ? 'ire-footer-store' : ''}`}>
      <div className="ire-footer-inner">
        <div className="ire-footer-brand" aria-label="Mundo IRE">
          <span>MUNDO</span><strong>IRE</strong>
        </div>

        <div className="ire-footer-group">
          <span className="ire-footer-label">SÍGUENOS</span>
          <div className="ire-footer-socials" aria-label="Redes sociales">
            {socialLinks.map((social) => (
              <a
                key={social.id}
                href={social.url}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Mundo IRE en ${social.label}`}
              >
                {renderSocialIcon(social.platform)}
                <span>{social.label}</span>
              </a>
            ))}
          </div>
        </div>

        <div className="ire-footer-group">
          <span className="ire-footer-label">MÉTODOS DE PAGO</span>
          <div className="ire-payment-grid" aria-label="Métodos de pago disponibles">
            {paymentMethods.map(({ name, image }) => (
              <span className="ire-payment-method" key={name} title={name}>
                <img src={image} alt="" loading="lazy" />
                <span>{name}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
      <div className="ire-footer-bottom">
        <span>© {new Date().getFullYear()} MUNDO IRE</span>
        <nav className="ire-footer-legal" aria-label="Información legal y cookies">
          <button type="button" onClick={() => handleLegalClick('privacy')}>
            Privacidad
          </button>
          <button type="button" onClick={() => handleLegalClick('terms')}>
            Términos
          </button>
          <button type="button" onClick={() => handleLegalClick('cookies')}>
            Política de Cookies
          </button>
          {onOpenCookieSettings && (
            <button
              type="button"
              onClick={() => {
                soundEffects.playClick();
                onOpenCookieSettings();
              }}
            >
              Configurar cookies
            </button>
          )}
        </nav>
      </div>
    </footer>
  );
};
