---
name: Api-server esbuild
description: The api-server build.mjs must use packages:"external" to avoid pino-pretty worker thread path breaking at runtime.
---

When bundling the Express api-server with esbuild, set `packages: "external"` in the build config. This leaves all node_modules as external and loads them at runtime from the local `node_modules/`.

**Why:** pino-pretty spawns a worker thread using a file path baked into its source. When bundled into a single file, that relative path (`dist/lib/worker.js`) no longer exists, causing a `MODULE_NOT_FOUND` crash on startup.

**How to apply:** Always use `packages: "external"` in `artifacts/api-server/build.mjs`. The `alias` block for `@workspace/db` and `@workspace/api-zod` still resolves workspace libs from source (inline them into the bundle), so those aliases are still needed.
