import { ArrowRight, BookOpenText, Layers3, ShieldCheck, Sparkles } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeading } from '../../shared/components/PageHeading';

const shortcuts = [
  {
    to: '/batches',
    icon: Layers3,
    title: 'Processamento em lote',
    description: 'Área preparada para acompanhar conjuntos de dados demonstrativos.',
  },
  {
    to: '/knowledge-base',
    icon: BookOpenText,
    title: 'Base de conhecimento',
    description: 'Área preparada para fontes sintéticas e revisadas.',
  },
];

export function DashboardPage() {
  return (
    <div className="dashboard-page">
      <PageHeading
        eyebrow="VISÃO GERAL"
        title="Dashboard"
        description="Bem-vindo ao ambiente de demonstração do FiscalAI."
      />

      <section className="welcome-panel" aria-labelledby="welcome-title">
        <div className="welcome-panel__content">
          <div className="welcome-panel__eyebrow">
            <Sparkles size={14} /> AMBIENTE ACADÊMICO
          </div>
          <h2 id="welcome-title">Inteligência artificial, com revisão humana.</h2>
          <p>
            Explore a estrutura do FiscalAI. As funcionalidades de processamento ainda não foram
            ativadas e nenhum dado operacional é exibido neste painel.
          </p>
          <div className="welcome-panel__notice">
            <ShieldCheck size={17} />
            <span>Somente dados fictícios · sem emissão fiscal real</span>
          </div>
        </div>
        <div className="welcome-panel__art" aria-hidden="true">
          <div className="orbit orbit--outer" />
          <div className="orbit orbit--inner" />
          <div className="welcome-panel__orb">
            <Sparkles size={36} strokeWidth={1.4} />
          </div>
          <span className="welcome-panel__art-label">HUMAN IN THE LOOP</span>
        </div>
      </section>

      <div className="section-heading">
        <div>
          <span className="section-heading__eyebrow">NAVEGAÇÃO</span>
          <h2>Acesse os módulos</h2>
        </div>
        <span className="section-heading__caption">Funcionalidades em preparação</span>
      </div>

      <div className="shortcut-grid">
        {shortcuts.map(({ to, icon: Icon, title, description }) => (
          <Link className="shortcut-card" to={to} key={to}>
            <span className="shortcut-card__icon">
              <Icon size={20} />
            </span>
            <span className="shortcut-card__body">
              <strong>{title}</strong>
              <span>{description}</span>
            </span>
            <ArrowRight className="shortcut-card__arrow" size={18} />
          </Link>
        ))}
      </div>

      <section className="dashboard-note">
        <span className="dashboard-note__marker" />
        <p>
          Nenhum lote, rascunho ou resultado de IA foi criado. A próxima etapa habilitará os fluxos
          mantendo aprovação humana obrigatória.
        </p>
      </section>
    </div>
  );
}
