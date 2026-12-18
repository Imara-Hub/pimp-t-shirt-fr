'use client';

import { PageHeader } from '@/components/page-header';
import { useT } from '@/lib/i18n/i18n';
import { OpenShiftPanel, WithOpenShift } from './shift-parts';

export function MyShiftPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('nav.myShift')} description={t('myShift.description')} />
      <WithOpenShift>{(shift) => <OpenShiftPanel shift={shift} />}</WithOpenShift>
    </>
  );
}
