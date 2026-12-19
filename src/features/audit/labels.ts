import type { Translate } from '@/lib/i18n/i18n';
import type { MessageKey } from '@/lib/i18n/en';
import { formatMoney } from '@/lib/money';
import { INVITE_KINDS } from '@/features/staff/invite-link';
import { ROLES } from '@/lib/roles';
import { PRODUCT_TYPES } from '@/lib/validation/catalogue';

/** The fields the activity list names; any other field shows as stored. */
const FIELDS = [
  'name',
  'phone',
  'role',
  'kind',
  'active',
  'pin',
  'type',
  'code',
  'price',
  'cost',
  'lowStockLevel',
  'designFee',
  'rushFee',
  'number',
  'total',
  'refunded',
  'sku',
  'quantity',
  'wasteCost',
] as const;

const MONEY_FIELDS = new Set(['price', 'cost', 'designFee', 'rushFee', 'total', 'refunded', 'wasteCost']);

export function fieldLabel(t: Translate, field: string): string {
  const known = FIELDS.find((candidate) => candidate === field);
  return known ? t(`audit.field.${known}` satisfies MessageKey) : field;
}

/** A stored change value as people read it: money as TZS, roles and types by name, true as Yes. */
export function displayValue(t: Translate, field: string, value: string | null | undefined): string {
  if (value == null) return '—';
  if (MONEY_FIELDS.has(field) && /^-?\d+$/.test(value)) return formatMoney(Number(value));
  const role = ROLES.find((r) => r === value);
  if (field === 'role' && role) return t(`role.${role}`);
  const type = PRODUCT_TYPES.find((candidate) => candidate === value);
  if (field === 'type' && type) return t(`productType.${type}`);
  const kind = INVITE_KINDS.find((candidate) => candidate === value);
  if (field === 'kind' && kind) return t(`invite.kind.${kind}`);
  if (value === 'true') return t('common.yes');
  if (value === 'false') return t('common.no');
  return value;
}

/** Who made a change: the backend writes SYSTEM for changes no one made (like a lock after wrong PINs). */
export function actorLabel(t: Translate, actorName: string): string {
  return actorName === 'SYSTEM' ? t('common.system') : actorName;
}
