import type { NextConfig } from 'next';

/**
 * Where the backend runs. The browser calls /graphql on this app, and Next forwards it there.
 * Read when the app is built: set API_URL for `yarn build`, not only for `yarn start`.
 */
// `||`, not `??`: an empty value (e.g. `API_URL=` copied from .env.example) means "not set".
const apiUrl = process.env.API_URL || 'http://localhost:5000';

/** Names this build, so the service worker of a new build replaces the old one (see AppUpdater). */
const buildId = process.env.BUILD_ID || new Date().toISOString();

const nextConfig: NextConfig = {
  reactStrictMode: true,
  env: { NEXT_PUBLIC_BUILD_ID: buildId },
  // A separate build folder (e.g. NEXT_DIST_DIR=.next-e2e) lets a test build run beside `yarn dev` without
  // rewriting the files the dev server is using.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  // The access link carries its key in the address: never print it in the server log.
  logging: { incomingRequests: { ignore: [/[?&]key=/] } },
  async rewrites() {
    return [{ source: '/graphql', destination: `${apiUrl}/graphql` }];
  },
};

export default nextConfig;
