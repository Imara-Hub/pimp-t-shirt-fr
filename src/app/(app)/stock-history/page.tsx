'use client';

import { RoleGate } from '@/components/role-gate';
import { StockHistoryPage } from '@/features/stock/stock-history-page';

export default function Page() {
  return (
    <RoleGate path="/stock-history">
      <StockHistoryPage />
    </RoleGate>
  );
}
