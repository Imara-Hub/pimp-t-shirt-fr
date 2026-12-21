'use client';

import { PageHeader } from '@/components/page-header';
import { ChangePinCard } from '@/features/auth/change-pin-card';
import { useT } from '@/lib/i18n/i18n';

/** Each person's own settings: for now, their PIN. */
export function SettingsPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('nav.settings')} description={t('settings.description')} />
      <ChangePinCard />
    </>
  );
}
