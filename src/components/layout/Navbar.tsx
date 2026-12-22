import React, { useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { ActivePage, BuildConfiguration } from '../../types/pcBuilder';
import { useAuth } from '../../context/AuthContext';
import { soundEffects } from '../../utils/soundEffects';

interface NavbarProps {
  activePage: ActivePage;
  isLightSurface?: boolean;
  onNavigate: (page: ActivePage) => void;
  build: BuildConfiguration;
}

const navItems: { id: ActivePage; label: string }[] = [
  { id: 'store', label: 'Inicio' },
  { id: 'home', label: 'Armador PC' },
  { id: 'how-it-works', label: 'Cómo funciona' },
  { id: 'contact', label: 'Contacto' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activePage,
  isLightSurface = false,
  onNavigate,
  build,
}) => {
  const { user, signOut } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const installedCount = Object.values(build).filter(Boolean).length;

  const navigate = (page: ActivePage) => {
    onNavigate(page);
    setMobileMenuOpen(false);
    soundEffects.playClick();
  };

  const isStoreContext = activePage === 'store' || activePage === 'product' || isLightSurface;
  const visibleNavItems = isStoreContext
    ? navItems.filter((item) => item.id !== 'how-it-works')
    : navItems;
  const leftNavItems = visibleNavItems.slice(0, 2);
  const rightNavItems = visibleNavItems.slice(2);

  return (
    <header
      className={`ire-header ${
        activePage === 'home' || activePage === 'store' ? 'ire-header-home' : ''
      } ${activePage === 'builder' ? 'ire-header-builder' : ''} ${
        isLightSurface && activePage !== 'store' ? 'ire-header-solid' : ''
      }`}
    >
      <div className="ire-nav-shell">
        <nav className="ire-nav-links ire-nav-links-left" aria-label="Navegación principal">
          {leftNavItems.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`ire-nav-link od-focus ${activePage === item.id ? 'is-active' : ''}`}
              aria-current={activePage === item.id ? 'page' : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <button type="button" className="ire-nav-brand od-focus" onClick={() => navigate('store')} aria-label="Mundo IRE, ir al inicio">
          <span>MUNDO</span><strong>IRE</strong>
        </button>

        <nav className="ire-nav-links ire-nav-links-right" aria-label="Información y contacto">
          {rightNavItems.map((item) => (
            <button
              type="button"
              key={item.id}
              onClick={() => navigate(item.id)}
              className={`ire-nav-link od-focus ${activePage === item.id ? 'is-active' : ''}`}
              aria-current={activePage === item.id ? 'page' : undefined}
            >
              {item.label}
            </button>
          ))}
        </nav>

        <div className="ire-nav-actions">
          {user && (
            <div className="ire-nav-admin">
              <button type="button" onClick={() => navigate('admin')}>Catálogo</button>
              <button type="button" onClick={() => navigate('settings')}>Ajustes</button>
              <button type="button" onClick={async () => { await signOut(); navigate('home'); }}>Salir</button>
            </div>
          )}
          <button
            className="ire-menu-toggle od-focus"
            type="button"
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileMenuOpen}
            aria-controls="ire-mobile-menu"
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <nav className="ire-mobile-menu" id="ire-mobile-menu" aria-label="Navegación móvil">
          {visibleNavItems.map((item) => (
            <button type="button" key={item.id} className={activePage === item.id ? 'is-active' : ''} onClick={() => navigate(item.id)}>
              {item.label}<ArrowUpRight size={16} aria-hidden="true" />
            </button>
          ))}
          <button type="button" className="ire-mobile-build" onClick={() => navigate('builder')}>
            Arma tu equipo {installedCount > 0 && <span className="ire-nav-count">{installedCount}</span>}<ArrowUpRight size={16} aria-hidden="true" />
          </button>
          {user && (
            <div className="ire-mobile-admin">
              <button type="button" onClick={() => navigate('admin')}>Catálogo</button>
              <button type="button" onClick={() => navigate('settings')}>Ajustes</button>
              <button type="button" onClick={async () => { await signOut(); navigate('home'); }}>Cerrar sesión</button>
            </div>
          )}
        </nav>
      )}
    </header>
  );
};
