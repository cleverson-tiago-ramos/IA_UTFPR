import {
  BookOpenText,
  Bot,
  Files,
  History,
  LayoutDashboard,
  Layers3,
  ReceiptText,
  Settings,
  Sparkles,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';

const navigationItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/batches', label: 'Processamento em lote', icon: Layers3, end: false },
  { to: '/invoices', label: 'Notas fiscais', icon: ReceiptText, end: false },
  { to: '/agents', label: 'Agentes de IA', icon: Bot, end: false },
  { to: '/knowledge-base', label: 'Base de conhecimento', icon: BookOpenText, end: false },
  { to: '/history', label: 'Histórico', icon: History, end: false },
  { to: '/settings', label: 'Configurações', icon: Settings, end: false },
];

type SidebarProps = {
  collapsed: boolean;
  mobileOpen: boolean;
  onNavigate: () => void;
};

export function Sidebar({ collapsed, mobileOpen, onNavigate }: SidebarProps) {
  return (
    <aside
      className={`sidebar${collapsed ? ' sidebar--collapsed' : ''}${mobileOpen ? ' sidebar--mobile-open' : ''}`}
      aria-label="Navegação principal"
    >
      <NavLink to="/" className="brand" onClick={onNavigate} aria-label="FiscalAI - início">
        <span className="brand__mark">
          <Sparkles size={19} strokeWidth={2.2} />
        </span>
        <span className="brand__text">
          <strong>FiscalAI</strong>
          <small>INTELLIGENCE CONSOLE</small>
        </span>
      </NavLink>

      <div className="sidebar__section-label">WORKSPACE</div>
      <nav className="sidebar__nav">
        {navigationItems.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            onClick={onNavigate}
            title={collapsed ? label : undefined}
            className={({ isActive }) => `sidebar__link${isActive ? ' sidebar__link--active' : ''}`}
            aria-label={label}
          >
            <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
            <span>{label}</span>
            {to === '/invoices' && <span className="sidebar__link-dot" aria-hidden="true" />}
          </NavLink>
        ))}
      </nav>

      <div className="sidebar__bottom">
        <div className="sidebar__demo-card">
          <div className="sidebar__demo-icon">
            <Files size={16} />
          </div>
          <div className="sidebar__demo-copy">
            <strong>Modo demonstração</strong>
            <span>Dados fictícios</span>
          </div>
        </div>
        <div className="sidebar__version">FISCALAI · V0.1.0</div>
      </div>
    </aside>
  );
}
