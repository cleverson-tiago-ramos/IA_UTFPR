import { useQuery } from '@tanstack/react-query';
import { fetchApiHealth } from '../lib/api';

export function useApiHealth() {
  return useQuery({
    queryKey: ['api-health'],
    queryFn: fetchApiHealth,
    retry: 1,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });
}
