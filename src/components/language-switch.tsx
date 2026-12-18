'use client';

import { SegmentedControl } from '@/components/form/fields';
import { LANGUAGES, setLanguage, useLanguage, useT, type Language } from '@/lib/i18n/i18n';

const SHORT: Record<Language, string> = { en: 'EN', sw: 'SW' };

/** EN | SW, in the top bar and on the login page. The choice is kept on this device. */
export function LanguageSwitch() {
  const language = useLanguage();
  const t = useT();
  return (
    <SegmentedControl
      label={t('lang.label')}
      value={language}
      options={LANGUAGES.map((value) => ({ value, label: SHORT[value], title: t(`lang.${value}`) }))}
      onChange={setLanguage}
    />
  );
}
