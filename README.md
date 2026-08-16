# PitGuard

AI-based rockfall prediction and evacuation-alert app for open-pit mines —
built for Smart India Hackathon problem statement SIH25071 (Ministry of
Mines). This is the field-facing mobile app: the worker's and safety
officer's phone, showing the inverse-velocity time-to-failure prediction and
handling evacuation alerting.

**Stack:** React Native + Expo (TypeScript, Expo Router) · FastAPI ·
PostgreSQL (via Supabase) · Supabase Auth.

## Why this stack, and the offline trade-off

The original spec for this build called for a fully offline, zero-backend
demo app (bundled scenario JSON, no network calls at all). This build adds a
real backend on request: **FastAPI + Postgres (hosted by Supabase) is the
system of record** — it owns auth, generates/stores the scenario, and
persists crew acknowledgements and the incident log.

The demo-reliability requirement from the original spec is still real
though — a spinner on stage kills a demo — so the architecture is a
**hybrid**: the mobile app syncs from the backend once (auth + initial
scenario/crew pull) and caches everything on-device. From then on, **scenario
playback always reads from the local cache**, identical online or in
airplane mode. Acks/incidents write locally first and flush to the backend
best-effort in the background. You can develop against a live backend and
still demo the whole thing with Wi-Fi off.

## Repo layout

```
mobile/     Expo app (see mobile/README.md for local commands)
backend/    FastAPI app + Postgres models/migrations + scenario generator
supabase/   Supabase-specific SQL (RLS policies, auth trigger, demo seed users)
docs/       DEMO_CHECKLIST.md
```

---

## Setup

### Fastest path — local-only demo, no backend (matches the original zero-network spec)

The mobile app ships with a bundled, pre-generated scenario and pit layout
(`mobile/assets/*.json`), so it runs standalone with **no backend, no
Supabase project, and no network** at all — this is the safest path for the
actual demo/judging.

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with Expo Go. Role Select will work in "local-only mode"
(a console warning about missing Supabase env vars is expected and
harmless) and the scenario plays from the bundled JSON.

### Full stack — FastAPI + Postgres + Supabase auth

Needed if you want real login, persistence, and to regenerate the scenario
data yourself.

**1. Create a Supabase project** at [supabase.com](https://supabase.com) (free tier is enough).

**2. Backend:**

```bash
cd backend
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
cp .env.example .env   # fill in DATABASE_URL + SUPABASE_JWT_SECRET from your Supabase project settings
.venv/bin/alembic upgrade head
```

**3. Run `supabase/schema.sql`** in the Supabase SQL Editor (adds the
`auth.users` foreign key, RLS policies, and the auto-provision trigger —
see the comments at the top of that file).

**4. Create the two demo accounts** in Supabase Dashboard → Authentication →
Users → Add user (check "Auto Confirm"): `rakesh@pitguard.demo` and
`menon@pitguard.demo`, same password. Then re-run the last two `update`
statements at the bottom of `supabase/schema.sql` to set their name/role.

**5. Generate + seed the scenario:**

```bash
.venv/bin/python tools/generate_scenario.py --seed-db
.venv/bin/python tools/generate_frames.py
.venv/bin/uvicorn app.main:app --reload
```

**6. Mobile:**

```bash
cd ../mobile
cp .env.example .env   # fill in EXPO_PUBLIC_SUPABASE_URL / _ANON_KEY, EXPO_PUBLIC_DEMO_PASSWORD, EXPO_PUBLIC_API_BASE_URL
npm install
npx expo start
```

Use your machine's LAN IP (not `localhost`) for `EXPO_PUBLIC_API_BASE_URL`
if testing on a physical phone over Wi-Fi.

---

## The 90-second demo script

Airplane mode on. App already installed and warmed up (opened once before
going on stage). This exact sequence was walked end-to-end in a browser
smoke test during development (see verification below) and reliably fires
Evacuate well inside 90 seconds.

| Time | Tap | What happens |
|---|---|---|
| 0:00 | Cold-launch the app | Role Select appears instantly, no spinner |
| 0:03 | Long-press the PitGuard logo (~1.5s) | Demo Control opens |
| 0:05 | Tap **"T-minus 40 min"** | Seeks the scenario to 40 min before predicted failure and starts playback at 300× |
| 0:07 | Tap **✕** to close Demo Control | Back at Role Select |
| 0:09 | Tap **"Continue as Safety Officer"** | My Status: tier already WARN (orange), countdown range visible |
| 0:15 | Tap **Pit Map** tab | B-04 shown orange, runout polygon overlaid, sensor markers, your position dot |
| 0:25 | Tap bench **B-04** | Bench Detail: inverse-velocity chart with shaded confidence band, sparklines, drone frame (tap "Heat overlay" to toggle), "Why this alert" drivers |
| 0:40 | Tap back, then **Crew** tab | 7 crew in the B-04 runout zone, unacknowledged count prominent |
| 0:50 | Wait | **Evacuate fires automatically** — full-screen red takeover, siren, haptics, countdown range, muster point |
| ~1:00 | Tap **"I AM CLEAR"** | Acknowledged; Crew Status (if you flip back) shows it filling in |

To run it again immediately: navigate back to Role Select (back
gesture/button — it stays in the navigation stack after signing in), long-press
the logo, tap **"Full reset to t=0"** in Demo Control.

### Troubleshooting

- **Nothing happens when the notification/siren should fire while
  backgrounded** — local scheduled notifications work in Expo Go, but
  background delivery is only fully reliable from an EAS development/production
  build. Build one with `eas build --profile development` if you need
  guaranteed backgrounded delivery for judging.
- **"EXPO_PUBLIC_SUPABASE_URL ... not set" warning** — expected and
  harmless if you're running the local-only path; the app still works fully
  offline.
- **Bench tap on Pit Map doesn't do anything (web only)** — already fixed in
  this build (react-native-svg's `onPress` doesn't reach the web target
  reliably; bench taps use plain `Pressable` overlays instead). If you see
  it again on a new platform, check `mobile/src/app/(tabs)/map.tsx`.
- **Metro/Expo cache acting up after a dependency change** — `rm -rf
  mobile/.expo mobile/node_modules/.cache && npx expo start -c`.
- **Alembic can't connect** — `DATABASE_URL` in `backend/.env` must be the
  Supabase Postgres connection string (Project Settings → Database →
  Connection string), rewritten to use the `postgresql+psycopg://` scheme.
- **401 from the FastAPI backend** — the mobile app wasn't able to sign in to
  Supabase (check `EXPO_PUBLIC_SUPABASE_*` env vars) — this only affects the
  background sync/ack-flush, not scenario playback itself.

---

## Verification

```bash
# Backend
cd backend && .venv/bin/pytest tests/ -q         # 20 tests: inverse-velocity regression, generator, tier ratcheting
cd backend && .venv/bin/uvicorn app.main:app      # boots, GET /health -> {"status":"ok"}

# Mobile
cd mobile && npm test                             # 17 tests: scenario-engine interpolation, playback, tier transitions
cd mobile && npx tsc --noEmit                      # typecheck
cd mobile && npx expo start --web                  # manual smoke test in a browser
```

## Guardrails carried over from the original spec

- No accuracy/casualty statistics are hard-coded — every number on screen
  comes from `backend/tools/generate_scenario.py`'s actual inverse-velocity
  linear regression (`backend/app/domain/inverse_velocity.py`), not
  hand-authored.
- The app never claims DGMS certification or field validation — the
  Incident Log's "Generate DGMS report" produces an in-app summary sheet
  explicitly labeled a prototype.
- The Grad-CAM-style heat overlays and crack bounding boxes
  (`backend/tools/generate_frames.py`) are illustrative placeholders, not
  real model output — there's no trained detector in this build.
