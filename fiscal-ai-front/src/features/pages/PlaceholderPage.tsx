import type { LucideIcon } from 'lucide-react';
import { EmptyState } from '../../shared/components/EmptyState';
import { PageHeading } from '../../shared/components/PageHeading';

type PlaceholderPageProps = {
  title: string;
  description: string;
  icon: LucideIcon;
};

export function PlaceholderPage({ title, description, icon }: PlaceholderPageProps) {
  return (
    <div className="module-page">
      <PageHeading eyebrow="MÓDULO" title={title} description={description} icon={icon} />
      <div className="module-page__body">
        <EmptyState
          icon={icon}
          title="Esta área ainda está vazia"
          description="A fundação da interface está pronta. Os recursos deste módulo serão implementados nas próximas etapas."
        />
      </div>
    </div>
  );
}
