import { describe, expect, it, vi } from 'vitest';
import { translatorFor } from '../i18n/i18n';
import { designFileProblem, uploadDesign, uploadedKind, type SignedUpload } from '../upload';

const SIGNED: SignedUpload = {
  uploadUrl: 'https://api.cloudinary.com/v1_1/pimp-shop/auto/upload',
  apiKey: '123456789',
  timestamp: 1_797_501_600,
  folder: 'pimp/designs',
  allowedFormats: 'jpg,jpeg,png,webp,pdf',
  signature: 'abc123',
  maxBytes: 10_485_760,
};

const file = (type: string, size = 1_000) => new File([new Uint8Array(size)], 'design', { type });

const t = translatorFor('en');

describe('designFileProblem', () => {
  it('takes pictures and PDFs up to the size limit', () => {
    expect(designFileProblem(t, file('image/png'), 10_485_760)).toBeNull();
    expect(designFileProblem(t, file('application/pdf'), 10_485_760)).toBeNull();
    expect(designFileProblem(t, file('image/gif'), 10_485_760)).toBe('Pick a picture (JPG, PNG, WebP) or a PDF.');
    expect(designFileProblem(t, file('image/png', 2_000), 1_048_576 / 1_000)).toBe('The file is too big: at most 0 MB.');
  });
});

describe('uploadDesign', () => {
  it('sends the file with the signed fields and returns the https address', async () => {
    const send = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
      const form = init?.body as FormData;
      expect(Object.fromEntries([...form.entries()].filter(([key]) => key !== 'file'))).toEqual({
        api_key: '123456789',
        timestamp: '1797501600',
        folder: 'pimp/designs',
        allowed_formats: 'jpg,jpeg,png,webp,pdf',
        signature: 'abc123',
      });
      return new Response(JSON.stringify({ secure_url: 'https://res.cloudinary.com/pimp-shop/image/upload/v1/pimp/designs/a.png' }));
    });
    await expect(uploadDesign(file('image/png'), SIGNED, send)).resolves.toBe(
      'https://res.cloudinary.com/pimp-shop/image/upload/v1/pimp/designs/a.png',
    );
    expect(send).toHaveBeenCalledWith(SIGNED.uploadUrl, expect.objectContaining({ method: 'POST' }));
  });

  it('fails clearly when Cloudinary refuses the file', async () => {
    const send = vi.fn(async () => new Response(JSON.stringify({ error: { message: 'Invalid signature' } }), { status: 401 }));
    await expect(uploadDesign(file('image/png'), SIGNED, send)).rejects.toThrow('The upload did not go through. Try again, or paste a link.');
  });
});

describe('uploadedKind', () => {
  it('previews uploaded pictures, links uploaded PDFs, and leaves other links alone', () => {
    expect(uploadedKind('https://res.cloudinary.com/x/image/upload/a.png')).toBe('picture');
    expect(uploadedKind('https://res.cloudinary.com/x/image/upload/a.pdf')).toBe('pdf');
    expect(uploadedKind('https://drive.google.com/file/d/abc')).toBeNull();
  });
});
