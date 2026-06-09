# Product tiers (Pattern A)

**今月のテスト**: [TESTING.md](./TESTING.md) — `start-test-both.bat` または `npm run dev:web-demo` / `dev:trial`。

**公開サイト**: https://tatsumaru2016.github.io/g-creater/ — 当面は **フル版相当**（`build:pages` / `.env.pages`）。後日 Webデモ制限版に切り替え可能。

## Builds

| Script | Tier | Use |
|--------|------|-----|
| `npm run dev:web-demo` | webDemo | Official browser demo |
| `npm run dev:trial` | trial | Desktop trial (feature limits) |
| `npm run dev:full` | full | Desktop full (license mock) |
| `npm run build:web-demo` | webDemo | Deploy to static hosting |
| `npm run build:trial` | trial | Trial installer frontend |
| `npm run build:full` | full | Full installer frontend |

## Trial limits (feature-based, no expiry)

- Canvas max 128×128 (web demo: 32×32 only)
- Frames max 48 (web demo: 4)
- Layers max 8 (web demo: 1)
- No all-tags ZIP export
- Folder import max 60 files (web demo: disabled)
- Save / export / open: enabled on trial & full

## Suspended features (all tiers)

Configured in `src/lib/productTier.ts` → `SUSPENDED_FEATURES`.

## Full license (mock)

Keys: `GCREAT-FULL-DEV`, `GCREAT-FULL-0000-XXXX`, or pattern `GCREAT-FULL-AAAA-BBBB`.

Dev: `.env.full` sets `VITE_SKIP_LICENSE=true`.

## Desktop (Tauri)

```bash
npm install
npm run tauri:build:trial
npm run tauri:build:full
```

Trial download URL for web demo: set `VITE_TRIAL_DOWNLOAD_URL` in `.env.web-demo`.
