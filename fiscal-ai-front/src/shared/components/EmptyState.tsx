import type { LucideIcon } from 'lucide-react';

type EmptyStateProps = {
  icon: LucideIcon;
  title: string;
  description: string;
};

export function EmptyState({ icon: Icon, title, description }: EmptyStateProps) {
  return (
    <section className="empty-state" aria-label={title}>
      <div className="empty-state__icon" aria-hidden="true">
        <Icon size={22} strokeWidth={1.7} />
      </div>
      <h2>{title}</h2>
      <p>{description}</p>
      <span className="empty-state__hint">Nenhum dado demonstrativo disponível</span>
    </section>
  );
}
