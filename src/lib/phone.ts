/** "+255712345678" → "+255 712 345 678". */
export function formatPhone(phone: string): string {
  const match = /^\+255(\d{3})(\d{3})(\d{3})$/.exec(phone);
  return match ? `+255 ${match[1]} ${match[2]} ${match[3]}` : phone;
}

/** A stored number as typed after the fixed +255 box: "+255712345678" → "712345678". */
export function localPhone(phone: string): string {
  return phone.replace(/^\+255/, '');
}

/**
 * What was typed or pasted into the phone box, as the digits after +255: spaces and dashes dropped, and a leading
 * 0, 255 or +255 taken off ("0712 345 678" → "712345678"). At most 9 digits, the length of a Tanzanian number.
 */
export function phoneDigits(typed: string): string {
  const digits = typed.replace(/\D/g, '');
  // A local number never starts with 2, so a leading 255 is always the country code.
  return digits.replace(/^255/, '').replace(/^0/, '').slice(0, 9);
}

/** Digits shown in the usual groups as they are typed: "712345678" → "712 345 678". */
export function groupPhone(digits: string): string {
  return [digits.slice(0, 3), digits.slice(3, 6), digits.slice(6)].filter(Boolean).join(' ');
}
