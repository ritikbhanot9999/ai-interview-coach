# AI Immersive Interviewer

Mock interview platform: voice or text interviews with an AI interviewer, resume analysis, coding practice, scored reports and analytics.

Stack: Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn-style components, Framer Motion, Monaco, Recharts, Supabase (Auth, Postgres, Storage), Anthropic or any OpenAI-compatible LLM, Judge0.

## What has and has not been verified

Verified locally: type check, production build, 14 unit tests and 30 browser checks, using a real PostgreSQL 16 with these migrations.

The browser checks use **test stand-ins** (in `tests/e2e/`) for Supabase's API, the LLM and Judge0, and fake browser speech APIs. **Not yet verified against real services:** a live Supabase project, real Claude/OpenAI replies, a real Judge0, server transcription, a real microphone and speaker, real email delivery and a Vercel deployment. Run the checklist at the end after you connect them.

## 1. Install

Requires Node 20.9+.

```bash
npm install          # also copies the Monaco editor into public/monaco
cp .env.example .env.local
```

## 2. Set up Supabase

1. Create a project at supabase.com.
2. Apply the files in `supabase/migrations/` **in order**: paste each into the SQL Editor, or run `npx supabase link --project-ref <ref>` then `npx supabase db push`.
3. From Project Settings > API, copy the URL, anon key and service role key into `.env.local`.
4. Authentication > URL Configuration: set **Site URL** to your app URL and add `http://localhost:3000/auth/confirm**` and `https://YOUR-DOMAIN/auth/confirm**` to **Redirect URLs**.
5. Keep **Confirm email** enabled.
6. Configure custom SMTP (Authentication > Emails). Supabase's built-in sender is heavily rate limited and only delivers to your own team's addresses.
7. Recommended, so email links also work when opened in a different browser, edit the templates:
   - Confirm signup: `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup">Confirm your email</a>`
   - Reset password: `<a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password">Reset password</a>`

The private `resumes` storage bucket is created by the second migration.

## 3. Configure the APIs

| Variable | Needed for |
| --- | --- |
| `ANTHROPIC_API_KEY` | Interviews, evaluation, reports, resume analysis, code review |
| `LLM_PROVIDER=openai`, `OPENAI_API_KEY`, `LLM_MODEL`, `LLM_BASE_URL` | Using an OpenAI-compatible provider instead |
| `JUDGE0_URL`, `JUDGE0_API_KEY`, `JUDGE0_API_HOST` | Running code |
| `STT_API_KEY` (and `STT_BASE_URL`, `STT_MODEL`) | Optional transcription for browsers without speech recognition |

For Judge0 use a hosted plan (on RapidAPI set all three variables) or your own instance (URL, plus the auth token as `JUDGE0_API_KEY`). Without a key, each feature says it is not configured; nothing is simulated.

Voice uses the browser's own speech recognition and speech synthesis, which need no key. Recognition works in Chrome, Edge and Safari; the browser vendor may process the audio on its servers. A microphone needs HTTPS or localhost.

## 4. Run

```bash
npm run dev                    # http://localhost:3000
npm run build && npm start     # production
```

Check `/api/health` to see which services the server considers configured.

### Make yourself an administrator

Register, then run in the Supabase SQL Editor:

```sql
update public.profiles set role = 'admin' where email = 'you@example.com';
```

The Admin link appears in the sidebar.

## 5. Deploy to Vercel

1. Push this folder to a GitHub repository (`.env.local` is ignored by git).
2. In Vercel choose **Add New > Project** and import it. The Next.js preset needs no changes.
3. Add the variables from `.env.example` under Environment Variables. Only the two `NEXT_PUBLIC_` ones reach the browser; changing them requires a redeploy.
4. Deploy, then set the Supabase Site URL and Redirect URLs to the Vercel domain.

AI routes set `maxDuration = 120` seconds; check that your Vercel plan allows it.

## 6. Tests

```bash
npm run typecheck
npm test                 # unit tests
npm run test:e2e         # needs PostgreSQL binaries, python-docx, reportlab and a global Playwright
```

`test:e2e` creates a throwaway database, starts the stand-ins on ports 54321, 54322 and 54329, rebuilds the app with test settings and drives it in Chromium. Set `PG_BIN` if your PostgreSQL binaries are elsewhere. **Run `npm run build` again afterwards**, or the build will still point at the test services.

## Project layout

```
src/app          pages and REST routes (src/app/api)
src/components   UI, landing, dashboard, interview room
src/hooks        speech input and output
src/lib          ai, interview engine, resume, coding, report, server, supabase
src/types        shared types
src/proxy.ts     session refresh and protected routes
supabase         database migrations
tests            unit and end-to-end tests
```

## How it works

- **Interview states:** `created > in_progress > completing > completed` (or `abandoned`). A short database lease stops double submissions. An answer is saved before the AI is called, so an outage loses nothing.
- **Scores:** the model returns categorical ratings only; the app computes numbers from them and rounds to 5. They are practice estimates based on text, not tone of voice.
- **Security:** Row Level Security on every table; clients can only read their own interview data, and scores are written by the server. Hidden coding tests are unreadable by clients. Cookie-authenticated writes check the Origin header. Uploads are checked by content and size (4 MB). Keys stay on the server.

## Known limits

- Payments are not implemented; Pro and Campus are labelled as planned and have no buy button.
- The code pad inside interviews is reviewed by the AI but not executed. Use Coding Practice to run code.
- Six coding challenges ship; add more by editing `scripts/gen-challenges.py`, then put the new SQL in a new migration.
- PDF reports use a built-in font, so non-Latin characters appear as `?`.
- A suspended user is blocked from the app and its API, but an existing token can still read that user's own rows directly from Supabase until it expires. Ban the user in Supabase Auth too if that matters.
- `npm audit` reports advisories in the DOMPurify copy used by Monaco. Update `monaco-editor` when a fixed release is out.
- Add a privacy policy before real users upload resumes.

## Troubleshooting

| Problem | Fix |
| --- | --- |
| Redirected to `/setup` | Supabase variables are missing; set them and rebuild |
| "Could not check the rate limit" | Migrations not applied, or wrong service role key |
| "The AI API key was rejected" / "model was not found" | Check the key and `LLM_MODEL` |
| Confirmation email never arrives | Set up custom SMTP (step 2.6) |
| "That email link is invalid" | Add the redirect URL, or use the templates in step 2.7 |
| Microphone does nothing | Use HTTPS or localhost and allow the permission |
| Editor stuck on "Loading editor" | Run `node scripts/copy-monaco.mjs` |

## Checklist after connecting real services

Register and confirm by email; reset a password; upload a resume; complete a voice interview with a real microphone; download the PDF; submit a solution in each of the four languages; confirm a second account cannot open the first account's report URL.
