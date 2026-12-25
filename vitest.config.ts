import { defineConfig, mergeConfig } from 'vitest/config';
import vite from './vite.config.ts';

export default defineConfig((env) => mergeConfig(vite(env), {
  // More than 8 at once only slow each other and everybody else down.
  // Nothing takes that long. On a busy machine 5 seconds are over although nothing is wrong.
  test: { dir: 'tests/unit', testTimeout: 30_000, hookTimeout: 30_000, maxWorkers: 8 },
}));
