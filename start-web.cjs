const path = require("path");
async function main() {
  const vite = await import("vite");
  const vuePlugin = (await import("@vitejs/plugin-vue")).default;
  const server = await vite.createServer({
    root: path.resolve(__dirname, "apps/web"),
    plugins: [vuePlugin()],
    optimizeDeps: { force: true },
    server: {
      port: 5173,
      host: "0.0.0.0",
      proxy: { "/api": "http://localhost:3000" }
    }
  });
  await server.listen();
  server.printUrls();
  // Keep process alive
  await new Promise(() => {});
}
main().catch(err => { console.error(err); process.exit(1); });
