import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './layout/AppLayout';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { PlaceholderPage } from '../features/pages/PlaceholderPage';
import { Bot, BookOpenText, History, Layers3, ReceiptText, Settings } from 'lucide-react';

export function App() {
  return (
    <Routes>
      <Route element={<AppLayout />}>
        <Route index element={<DashboardPage />} />
        <Route
          path="batches"
          element={
            <PlaceholderPage
              title="Processamento em lote"
              description="Acompanhe futuramente a validação e o processamento de conjuntos demonstrativos."
              icon={Layers3}
            />
          }
        />
        <Route
          path="invoices"
          element={
            <PlaceholderPage
              title="Notas fiscais"
              description="Área reservada a rascunhos fictícios, sem emissão ou transmissão fiscal."
              icon={ReceiptText}
            />
          }
        />
        <Route
          path="agents"
          element={
            <PlaceholderPage
              title="Agentes de IA"
              description="Visualize futuramente os componentes de IA, suas execuções e limites de atuação."
              icon={Bot}
            />
          }
        />
        <Route
          path="knowledge-base"
          element={
            <PlaceholderPage
              title="Base de conhecimento"
              description="Gerencie futuramente fontes demonstrativas revisadas e suas referências."
              icon={BookOpenText}
            />
          }
        />
        <Route
          path="history"
          element={
            <PlaceholderPage
              title="Histórico"
              description="Consulte futuramente eventos e execuções com rastreabilidade."
              icon={History}
            />
          }
        />
        <Route
          path="settings"
          element={
            <PlaceholderPage
              title="Configurações"
              description="Preferências e integrações serão disponibilizadas em etapas posteriores."
              icon={Settings}
            />
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
