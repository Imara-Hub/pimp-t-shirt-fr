import type { SignUploadMutation } from '@/gql/graphql';
import type { Translate } from '@/lib/i18n/i18n';

export type SignedUpload = SignUploadMutation['signUpload'];

/** The file types the shop accepts for designs; Cloudinary also checks them. */
export const DESIGN_ACCEPT = 'image/jpeg,image/png,image/webp,application/pdf';

/** Why this file cannot be uploaded, or null. */
export function designFileProblem(t: Translate, file: File, maxBytes: number): string | null {
  if (!DESIGN_ACCEPT.split(',').includes(file.type)) return t('upload.wrongType');
  if (file.size > maxBytes) return t('upload.tooBig', { mb: Math.round(maxBytes / 1024 / 1024) });
  return null;
}

/** Sends the file straight to Cloudinary with the server's signature and returns its https address. */
export async function uploadDesign(file: File, signed: SignedUpload, send: typeof fetch = fetch): Promise<string> {
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', signed.apiKey);
  form.append('timestamp', String(signed.timestamp));
  form.append('folder', signed.folder);
  form.append('allowed_formats', signed.allowedFormats);
  form.append('signature', signed.signature);
  const response = await send(signed.uploadUrl, { method: 'POST', body: form });
  const body: unknown = await response.json().catch(() => null);
  const url = typeof body === 'object' && body !== null && 'secure_url' in body ? body.secure_url : null;
  if (!response.ok || typeof url !== 'string') throw new Error('The upload did not go through. Try again, or paste a link.');
  return url;
}

/** How to show an uploaded design: a picture preview, a PDF link, or nothing for a pasted link to another site. */
export function uploadedKind(url: string): 'picture' | 'pdf' | null {
  if (!url.startsWith('https://res.cloudinary.com/')) return null;
  return /\.pdf($|\?)/i.test(url) ? 'pdf' : 'picture';
}
