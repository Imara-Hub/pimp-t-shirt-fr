import type { CodegenConfig } from '@graphql-codegen/cli';

/** Reads the backend's schema files from the sibling repo, so queries are checked against the real API. */
const config: CodegenConfig = {
  overwrite: true,
  schema: ['../pimp-be/src/graphql/schema.graphql', '../pimp-be/src/modules/*/schema.graphql'],
  documents: ['src/**/*.{ts,tsx}', '!src/gql/**'],
  ignoreNoDocuments: true,
  generates: {
    'src/gql/': {
      preset: 'client',
      // Fragments only share field lists here; components read query results directly.
      presetConfig: { fragmentMasking: false },
      config: {
        useTypeImports: true,
        enumsAsTypes: true,
        scalars: { DateTime: 'string', Money: 'number' },
      },
    },
  },
};

export default config;
