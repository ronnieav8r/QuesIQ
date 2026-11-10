# Interview local dependency security checkpoint

## 2026-11-10 exposure review

The current `npm audit --omit=dev --json` still reports 15 affected package entries (7 low, 5 moderate, 3 high, 0 critical). They trace to five underlying advisories, rather than 15 independent flaws. The ignored capture is `.codex-local/npm-audit-2026-11-10.json`. This review maps installed paths and plausible execution contexts; it is not a release security acceptance.

| Advisory path | Current context and assessment |
| --- | --- |
| `expo-router@57.0.30` → `query-string@7.1.3` → `decode-uri-component@0.2.2` (3 high entries) | Expo Router's navigation code calls `queryString.parse` for route query data, so an untrusted app link may reach the vulnerable decoder. The [exponential](https://github.com/advisories/GHSA-vcc3-ghjq-m6fr) and [quadratic](https://github.com/advisories/GHSA-qr28-fpjm-wq7f) denial-of-service advisories remain relevant to native availability. No direct Interview server import of these packages was found in `src/`; that source check does not prove a production bundle is free of them. No malformed-link attack or device impact was tested. |
| `@expo/fingerprint` → `glob` / `minimatch` (5 moderate entries through Expo/config plugins) | The installed vulnerable copies are under `node_modules/@expo/fingerprint/`, used for local/native fingerprint and build work. The [glob](https://github.com/advisories/GHSA-3g3m-2fjr-6pw4) and [minimatch](https://github.com/advisories/GHSA-g3hv-75wg-m249) advisories require particular cancellation or attacker-controlled pattern conditions. No Interview user-input path to these tools was found; build-tool exposure still needs review before release. |
| `expo-router` → `@testing-library/react-native` → `jest` → `jest-config` → `deepmerge` (7 low entries) | `npm ls --omit=dev` confirms this test/config dependency is inherited through Expo Router despite the app also declaring Jest as a dev dependency. The [deepmerge advisory](https://github.com/advisories/GHSA-gcqx-w48m-w2h4) concerns prototype poisoning of returned objects. No learner-request execution path was found in the source review; it remains an installed dependency and has no patched release listed by the advisory. |

`npm audit` proposes major Expo Router 58 or older Expo/config-plugin/Jest versions, not a compatible SDK 57 patch. `query-string@7.1.3` requires `decode-uri-component@^0.2.2`; overriding it to patched `0.5.1` would cross multiple `0.x` breaking changes, including the package's CommonJS-to-ESM change and `+` decoding behavior. Do not force that override without an isolated compatibility migration and full native routing checks. The next security work is to evaluate the supported SDK/Router upgrade path in isolation, including deep links, Android build, six Maestro flows, iOS export, and the Interview browser/service gate.

Original patch checkpoint: 2026-11-06. Scope: the local `QuesIQ-dev` dependency tree used by the Interview API and native app. The patch record below is a dependency update and local regression record, not a production deployment; the November 10 section above adds initial exposure-path review.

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
