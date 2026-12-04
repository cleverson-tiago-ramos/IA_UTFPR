import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun } from 'lucide-react';
import { useApiHealth } from '../../shared/hooks/use-api-health';

type HeaderProps = {
  collapsed: boolean;
  onToggleSidebar: () => void;
  onOpenMobileMenu: () => void;
};

const pageNames: Record<string, string> = {
  '/': 'Dashboard',
  '/batches': 'Processamento em lote',
  '/invoices': 'Notas fiscais',
  '/agents': 'Agentes de IA',
  '/knowledge-base': 'Base de conhecimento',
  '/history': 'Histórico',
  '/settings': 'Configurações',
};

function ConnectivityStatus() {
  const { data, isPending, isError } = useApiHealth();
  const state = isPending ? 'checking' : isError ? 'offline' : 'online';
  const label = isPending ? 'Verificando API' : isError ? 'API indisponível' : 'API conectada';

  return (
    <div className={`connectivity connectivity--${state}`} role="status" aria-live="polite">
      <span className="connectivity__dot" />
      <span>{label}</span>
      {data && <span className="sr-only">Serviço {data.service}</span>}
    </div>
  );
}

export function Header({ collapsed, onToggleSidebar, onOpenMobileMenu }: HeaderProps) {
  const { pathname } = useLocation();
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('fiscalai-theme') === 'dark');

  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? 'dark' : 'light';
    localStorage.setItem('fiscalai-theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          className="icon-button topbar__desktop-menu"
          type="button"
          onClick={onToggleSidebar}
          aria-label="Expandir ou recolher menu lateral"
          title="Expandir ou recolher menu lateral"
        >
          {collapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
        </button>
        <button
          className="icon-button topbar__mobile-menu"
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Abrir menu"
        >
          <Menu size={20} />
        </button>
        <div className="topbar__breadcrumb">
          <span>Workspace</span>
          <span className="topbar__separator">/</span>
          <strong>{pageNames[pathname] ?? 'Dashboard'}</strong>
        </div>
      </div>

      <div className="topbar__right">
        <ConnectivityStatus />
        <span className="topbar__divider" />
        <button
          className="icon-button theme-toggle"
          type="button"
          onClick={() => setDarkMode((value) => !value)}
          aria-label={darkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}
          title={darkMode ? 'Ativar tema claro' : 'Ativar tema escuro'}
        >
          {darkMode ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <div className="topbar__avatar" aria-label="Perfil de demonstração">
          <span>FA</span>
        </div>
      </div>
    </header>
  );
}
