'use client';

import { Button } from '@chakra-ui/react';
import { Check, Copy } from 'lucide-react';
import { useState } from 'react';

/** Copies `text`, then says Copied. Without a clipboard (plain http) the text stays on screen to copy by hand. */
export function CopyButton({ text, label, copiedLabel }: { text: string; label: string; copiedLabel: string }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      // No clipboard: the text is on screen to copy by hand.
    }
  }

  return (
    <Button variant="ghost" size="sm" flexShrink={0} onClick={copy} aria-label={label}>
      {copied ? <Check /> : <Copy />}
      {copied ? copiedLabel : label}
    </Button>
  );
}
