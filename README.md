# 🌱 Mindbloom

Positive news, a points-based wellness tracker, a community and mind-optimizing tips. Static site, no build step, free to host.

## Run locally
```
python3 -m http.server 5173   # then open http://localhost:5173
```

## Community backend (free, optional)
Without setup the Community page runs in **demo mode** (sample members and posts, stored on-device).
To make it live for everyone:

1. Create a free project at [supabase.com](https://supabase.com).
2. **Authentication → Sign In / Providers → enable "Allow anonymous sign-ins".**
3. **SQL Editor → New query →** paste `supabase.sql` → Run.
4. **Project Settings → API:** copy the *Project URL* and the *anon public* key into `config.js`.
5. Commit and push. The anon key is public by design; row-level security in `supabase.sql` protects the data.

### Safety built in
- Posts: 280 chars, no links, positivity word filter, 1 post per 20 s, auto-hidden after 3 reports.
- Only display name, avatar, points and streak are public. No emails are collected (anonymous sign-in).
- Leaderboard points are self-reported by each client, so treat it as a friendly board.
