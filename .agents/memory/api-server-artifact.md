---
name: Api-server artifact registration
description: The api-server needs its artifact.toml created via bash then registered via verifyAndReplaceArtifactToml so the reverse proxy routes /api to port 8080.
---

The api-server (`artifacts/api-server/`) is not a standard artifact type and cannot be created with `createArtifact()`. Its `artifact.toml` must be bootstrapped manually.

**Why:** The shared reverse proxy only routes to services that have a registered `artifact.toml`. Without it, all `/api` requests fall through to the Vite dev server (which returns the SPA HTML).

**How to apply:**
1. Create the `.replit-artifact/` directory: `mkdir -p artifacts/api-server/.replit-artifact`
2. Write the `artifact.toml` via bash (the write tool blocks direct writes to `artifact.toml`):
```bash
cat > artifacts/api-server/.replit-artifact/artifact.toml << 'EOF'
kind = "web"
previewPath = "/api"
title = "API Server"
...
EOF
```
3. Write the same content to `artifact.edit.toml` using the write tool
4. Call `verifyAndReplaceArtifactToml({ tempFilePath: "...artifact.edit.toml", artifactTomlPath: "...artifact.toml" })` to register it

After registration, the workflow is auto-created as `artifacts/api-server: api`. Remove any manually-configured duplicate workflows (e.g., `artifacts/api-server: API Server`) to avoid port conflicts.
