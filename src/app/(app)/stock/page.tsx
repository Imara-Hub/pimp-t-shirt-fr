'use client';

import { RoleGate } from '@/components/role-gate';
import { StockPage } from '@/features/stock/stock-page';

export default function Page() {
  return (
    <RoleGate path="/stock">
      <StockPage />
    </RoleGate>
  );
}
