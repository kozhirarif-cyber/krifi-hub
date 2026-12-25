import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

// Relative base: the built app works from any folder, such as /krifi-hub/app/.
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { port: 5183, strictPort: true },
  test: { include: ['src/**/*.test.ts'], environment: 'node' },
});
