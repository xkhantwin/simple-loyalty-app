import { defineConfig } from "vite";
import { mockPlugin } from "./server/mock/plugin";
export default defineConfig(({ mode }) => ({
  server: {
    watch: { ignored: ["**/.local/**"] },
    fs: {
      deny: [
        "**/.local/**",
        "**/.git/**",
        "**/.env*",
        "**/*adminsdk*",
        "**/*.pem",
        "**/*.key",
        "**/.secrets/**",
      ],
    },
  },
  plugins: mode === "mock" ? [mockPlugin] : [],
}));
