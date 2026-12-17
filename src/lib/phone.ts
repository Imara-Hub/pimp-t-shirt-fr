/** "+255712345678" → "+255 712 345 678". */
export function formatPhone(phone: string): string {
  const match = /^\+255(\d{3})(\d{3})(\d{3})$/.exec(phone);
  return match ? `+255 ${match[1]} ${match[2]} ${match[3]}` : phone;
}

/** A stored number as typed after the fixed +255 box: "+255712345678" → "712345678". */
export function localPhone(phone: string): string {
  return phone.replace(/^\+255/, '');
}
