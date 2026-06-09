import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";

const DEV_PORTS: Record<string, number> = {
  development: 5173,
  "web-demo": 5173,
  trial: 5174,
  full: 5175,
  pages: 5173,
};

const PREVIEW_PORTS: Record<string, number> = {
  "web-demo": 4173,
  trial: 4174,
  full: 4175,
  pages: 4173,
};

const GH_PAGES_BASE = "/g-creater/";

export default defineConfig(({ mode }) => {
  const isWebDemo = mode === "web-demo";
  const isPages = mode === "pages";
  const isGhPages = process.env.GITHUB_PAGES === "true" || isPages;
  // GitHub Pages: no service worker (stale SW + hashed assets = black screen)
  const enablePwa = isWebDemo && !isPages;
  const base = isGhPages ? GH_PAGES_BASE : "/";
  const devPort = DEV_PORTS[mode] ?? 5173;
  const previewPort = PREVIEW_PORTS[mode] ?? 4173;

  return {
    base,
    plugins: [
      react(),
      ...(isPages
        ? [
            {
              name: "gh-pages-sw-cleanup",
              transformIndexHtml(html: string) {
                const cleanup = `<script>
(function(){if(!("serviceWorker"in navigator))return;
navigator.serviceWorker.getRegistrations().then(function(rs){rs.forEach(function(r){r.unregister()})});
if(window.caches){caches.keys().then(function(ks){ks.forEach(function(k){caches.delete(k)})})}})();
</script>`;
                return html.replace("<head>", `<head>${cleanup}`);
              },
            },
          ]
        : []),
      ...(enablePwa
        ? [
            VitePWA({
              registerType: "autoUpdate",
              includeAssets: ["g-creater-icon.png", "logo_moji.png"],
              manifest: {
                name: isGhPages && !isWebDemo
                  ? "G.creater — Pixel Art Editor"
                  : "G.creater — Pixel Art Editor (Demo)",
                short_name: isGhPages && !isWebDemo ? "G.creater" : "G.creater Demo",
                description:
                  "Browser pixel art editor with layers, animation, and export.",
                theme_color: "#0e1014",
                background_color: "#0e1014",
                display: "standalone",
                start_url: base,
                icons: [
                  {
                    src: `${base}g-creater-icon.png`,
                    sizes: "192x192",
                    type: "image/png",
                  },
                  {
                    src: `${base}g-creater-icon.png`,
                    sizes: "512x512",
                    type: "image/png",
                  },
                ],
              },
              workbox: {
                globPatterns: ["**/*.{js,css,html,ico,png,svg,woff2}"],
                maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
              },
            }),
          ]
        : []),
    ],
    server: {
      port: devPort,
      strictPort: true,
    },
    preview: {
      port: previewPort,
      strictPort: true,
    },
  };
});
