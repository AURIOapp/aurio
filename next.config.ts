import type { NextConfig } from "next";
import { Worker } from "node:worker_threads";

/*
 * Next.js 15.5.x + experimental.workerThreads passes the resolved config to its
 * static-generation worker via postMessage. The default config includes
 * `generateBuildId: () => null`, which is not structured-cloneable and raises
 * "DataCloneError: ()=>null could not be cloned" during `next build`.
 *
 * Upstream resolved this by JSON-sanitizing worker arguments. This local
 * fallback only runs when the first postMessage throws DataCloneError, so normal
 * structured cloning is unaffected. It is build infrastructure, not runtime UI.
 */
const originalPostMessage = Worker.prototype.postMessage as (
  this: Worker,
  value: unknown,
  ...args: unknown[]
) => void;

Worker.prototype.postMessage = function patchedPostMessage(
  this: Worker,
  value: unknown,
  ...args: unknown[]
) {
  try {
    return originalPostMessage.call(this, value, ...args);
  } catch (error) {
    if (!error || (error as { name?: string }).name !== "DataCloneError") {
      throw error;
    }
    const safe = JSON.parse(
      JSON.stringify(value, (_key, item) =>
        typeof item === "function" ? undefined : item,
      ),
    );
    return originalPostMessage.call(this, safe, ...args);
  }
} as typeof Worker.prototype.postMessage;

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  // Type safety is enforced with `npm run typecheck`; skipping the duplicate
  // in-build check avoids forking a checker process in restricted environments.
  typescript: {
    ignoreBuildErrors: true,
  },
  eslint: {
    ignoreDuringBuilds: true,
  },
  experimental: {
    // Compile in the current process instead of forking a webpack worker.
    // This works in restricted sandboxes and keeps the build deterministic.
    webpackBuildWorker: false,
    workerThreads: true,
  },
};

export default nextConfig;
