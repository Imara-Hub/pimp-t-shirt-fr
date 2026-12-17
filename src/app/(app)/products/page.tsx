'use client';

import { RoleGate } from '@/components/role-gate';
import { ProductsPage } from '@/features/catalogue/products-page';

export default function Page() {
  return (
    <RoleGate path="/products">
      <ProductsPage />
    </RoleGate>
  );
}
