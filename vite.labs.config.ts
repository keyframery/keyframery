import react from "@vitejs/plugin-react"
import path from "node:path"
import { defineConfig } from "vite"

/* The page `npx keyframery` serves: the guitar and the bridge to the MCP server. */
export default defineConfig({
  root: path.resolve(__dirname, "labs"),
  base: "./",
  publicDir: false,
  plugins: [react()],
  resolve: { alias: { "@": path.resolve(__dirname, "src") } },
  build: { outDir: path.resolve(__dirname, "packages/labs/dist/web"), emptyOutDir: true, chunkSizeWarningLimit: 2000 },
})
