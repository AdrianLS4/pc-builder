import React from 'react';
import { Instagram } from 'lucide-react';

const paymentMethods = [
  { name: 'Pago Móvil', image: '/assets/payments/pago-movil.svg' },
  { name: 'Zelle', image: '/assets/payments/zelle.svg' },
  { name: 'Binance', image: '/assets/payments/binance.svg' },
  { name: 'PayPal', image: '/assets/payments/paypal.svg' },
];

export const Footer: React.FC = () => {
  return (
    <footer className="ire-footer">
      <div className="ire-footer-inner">
        <div className="ire-footer-brand" aria-label="Mundo IRE">
          <span>MUNDO</span><strong>IRE</strong>
        </div>

        <div className="ire-footer-group">
          <span className="ire-footer-label">SÍGUENOS</span>
          <div className="ire-footer-socials" aria-label="Redes sociales">
            <a href="https://www.instagram.com/mundo_ire/" target="_blank" rel="noopener noreferrer" aria-label="Mundo IRE en Instagram">
              <Instagram size={18} aria-hidden="true" /><span>Instagram</span>
            </a>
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
      <div className="ire-footer-bottom">© {new Date().getFullYear()} MUNDO IRE</div>
    </footer>
  );
};
