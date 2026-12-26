import { defineConfig } from 'vitest/config';

// Talks to real GitHub. Needs GH_TOKEN; see scripts/github.integration.test.ts.
export default defineConfig({
  test: { include: ['scripts/**/*.integration.test.ts'], environment: 'node', testTimeout: 60_000 },
});
