---
name: Vite workspace aliases
description: Composite libs with emitDeclarationOnly:true need Vite resolve.alias entries pointing to their TypeScript source files.
---

Workspace libs under `lib/` use `emitDeclarationOnly: true` in their tsconfig — they emit only `.d.ts` files, not `.js`. When Vite tries to resolve `@workspace/api-client-react` via the package's `exports` field (which points to `./dist/index.js`), the file doesn't exist.

**Why:** tsc composite + emitDeclarationOnly is for type-checking only; Vite needs importable JS or TS source.

**How to apply:** In `artifacts/<slug>/vite.config.ts`, add resolve aliases mapping workspace lib names to their TypeScript source entry points:

```ts
"@workspace/api-client-react": path.resolve(import.meta.dirname, "../../lib/api-client-react/src/index.ts"),
"@workspace/api-zod": path.resolve(import.meta.dirname, "../../lib/api-zod/src/index.ts"),
```

Vite natively handles `.ts` imports and resolves `.js` extension imports to `.ts` files automatically.
