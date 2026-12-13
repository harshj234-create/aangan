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
- Backups: ~/Documents/aangan-backups/aangan-2026-12-13.tar.gz and aangan-2026-12-13-b.tar.gz (later the same
  day, with the website changes above). Both folders, no secrets, no build output.
- Secrets stay in aangan-app/.env and .env.loadtest, which are not in git or in the backup.

## Website changes later on 13 Dec 2026 (all live on aanganbazaar.in)
- Contact and legal: WhatsApp +91 98711 07747, email hello.aanganbazaar@gmail.com, address Saraswati Lok,
  Meerut, UP. Privacy page has no draft text or placeholders and lists Netlify, Supabase (Mumbai) and Twilio.
  Terms have a plain limits clause (Indian law, Meerut courts). Not yet checked by a lawyer. The grievance
  officer still shows as "Grievance Officer, Aangan" until Harsh names a person.
- Where Aangan works: "Starting in Delhi NCR and Uttar Pradesh, growing across India". The area pages stay as
  the first neighbourhoods, and no longer list their own area twice.
- Home page "From a request to your door": one band with three photo steps (order, a real-looking home kitchen
  with apron and gloves, the door), gold numbers and arrows, and a trust row. The kitchen photo was made in
  OpenArt (project Aangan Reels) and is img/ch-cook.jpg.
- Ask Aangan: a floating Aangan logo with a speech bubble on every page. The line changes every 10 seconds, in
  Hindi, Hinglish and English. The panel answers from the site's own FAQs as you type (assets/ask.json, built
  from every FAQ). Anything else goes to the Netlify form "ask", or to WhatsApp with the question filled in.
  It closes on an outside tap, Esc or refresh. CSS and JS carry a version so browsers load the newest copy.
  Harsh still needs to turn on email alerts for the "ask" form in Netlify.

## How this project works from now on
This project is for product work only: brainstorming, ideas, changes, design and fixes on the website, the web
app and the phone app. Research, marketing and operations each get their own project.

## Still to do
- The redesign (less AI-looking) once Harsh picks the skills and tools.
- App: replace the fixed four-area picker with pincode or city, Delhi NCR and UP first.
- Ask Aangan: Hindi questions don't match the English FAQs yet; they still reach Harsh through the form.
- Delete the test Supabase project (aangan-loadtest) when the data-loading work is done.
- Limit Twilio SMS to India, deploy the edge-function error-text change, add a bot check (Cloudflare Turnstile),
  add a pincode lookup that works on the web.
- After any app change: rebuild the web app and redeploy it to Netlify.
