import { MockedProvider } from '@apollo/client/testing/react';
import type { MockLink } from '@apollo/client/testing';
import { ChakraProvider } from '@chakra-ui/react';
import { render, type RenderResult } from '@testing-library/react';
import type { ReactElement } from 'react';
import { system } from '@/theme/system';

/** Renders with Chakra and a mocked GraphQL server answering only the given operations. */
export function renderWithProviders(ui: ReactElement, mocks: MockLink.MockedResponse[] = []): RenderResult {
  return render(
    <ChakraProvider value={system}>
      <MockedProvider mocks={mocks}>{ui}</MockedProvider>
    </ChakraProvider>,
  );
}
