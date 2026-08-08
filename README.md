# Chess

Play chess against a Stockfish bot at an adjustable rating, or a friend over an invite link.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Modes

- **`/play/bot`** — Stockfish 18 (lite, single-threaded WASM) in a Web Worker. The rating
  slider maps to `UCI_Elo` above 1320 and to Skill Level + reduced search depth below it,
  since 1320 is Stockfish's native Elo-limiting floor. Includes take-back for practice.
- **`/play/online`** — create a game to get a 6-character invite code and shareable link,
  or join with a code. Board state syncs through Supabase Realtime.

## Supabase setup (required for online play)

1. Create a free project at [supabase.com](https://supabase.com).
2. In the SQL Editor, run `supabase/schema.sql`, then `supabase/enable_realtime.sql`.
   They're kept separate on purpose: the SQL editor runs a script as a single
   transaction, so if the `alter publication` line fails it would roll back the
   table creation along with it.
3. Copy `.env.example` to `.env.local` and fill in your project URL and anon key.

Use the **JWT-style `anon` key** (the long `eyJ...` string), not a `sb_publishable_...`
key — REST calls work with either, but Realtime silently delivers no events with the
newer format: the subscription reports `SUBSCRIBED` and then nothing ever arrives.

## Deploying to Vercel

Set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in the project's
environment variables **before** deploying. The Supabase client throws on import when
they're absent, so the build itself fails without them.

## Notes

- The `stockfish` npm package is GPLv3. Fine for personal or open-source use; worth
  knowing if this ever needs to be proprietary.
- Online games have no login. Anyone with an invite code can read and write that game —
  an acceptable tradeoff for casual play, not a substitute for real auth.
