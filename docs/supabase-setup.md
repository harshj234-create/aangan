# Setting up Supabase for the test launch

The app checks the rules on the phone, and the database enforces the same rules again on the server.
`npm run check:db` runs 106 fake-user attempts against these rules in a local copy of the database.

## Steps (about 20 minutes, in the Supabase dashboard)
1. **Create the project.** Choose the Mumbai (ap-south-1) region, so data stays in India.
2. **Load the database.** In the SQL editor, run these files in this order:
   1. `supabase/schema.sql`
   2. `supabase/migrations/002_payments_consent_security.sql`
   3. `supabase/migrations/003_admin_desk.sql`
   4. `supabase/migrations/004_online_hardening.sql`
   5. `supabase/migrations/005_fail_safe.sql`
3. **Turn on phone sign-in.** Go to Authentication → Sign In / Providers → Phone, and connect an SMS provider (MSG91 or Twilio).
4. **Limit sign-in codes.** Under Authentication → Rate Limits, keep SMS at about 30 per hour. This stops someone from running up your SMS bill.
5. **Close unanswered orders.** Go to Database → Extensions and turn on `pg_cron`. Then run this in the SQL editor:
   `select cron.schedule('expire-orders', '*/10 * * * *', 'select public.expire_orders()');`
6. **Make yourself staff.** Sign in once on the app. Then run this in the SQL editor:
   `update profiles set is_admin = true where phone = '<your number>';`
7. **Connect the app.** Copy `.env.example` to `.env` and fill in the project URL and the **anon** key.
   Never put the service role key in the app.
8. **Deploy the functions.** Deploy `supabase/functions/*` and set their secrets under Edge Functions → Secrets.

## What the server now refuses
- Making yourself staff, verifying your own shop, or changing a shop's owner.
- Editing or deleting another maker's products. Prices of 0 or less, or over ₹1,00,000.
- Orders with a made-up price or total, part quantities, past dates, or closed days. Orders past a shop's daily capacity, from your own shop, or from an unverified shop.
- Skipping order steps (for example, a buyer marking their own order as accepted), or changing an order after it is placed.
- Reading or writing chats you are not part of. Price slips from anyone but the maker. Editing a sent message. More than 30 messages a minute.
- Reviews on orders that are not completed, more than one review per order, stars outside 1 to 5, and replying for a shop you don't own.
- Phone numbers, UPI IDs, emails, handles and chat links in any text. Spelled-out and Hindi number words are caught too.
- Signed-out visitors reading requests, or anyone reading other people's phone numbers.
