# Interview local dependency security checkpoint

Date: 2026-11-06. Scope: the local `QuesIQ-dev` dependency tree used by the Interview API and native app. This is a dependency update and local regression record, not an exposure assessment or production deployment.

## Patched locally

| Package | Before | After | Reason |
| --- | --- | --- | --- |
| `next` / `eslint-config-next` | 16.2.6 / 16.2.6 | 16.4.5 / 16.4.5 | Keep the web server and lint config aligned; remove currently reported Next advisories. |
| `next-auth` / `@auth/core` / `@auth/drizzle-adapter` | 5.0.0-beta.31 / 0.41.2 / 1.11.2 | 5.0.0-beta.32 / 0.41.3 / 1.11.3 | Patch the reported Auth.js security findings, including the [configuration-error fail-open advisory](https://github.com/advisories/GHSA-8fpg-xm3f-6cx3). |
| `zod` | 4.4.3 | 4.6.7 | Patch the [unbounded array-validation resource-consumption advisory](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5). |
| `brace-expansion` / `js-yaml` | 1.1.14 / 4.1.1 at root | 1.1.21 / 4.3.2 at root | Apply compatible lockfile fixes for reported transitive advisories. |

`npm audit --omit=dev --json` reported 25 findings before this follow-up (8 low, 5 moderate, 8 high, 4 critical) and 15 after it (7 low, 5 moderate, 3 high, 0 critical). The command's report is a package-tree signal; each remaining finding still needs path and actual-exposure review before a release decision. Ignored local audit captures: `.codex-local/npm-audit-prod-after-expo-patches.json` and `.codex-local/npm-audit-after-compatible-fixes.json`.

The three remaining high entries are one chain: `expo-router@57.0.30` → `query-string@7.1.3` → `decode-uri-component@0.2.2`. The [decoder advisory](https://github.com/advisories/GHSA-vcc3-ghjq-m6fr) describes excessive CPU from crafted URL input. npm proposes Expo Router 58.0.30 as its automatic fix; that is a major version outside this SDK 57 compatibility patch. Do not apply `npm audit fix --force` or override that chain without reviewing routing behavior and Expo SDK compatibility. The other 12 reported findings are seven low and five moderate; do not treat them as accepted merely because the full local gate passes.

## Verification and limits

- With the direct Next/Auth/Zod patches: mobile 26 suites/179 tests, mobile typecheck, full Interview static/services/browser gate with 46/46 Playwright journeys, and Next production build passed. Root lint passed after aligning `eslint-config-next`.
- With the additional compatible transitive lockfile fixes: Interview static readiness 41 pass/2 manual warnings/0 fail, root typecheck/lint, mobile 26 suites/179 tests, and Expo Doctor 21/21 passed. The full browser gate was not rerun after these transitive-only changes.
- `npm audit fix --omit=dev` exited nonzero because the Expo Router chain and other findings remain. It removed local dev packages during the command; `npm install` restored them before the final checks. Next-generated edits to `AGENTS.md` and `next-env.d.ts` were reverted after verification; the pre-existing onboarding edit was untouched.
- No production dependency, hosted service, paid provider call, native signed build, or user device was changed. Release security review and any SDK 58 migration remain open.
