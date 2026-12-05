# 05: Static Export Verification, CORS Alignment & Legacy Sample Cleanup

**What to build:** Final cross-screen integration verification, alignment of environment/CORS configuration between `med-ui` and `med-api`, and cleanup of unused `@shadcn/dashboard-01` template sample files once all routes (`/login`, `/dashboard`, `/tenders`, `/retail-warehouse`, `/main-warehouse`) are implemented. Confirms that Next.js `output: 'export'` generates clean static HTML/JS/CSS assets for every route, unused sample widgets/data do not bloat the exported bundle, and cross-origin local/Cloudflare configuration allows authenticated `Bearer` calls from `med-ui` to `med-api`.

**Blocked by:** 01 (`01: Auth Foundation`), 02 (`02: Screen 4`), 03 (`03: Screen 2`), 04 (`04: Screen 3`)

**Status:** ready-for-agent

- [ ] Remove unused `@shadcn/dashboard-01` sample placeholder data and unused demo chart/table/card components once replaced by `/dashboard` shell and business screens so they do not bloat static builds or trigger unused imports.
- [ ] Document and align `med-ui/.env.example` (`NEXT_PUBLIC_API_BASE_URL`, `NEXT_PUBLIC_GOOGLE_CLIENT_ID`) and update `med-api` default/documented `CORS_ORIGINS` (`wrangler.jsonc` / `.env.example`) to include concurrent local dev ports (e.g. `http://localhost:3000` and `http://localhost:3001`) plus production guidance.
- [ ] Audit `vercel-react-best-practices` compliance across the completed `med-ui` routes (confirming `write-excel-file/browser` stays code-split/lazy-loaded, `lucide-react` uses standard Next-optimizable imports, zero inline child components, and zero SSR/hydration flicker on `AuthGate`).
- [ ] Run the full `med-ui` verification suite (`npm test`, `npm run lint`, `npm run typecheck`, `npm run build`) and verify static output files exist for `/`, `/login`, `/dashboard`, `/tenders`, `/retail-warehouse`, and `/main-warehouse`, alongside `med-api` regression tests if `wrangler.jsonc`/config defaults changed.
