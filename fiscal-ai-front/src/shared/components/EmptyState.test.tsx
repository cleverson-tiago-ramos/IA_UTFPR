import { render, screen } from '@testing-library/react';
import { FileSearch } from 'lucide-react';
import { describe, expect, it } from 'vitest';
import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('communicates an empty module without implying generated data', () => {
    render(
      <EmptyState
        icon={FileSearch}
        title="Sem registros"
        description="Os registros aparecerão após a implementação do módulo."
      />,
    );

    expect(screen.getByRole('region', { name: 'Sem registros' })).toBeInTheDocument();
    expect(screen.getByText('Nenhum dado demonstrativo disponível')).toBeInTheDocument();
  });
});
