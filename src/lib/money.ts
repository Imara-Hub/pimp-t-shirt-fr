const amountFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

/** 15000 → "15,000". */
export function formatAmount(amount: number): string {
  return amountFormat.format(amount);
}

/** 15000 → "TZS 15,000". */
export function formatMoney(amount: number): string {
  return `TZS ${formatAmount(amount)}`;
}

/** What was typed in a money box, as digits only without leading zeros: "1,500x" → "1500". */
export function moneyDigits(text: string): string {
  return text.replace(/\D/g, '').replace(/^0+(?=\d)/, '');
}
