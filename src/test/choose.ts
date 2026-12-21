import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/** Opens the dropdown named `label` (inside `scope` when given) and picks the choice named `choice`. */
export async function choose(u: UserEvent, label: string, choice: string | RegExp, scope?: HTMLElement): Promise<void> {
  const box = scope ? within(scope) : screen;
  await u.click(await box.findByRole('combobox', { name: label }));
  await u.click(await screen.findByRole('option', { name: choice }));
}
