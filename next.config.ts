import type { NextConfig } from 'next';

/**
 * Where the backend runs. The browser calls /graphql on this app, and Next forwards it there.
 * Read when the app is built: set API_URL for `yarn build`, not only for `yarn start`.
 */
const apiUrl = process.env.API_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // A separate build folder (e.g. NEXT_DIST_DIR=.next-e2e) lets a test build run beside `yarn dev` without
  // rewriting the files the dev server is using.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  async rewrites() {
    return [{ source: '/graphql', destination: `${apiUrl}/graphql` }];
  },
};

export default nextConfig;
