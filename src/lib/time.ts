/** The shop is in Tanzania: every date and time on screen is shown in its time zone. */
export const SHOP_TIME_ZONE = 'Africa/Dar_es_Salaam';

const timeFormat = new Intl.DateTimeFormat('en-GB', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: SHOP_TIME_ZONE,
});

/** Shop time (Tanzania), e.g. "16 Dec 2026, 21:15". */
export function formatTime(iso: string): string {
  return timeFormat.format(new Date(iso));
}
