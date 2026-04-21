import { defineConfig } from "cypress";

export default defineConfig({
  allowCypressEnv: false,

  e2e: {
          baseUrl: 'http://localhost:3001',
    setupNodeEvents(on, config) {

        return config;
    },
  },
});
