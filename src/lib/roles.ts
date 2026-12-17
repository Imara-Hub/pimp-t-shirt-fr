import type { Role } from '@/gql/graphql';

export const ROLES = ['OWNER', 'MANAGER', 'CASHIER', 'PRINT_OPERATOR'] as const satisfies readonly Role[];

export const ROLE_LABELS: Record<Role, string> = {
  OWNER: 'Owner',
  MANAGER: 'Manager',
  CASHIER: 'Cashier',
  PRINT_OPERATOR: 'Print operator',
};

export const ROLE_OPTIONS = ROLES.map((role) => ({ value: role, label: ROLE_LABELS[role] }));
