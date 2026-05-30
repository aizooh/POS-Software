---
name: Catalog setup
description: All packages referenced as "catalog:" in any workspace package.json must have an entry in pnpm-workspace.yaml catalog, with a valid published version.
---

Every `"catalog:"` reference in a workspace `package.json` must have a matching entry in `pnpm-workspace.yaml`'s `catalog:` block. If the entry is missing, `pnpm install` fails with `ERR_PNPM_CATALOG_ENTRY_NOT_FOUND_FOR_SPEC`.

**Why:** pnpm resolves catalog entries at install time; a missing entry is a hard error, not a warning.

**How to apply:** Before running pnpm install, grep for all `"catalog:"` values across workspace `package.json` files and confirm each has a catalog entry with a real published version. Use `pnpm view <pkg> dist-tags` to get the latest version if unsure.

Known versions that worked in this project:
- @tailwindcss/vite: ^4.2.1
- @types/node: ^22.0.0
- @types/react: ^19.2.0
- @types/react-dom: ^19.2.0
- @replit/vite-plugin-cartographer: ^0.5.5
- @replit/vite-plugin-dev-banner: ^0.1.2
- @replit/vite-plugin-runtime-error-modal: ^0.0.3
- class-variance-authority: ^0.7.0
- clsx: ^2.1.1
- framer-motion: ^12.0.0
- tailwind-merge: ^3.5.0
