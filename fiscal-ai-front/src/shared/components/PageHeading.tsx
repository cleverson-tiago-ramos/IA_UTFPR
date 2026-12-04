import type { LucideIcon } from 'lucide-react';

type PageHeadingProps = {
  eyebrow?: string;
  title: string;
  description: string;
  icon?: LucideIcon;
};

export function PageHeading({ eyebrow, title, description, icon: Icon }: PageHeadingProps) {
  return (
    <div className="page-heading">
      <div>
        {eyebrow && <span className="page-heading__eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        <p>{description}</p>
      </div>
      {Icon && (
        <div className="page-heading__icon" aria-hidden="true">
          <Icon size={22} />
        </div>
      )}
    </div>
  );
}
