import type { Role } from '@/gql/graphql';

export const ROLES = ['OWNER', 'MANAGER', 'CASHIER', 'PRINT_OPERATOR'] as const satisfies readonly Role[];

