import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '@/test/render';
import { DesignUpload, SignUploadDocument, UploadsEnabledDocument } from '../design-upload';

const enabledMock = (enabled: boolean) => ({ request: { query: UploadsEnabledDocument }, result: { data: { uploadsEnabled: enabled } } });
const URL = 'https://res.cloudinary.com/pimp-shop/image/upload/v1/pimp/designs/logo.png';

afterEach(() => vi.unstubAllGlobals());

/** Keeps the address the way the order form does. */
function Host() {
  const [url, setUrl] = useState('');
  return <DesignUpload url={url} onUploaded={setUrl} />;
}

describe('DesignUpload', () => {
  it('uploads a picture and shows it', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ secure_url: URL }))));
    renderWithProviders(<Host />, [
      enabledMock(true),
      {
        request: { query: SignUploadDocument },
        result: {
          data: {
            signUpload: {
              __typename: 'SignedUpload',
              uploadUrl: 'https://api.cloudinary.com/v1_1/pimp-shop/auto/upload',
              apiKey: '123',
              timestamp: 1,
              folder: 'pimp/designs',
              allowedFormats: 'jpg,jpeg,png,webp,pdf',
              signature: 'sig',
              maxBytes: 10_485_760,
            },
          },
        },
      },
    ]);
    await screen.findByRole('button', { name: 'Upload design' });
    await userEvent.setup().upload(screen.getByLabelText('Design file'), new File(['png'], 'logo.png', { type: 'image/png' }));
    expect((await screen.findByAltText("The customer's design")).getAttribute('src')).toBe(URL);
  });

  it('is hidden when uploads are not set up', async () => {
    renderWithProviders(<DesignUpload url="" onUploaded={vi.fn()} />, [enabledMock(false)]);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Upload design' })).toBeNull());
  });
});
