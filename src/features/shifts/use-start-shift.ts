'use client';

import { useMutation } from '@apollo/client/react';
import { useEffect } from 'react';
import type { Role } from '@/gql/graphql';
import { takesPayment } from '@/lib/access';
import { MyShiftDocument, StartShiftDocument } from './documents';

/**
 * Starts the Cashier's day when the app opens: the server opens today's shift from 0 if it is not open yet, and
 * closes yesterday's if it was left open. Other roles have no shift.
 */
export function useStartShift(role: Role | undefined): void {
  const [start] = useMutation(StartShiftDocument, {
    update(cache, { data }) {
      if (data) cache.writeQuery({ query: MyShiftDocument, data: { myShift: data.startShift } });
    },
  });
  useEffect(() => {
    // If this fails (say the network is down), the first sale starts the shift on the server anyway.
    if (role && takesPayment(role)) start().catch(() => undefined);
  }, [role, start]);
}
