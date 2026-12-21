'use client';

import { useMutation, useQuery } from '@apollo/client/react';
import { Button, HStack, Image, Link, Stack, Text } from '@chakra-ui/react';
import { Upload } from 'lucide-react';
import { useRef, useState } from 'react';
import { graphql } from '@/gql';
import { readGraphQLError } from '@/lib/graphql/errors';
import { useMessage, useT } from '@/lib/i18n/i18n';
import { DESIGN_ACCEPT, designFileProblem, uploadDesign, uploadedKind } from '@/lib/upload';

export const UploadsEnabledDocument = graphql(`
  query UploadsEnabled {
    uploadsEnabled
  }
`);

export const SignUploadDocument = graphql(`
  mutation SignUpload {
    signUpload {
      uploadUrl
      apiKey
      timestamp
      folder
      allowedFormats
      signature
      maxBytes
    }
  }
`);

/**
 * "Upload design": sends a picture or PDF to Cloudinary and hands back its address. Hidden when the server has no
 * Cloudinary settings, so the link field is the only way then. Shows a preview of what is attached.
 */
export function DesignUpload({ url, onUploaded }: { url: string; onUploaded: (url: string) => void }) {
  const enabled = useQuery(UploadsEnabledDocument).data?.uploadsEnabled ?? false;
  const [sign] = useMutation(SignUploadDocument);
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const t = useT();
  const translated = useMessage();
  const [error, setError] = useState<string | null>(null);
  const kind = uploadedKind(url);

  async function upload(file: File) {
    setError(null);
    setBusy(true);
    setError(await attach(file));
    setBusy(false);
  }

  /** Uploads the file and passes its address on; returns why it failed, or null. */
  async function attach(file: File): Promise<string | null> {
    let signed;
    try {
      signed = (await sign()).data?.signUpload;
    } catch (failure) {
      return readGraphQLError(failure).message;
    }
    if (!signed) return t('upload.notStarted');
    const problem = designFileProblem(t, file, signed.maxBytes);
    if (problem) return problem;
    try {
      onUploaded(await uploadDesign(file, signed));
      return null;
    } catch {
      return t('upload.failed');
    }
  }

  return (
    <Stack gap="2">
      {enabled && (
        <HStack>
          <input
            ref={input}
            type="file"
            accept={DESIGN_ACCEPT}
            hidden
            aria-label={t('upload.file')}
            onChange={(event) => {
              const file = event.target.files?.[0];
              event.target.value = '';
              if (file) void upload(file);
            }}
          />
          <Button variant="outline" size="sm" loading={busy} onClick={() => input.current?.click()}>
            <Upload />
            {t('upload.button')}
          </Button>
        </HStack>
      )}
      {error && (
        <Text fontSize="sm" color="red.fg">
          {translated(error)}
        </Text>
      )}
      {kind === 'picture' && <Image src={url} alt={t('upload.picture')} maxHeight="32" width="fit-content" borderRadius="md" />}
      {kind === 'pdf' && (
        <Link href={url} target="_blank" rel="noreferrer" color="brand.fg" fontSize="sm">
          {t('upload.pdf')}
        </Link>
      )}
    </Stack>
  );
}
