import { screen, within } from '@testing-library/react';
import type { UserEvent } from '@testing-library/user-event';

/** Opens the dropdown named `label` (inside `scope` when given) and picks the choice named `choice`. */
export async function choose(u: UserEvent, label: string, choice: string | RegExp, scope?: HTMLElement): Promise<void> {
  const box = scope ? within(scope) : screen;
  const trigger = await box.findByRole('combobox', { name: label });
  await u.click(trigger);
  // Only the list this dropdown opened: closed ones (e.g. other colour rows) keep their options in the page.
  const listId = trigger.getAttribute('aria-controls');
  const list = listId ? document.getElementById(listId) : null;
  await u.click(await (list ? within(list) : screen).findByRole('option', { name: choice }));
}
