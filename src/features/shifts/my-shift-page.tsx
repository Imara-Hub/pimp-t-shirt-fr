'use client';

import { PageHeader } from '@/components/page-header';
import { OpenShiftPanel, WithOpenShift } from './shift-parts';

export function MyShiftPage() {
  return (
    <>
      <PageHeader title="My shift" description="Your time at the till: the cash you started with, what you took, and the count at the end." />
      <WithOpenShift>{(shift) => <OpenShiftPanel shift={shift} />}</WithOpenShift>
    </>
  );
}
