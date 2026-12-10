'use client';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';

export const ReactQueryClientProvider = ({
  children,
  initialData = [],
}: {
  children: React.ReactNode;
  // Cache entries the server already has, so the first render needs no
  // request to fetch them.
  initialData?: [queryKey: readonly unknown[], data: unknown][];
}) => {
  const [queryClient] = useState(() => {
    const client = new QueryClient({});
    for (const [key, data] of initialData) client.setQueryData(key, data);
    return client;
  });
  return (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  );
};
