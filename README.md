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
- Only display name, avatar, points and streak are public. Emails are collected only if a user signs in for cloud sync.
- Leaderboard points are self-reported by each client, so treat it as a friendly board.

## Accounts & cloud sync (Google / email)
After the steps above, in Supabase:
1. **Authentication → Sign In / Providers → Google:** create an OAuth *Web* client in [Google Cloud Console](https://console.cloud.google.com/apis/credentials). Add `https://<your-project>.supabase.co/auth/v1/callback` as an authorized redirect URI, then paste the Client ID and Secret into Supabase.
2. **Authentication → URL Configuration:** set *Site URL* to your Pages URL and add it (plus `http://localhost:5173/`) under *Redirect URLs*.
3. **Authentication → Sign In / Providers:** enable *Allow manual linking* so anonymous visitors can upgrade in place.
4. Re-run the new section at the bottom of `supabase.sql` if you ran it earlier.

Email sign-in works with no extra setup (Supabase's built-in mailer is rate-limited on the free plan; Google isn't).
Only signed-in users have their tracker uploaded; anonymous visitors stay on-device. Users can download or delete everything from the 👤 / ☁️ button.
