import * as esbuild from "esbuild";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

await esbuild.build({
  entryPoints: ["src/index.ts"],
  bundle: true,
  platform: "node",
  target: "node20",
  format: "esm",
  outfile: "dist/index.mjs",
  packages: "external",
  alias: {
    "@workspace/db": path.resolve(__dirname, "../../lib/db/src/index.ts"),
    "@workspace/api-zod": path.resolve(__dirname, "../../lib/api-zod/src/index.ts"),
  },
  banner: {
    js: `
import { createRequire as __bannerCrReq } from 'node:module';
import __bannerPath from 'node:path';
import __bannerUrl from 'node:url';
const require = __bannerCrReq(import.meta.url);
const __filename = __bannerUrl.fileURLToPath(import.meta.url);
const __dirname = __bannerPath.dirname(__filename);
    `.trim(),
  },
});

console.log("Build complete: dist/index.mjs");
