# Security Summary

**Reviewed Files**: 24
**Issues Resolved**: 9

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Hidden Event Information Disclosure | `server/routes.ts` | 5513 | Team lookup accepted unauthenticated requests without checking whether the event was published or visible to the caller, allowing team and captain names on draft/hidden events to be probed. | Medium | Fixed | Added optional session parsing and enforced `events.status === 'published'` or observer access before querying teams, returning `404` otherwise. |
| Expensive Custom Regex Evaluation | `server/validation.ts` | 76 | Custom form field regex rules had no length or complexity limits and evaluated unbounded field values, risking event-loop stalls on catastrophic backtracking patterns. | High | Fixed | Added `isSafeRegexPattern` to reject nested quantifiers, backreferences, and oversized patterns, capped field values at 5,000 characters, and enforced validation on field create/update in `server/routes.ts`. |
| Unbounded City Coordinates & Names | `server/routes.ts` | 780 | Authenticated city resolution inserted arbitrary latitude/longitude values and oversized city names without finite range or length checks. | Low | Fixed | Added strict finite range checks (`lat` in `[-90, 90]`, `lng` in `[-180, 180]`) and a 100-character limit on city names before database insertion. |
| Weather Coordinate & Cache Bounds | `server/routes.ts` | 7102 | Live weather requests did not validate `lat`/`lng` bounds, and in-memory caches (`weatherCache`, `citySearchCache`, `responseCache`) had no maximum entry eviction cap. | Low | Fixed | Added coordinate validation returning `400` on out-of-range/non-finite parameters and added 500-entry eviction caps to all three caches. |
| Unvalidated Proxy IP Headers | `server/routes.ts` | 7181 | Geolocation IP extraction accepted raw header strings from `cf-connecting-ip`, `x-real-ip`, and `x-forwarded-for` without IP syntax validation before outbound lookup. | Low | Fixed | Added `node:net` `isIP()` verification inside `normalizeIp` so malformed or non-IP header values are discarded immediately. |
| Non-Constant-Time Verification Check | `server/routes.ts` | 1618 | Email verification tokens were compared using standard string inequality (`!==`), exposing verification timing differences. | Low | Fixed | Replaced direct string comparison with constant-time `safeTimingEquals` and rejected empty verification codes. |
| Leading-Whitespace Spreadsheet Formulas | `server/routes.ts` | 4479 | CSV export neutralized formula prefixes only at index 0, leaving cells with leading whitespace before `=`, `+`, `-`, or `@` unescaped. | Low | Fixed | Updated CSV cell sanitization in both `server/routes.ts` and `src/lib/exportUtils.ts` to match `/^\s*[=+\-@\t\r]/`. |
| Production Webhooks Without Secrets | `server/routes.ts` | 7777 | Messenger webhooks (`/bots/telegram/webhook`, `/bots/max/webhook`, `/bots/vk/webhook`) processed incoming updates when webhook secrets were unset. | Medium | Fixed | Required configured secrets in production (`NODE_ENV === 'production'`) and updated `server/messengers.ts` webhook sync to auto-generate and persist random secrets when absent. |
| Unchecked Host Header in `security.txt` | `server.ts` | 216 | The `/.well-known/security.txt` handler allowed arbitrary colon/port combinations from `x-forwarded-host` into canonical URL and contact output. | Low | Fixed | Added strict hostname/port regex validation (`^[a-z0-9.-]+(?::\d{1,5})?$`, no `..`, max 253 chars) with fallback to `placefest.ru`. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| Passwords & Sessions | `server/auth.ts` | Passwords use `scryptSync` with random salts and `timingSafeEqual`; sessions use signed JWTs with token-version revocation (`tv`), `HttpOnly` cookies, and origin/header CSRF verification (`verifyCookieCsrf`). |
| Brute-Force & OTP Protections | `server/routes.ts` | Login and 2FA enforce escalating lockout cooldowns; password-reset OTPs are SHA-256 hashed with a 5-attempt limit; TOTP codes are compared via `timingSafeEqual`. |
| Role-Based Access Control | `server/rbac.ts` | Protected routes verify authenticated identity via `requireAuth` and scope access per event/owner (`getEffectiveEventAccess`, `isPortalOwner`); demo accounts carry no portal-owner role. |
| Database Queries | `server/db.ts` | Queries across SQLite and PostgreSQL use parameterized `?` / `$n` bindings with no user-controlled string interpolation into SQL structure. |
| Safe Formula Evaluation | `server/scoring.ts` | Custom season scoring formulas are parsed with a dedicated recursive-descent math parser (`evaluateSafeFormula`) with zero dynamic code evaluation (`eval`/`Function`). |
| Spreadsheet & PDF Exports | `src/lib/exportUtils.ts` | XLSX exports use escaped XML (`escapeXml`) with `inlineStr` cells; PDF generation renders via Canvas; CSV exports neutralize spreadsheet formulas. |
| Client DOM & Navigation | `src/components/YandexCityMap.tsx` | Popup markers construct DOM nodes via `createElement` and `textContent`; no raw HTML injection sinks exist in React components; external map links validate allowed protocols (`src/lib/navigation.ts`). |
| Upstream Map Proxy | `server/routes.ts` | Yandex tile proxy enforces a strict layer whitelist (`map`, `sat`, `skl`), bounded integer coordinates, and hardcoded Yandex hostnames. |
| HTTP Hardening & Static Paths | `server.ts` | Disables `x-powered-by`, enforces CSP (`object-src 'none'`, `script-src 'self'`), sets `X-Content-Type-Options: nosniff`, and blocks access to `/.env`, `/.git`, `/server`, `/data`, and backup/database extensions. |
| Package Dependencies | `package.json` | Runtime dependencies show zero known advisories under `bun audit`; the 4 moderate advisories reported in `workbox-build` (`glob`, `minimatch`) affect build-time PWA asset bundling only (`vite-plugin-pwa`). |

## PoC Verification

### 1. Hidden Event Team Lookup Disclosure

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Access Check on Public Lookup Route |
| Impact | Medium |
| Affected File | `server/routes.ts:5513` |
| Test Scenario | Unauthenticated request `GET /api/v1/events/999999/teams/lookup?name=Test` (and draft/cancelled event IDs) without an observer session. |

#### How It Was Fixed
Attached `optionalAuth` and queried the target event's `status` before looking up teams, blocking unauthenticated or non-observer requests whenever an event does not exist or is not published.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request arrives at `GET /api/v1/events/:id/teams/lookup` with `optionalAuth`. | Caller identity resolved if present |
| 2 | Event `status` is fetched at `server/routes.ts:5518`; missing events return `404`. | Non-existent IDs rejected |
| 3 | Non-published events check `getEffectiveEventAccess(req.authUser?.id, eventId)` at `server/routes.ts:5527`. | Unauthorized access returns `404 EVENT_HIDDEN` (**Handled Safely**) |

#### Conclusion
**Fix Verified** — Unauthenticated callers can no longer enumerate teams or captain names on draft, hidden, or missing events (verified `404` live against `http://127.0.0.1:3000/api/v1/events/999999/teams/lookup?name=Test`).

---

### 2. Custom Form Validation Regex DoS (ReDoS)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unbounded Regular Expression Evaluation |
| Impact | High |
| Affected File | `server/validation.ts:76`, `server/routes.ts:3444` |
| Test Scenario | Authenticated event organizer submits `POST /api/v1/events/:id/fields` with `validationRule: { regex: "(a+)+$" }` (or `"([a-zA-Z]+)*"`, `"(a|aa)+"`, `"(.*){1,5}"`, or length > 200). |

#### How It Was Fixed
Added `isSafeRegexPattern` in `server/validation.ts` to reject nested quantifiers, overlapping alternation loops, backreferences, and patterns over 200 characters, enforced it on both field creation/update routes and during application validation, and capped text inputs at 5,000 characters.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Organizer payload enters `POST /api/v1/events/:id/fields` at `server/routes.ts:3404`. | Authenticated organizer verified |
| 2 | `validationRule.regex` is checked by `isSafeRegexPattern` at `server/routes.ts:3452` (`server/validation.ts:76`). | Nested quantifier pattern detected |
| 3 | Route immediately returns HTTP `400` (`INVALID_VALIDATION_REGEX`). | Unsafe pattern never saved or executed (**Handled Safely**) |

#### Conclusion
**Fix Verified** — Both unit tests (`(a+)+$`, `([a-zA-Z]+)*`, `(a|aa)+`, `(.*){1,5}`, `a++`, `\1+`) and live `POST /api/v1/events/:id/fields` returned `400` while preserving valid format regexes such as `^[A-Z0-9-]{3,16}$`.

---

### 3. Coordinate & Cache Input Bounds (`cities/resolve`, `widgets/live`, `geo/locale`)

#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated Coordinates, Spoofed IP Headers, & Unbounded In-Memory Caches |
| Impact | Low |
| Affected File | `server/routes.ts:780`, `server/routes.ts:7102`, `server/routes.ts:7181` |
| Test Scenario | Requests sent with out-of-range coordinates (`lat=999&lng=abc` or `{ lat: 999, lng: -999 }`) and malformed `x-forwarded-for: ../../etc/passwd, 127.0.0.1`. |

#### How It Was Fixed
Added finite latitude/longitude bounds checks (`[-90, 90]` and `[-180, 180]`), bounded `weatherCache`, `citySearchCache`, and `responseCache` at 500 entries, and validated client IP strings via `node:net`'s `isIP()` before outbound GeoIP lookups.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Malformed coordinates enter `/api/v1/widgets/live` or `/api/v1/dictionaries/cities/resolve`. | Values fail `Number.isFinite` / coordinate range check |
| 2 | Handler immediately responds with HTTP `400` before touching DB or upstream weather API. | Invalid request rejected |
| 3 | Spoofed `x-forwarded-for` segment `../../etc/passwd` fails `isIP(ip)` at `server/routes.ts:7193` and is dropped. | **Handled Safely** |

#### Conclusion
**Fix Verified** — Live probes confirmed `400` on out-of-range weather and city coordinates and safe `200` fallback on malformed IP headers without forwarding invalid strings.

---

### 4. Host Header Validation in `/.well-known/security.txt` & Production Webhook Auth

#### Summary
| Field | Value |
|---|---|
| Issue Type | Permissive Host Header Parsing & Optional Webhook Secrets |
| Impact | Medium |
| Affected File | `server.ts:216`, `server/routes.ts:7777`, `server/messengers.ts:418` |
| Test Scenario | Request to `/.well-known/security.txt` with header `x-forwarded-host: evil.com/path?x=1`, and webhook requests in production mode without a configured secret. |

#### How It Was Fixed
Constrained `security.txt` hostname parsing to strict DNS host/port syntax with fallback to `placefest.ru`, required configured webhook secrets in `NODE_ENV=production` across Telegram/MAX/VK webhook endpoints, and updated `syncMessengerWebhooks` to auto-generate and store random secrets when enabling webhooks.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with `x-forwarded-host: evil.com/path?x=1` hits `/.well-known/security.txt` at `server.ts:215`. | Host string fails `/^[a-z0-9.-]+(?::\d{1,5})?$/` |
| 2 | `rawHost` falls back to `placefest.ru` at `server.ts:225`. | Canonical URL rendered safely as `http://placefest.ru/.well-known/security.txt` |
| 3 | Unauthenticated or missing-secret webhook POST in production fails check at `server/routes.ts:7779`. | Rejected with `403` (**Handled Safely**) |

#### Conclusion
**Fix Verified** — Malformed forwarded host headers fall back cleanly to `placefest.ru` (verified live on port 3000), and production webhook endpoints enforce secret verification.
