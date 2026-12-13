# Paused on 13 Dec 2026

Harsh paused the project. Everything works, but the look feels too AI-generated. He is looking for design
skills and tools, and the next phase starts from there: a less generic, more human look.

## What is live
- Phone app: installed on Harsh's iPhone (Release build, India numbers only).
- Web app: https://app.aanganbazaar.in (Netlify project aangan-app-292).
- Website: https://aanganbazaar.in, with "Open the app" links.
- Database: live Supabase project (Mumbai), migrations up to 011.

## Where things are
- App code: ~/Documents/aangan-app (git, tag `pause-2026-12-13`).
- Website code: ~/Documents/aangan-website (git, tag `pause-2026-12-13`). Deploy only from this folder.
- Backup: ~/Documents/aangan-backups/aangan-2026-12-13.tar.gz (both folders, no secrets, no build output).
- Secrets stay in aangan-app/.env and .env.loadtest, which are not in git or in the backup.

## Still to do
- The redesign (less AI-looking) once Harsh picks the skills and tools.
- Delete the test Supabase project (aangan-loadtest) when the data-loading work is done.
- Limit Twilio SMS to India, deploy the edge-function error-text change, add a bot check (Cloudflare Turnstile),
  add a pincode lookup that works on the web.
- After any app change: rebuild the web app and redeploy it to Netlify.
