import { defineConfig } from "orval";

export default defineConfig({
  api: {
    input: "./openapi.yaml",
    output: {
      mode: "tags-split",
      target: "../api-client-react/src/generated/api.ts",
      schemas: "../api-zod/src/generated/types",
      client: "react-query",
      httpClient: "fetch",
      override: {
        mutator: {
          path: "../api-client-react/src/custom-fetch.ts",
          name: "customFetch",
        },
      },
    },
  },
});
