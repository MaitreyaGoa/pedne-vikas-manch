# Pedne Vikas Manch website

- `index.html`, `styles.css`, `app.js`: the public website. `admin.html`, `admin.js`, `admin.css`: the admin screens. `ui.js`: pieces both use.
- `app.webmanifest`, `sw.js`: make the website an app that installs and opens without internet.
- `content.js`: sections, categories, study material and the starting content. `icons.js`: icons (Lucide).
- `api/index.js`, `server/`: the server. It runs on Vercel and keeps its data in a Neon Postgres database.

After changing a `.js` or `.css` file, raise `?v=…` everywhere it appears, and `V` in `sw.js` to the same number, so visitors never get a mix of old and new files.

## What is changed where
Events, photos (up to 40), programmes, schemes and announcements: in the admin screens at `/admin.html`.
Study material and tests under Education: the `MATERIAL` list in `content.js`. Put files in a `material/` folder.

## Setting up
1. Import this repository in Vercel and add a Neon database of its own (this sets `DATABASE_URL`).
2. In Google Cloud, make an OAuth web client with the redirect address `https://www.pednevikasmanch.com/api/auth/callback`.
3. Add these settings in Vercel, then deploy again:

| Name | Value |
| --- | --- |
| `SESSION_SECRET` | a long random text |
| `ADMIN_USERNAME` | the admin's username (`admin` if left out) |
| `ADMIN_FIRST_PASSWORD` | works until the admin chooses their own |
| `ADMIN_EMAILS` | Google addresses that are admins too, separated by commas |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | from step 2 |

The tables are made on first use. 

If the admin password is lost, make a long random key and run this in the database, then open `/admin.html#reset=<key>` and choose a new password. It works once, for a day.

```sql
insert into staff (name, salt, hash, at) values ('#reset', '', '<sha256 of the key, in hex>', (extract(epoch from now() + interval '1 day') * 1000)::bigint::text)
on conflict (name) do update set hash = excluded.hash, at = excluded.at;
```
Without the server, the site still shows its pages from `content.js`, and hides sign-in and events.

## Trying it on a computer
`npm install`, then `DATABASE_URL=postgres://… npm run dev` with a local Postgres. `npm test` checks the rules.
`vercel.json` holds the fingerprint of the small script in `index.html`. If that script changes, update the fingerprint.
