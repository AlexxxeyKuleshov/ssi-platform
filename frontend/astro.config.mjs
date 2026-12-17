import { defineConfig } from "astro/config";
export default defineConfig({
  site: "https://ssi-platform-vert.vercel.app",
  build: { format: "file", inlineStylesheets: "always" },
  devToolbar: { enabled: false },
});
