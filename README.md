# Aangan app, version 0.2 (pilot)

Aangan (आँगन) is a local marketplace where people who make things at home sell to buyers nearby.
This is **Phase 1, the pilot**, from the plan "Aangan app: what to build and how":
maker shops with verification, ordering, chat and reviews, an admin panel, Hindi and English.
The buyer pays the maker directly (UPI or cash); in-app payments and maker plans come in Phase 2.

One app for Android, iPhone and the web, built with Expo (SDK 58), Expo Router and TypeScript.

## Try it

```bash
npm install
npx expo start          # scan the QR code with Expo Go on an Android phone or iPhone
npx expo start --web    # or open it in a browser
```

- **Sign-in code:** any 10-digit Indian mobile number, then the code **123456**.
- **Sample data:** six sample makers (Anita's Kitchen, Rekha, Shabnam, Farah, Pooja, Lata) with products and reviews.
  Sample makers accept orders, reply in chat and send prices on requests by themselves, so you can try every step alone.
- **Try both sides:** Account → "Open my own shop" switches you to the maker side with the same number.
- **Admin panel:** Account → Admin panel. Approve your own shop there to get it verified; a sample first order then arrives.
- **Start again:** Account → Reset demo data.

## What's in it

**Launch animation, "Give and take"** (`src/components/Intro.tsx`): the maker passes a parcel, the buyer pays,
both hop, they step back and the coral dot lands to complete the courtyard logo. Full version (about 3 seconds)
on first open, a short one afterwards, a still logo when the phone asks for reduced motion. Tap to skip.

**Buyers**
- Welcome with "I want to buy" first; English or हिंदी; phone sign-in.
- Home: search, "Post a request" banner, categories, makers near you (well-rated and open shops first).
- Shop page: story, badges (Verified, Trusted, FSSAI number, "Makes it at home"), hours, pickup and delivery,
  products with notice time, reviews from real orders, Follow, Ask a question, Report.
- Ordering: items, date (respects notice time, working days and the maker's daily limit), time slot,
  pickup or delivery, note. Status: placed → accepted → being made → ready → delivered → completed.
  Orders the maker doesn't answer within 4 hours close by themselves. One-tap "Order again".
- Requests: describe a need once, makers nearby send a price, accept one to turn it into an order.
- Chat inside the app; phone numbers and UPI IDs are hidden as they're sent.
- Ratings: only completed orders, within 7 days, both sides rate blind (shown together, or after 7 days);
  "New on Aangan" until 5 ratings; recent ratings count more.
- "How are we doing?" after the 3rd order, and a Feedback button.

**Makers**
- Shop setup with the three-part maker rule and an FSSAI note for food.
- Verification: Basic (phone, selfie, workspace photo), Verified (ID and bank checks, then Aangan approves),
  Trusted (10 completed orders, rating 4+, video call). Food can't be ordered until her FSSAI number is added.
- Today: new orders, today's orders, this week's earnings, new reviews.
- Orders: accept or decline, then being made, ready, delivered; rate the buyer. "Reliable buyer" score,
  and "Ask for advance payment" for buyers with many cancellations or low ratings.
- Requests near her, with a form to send her price.
- My shop: products (add in three taps: photo, name, price; pause or delete), settings (days, hours,
  orders per day, holiday mode, pickup address shown only after accepting, delivery distance and charge, FSSAI),
  share kit (link, QR code to print, WhatsApp share).

**Admin panel** (`src/app/admin.tsx`): approve or send back makers, mark Trusted makers, pause shops,
see all orders, resolve reports, read feedback.

## Not built yet (on purpose)

- **Online database.** Everything is saved on the phone (demo mode). `supabase/schema.sql` has the matching
  tables, privacy rules and storage buckets; `src/data/supabase.ts` has the client and phone sign-in.
  Next step: create a Supabase project in the Mumbai region, run the schema, copy `.env.example` to `.env`,
  and switch `src/data/store.tsx` from the phone to Supabase.
- **Real SMS codes** (MSG91 or Gupshup through Supabase), **real ID and bank checks** (Digio, HyperVerge or IDfy),
  and **WhatsApp alerts** for new orders. The app shows these steps; they need accounts in your name.
- **Phase 2 and later:** in-app payments (Razorpay Route), maker plans (Lite, Plus, top plan; the first order
  is free), paid ads, delivery partners, discount codes, festival menus, messages to followers,
  WhatsApp status images.
- **The shop link** `https://aanganbazaar.in/s/...` is a placeholder until the domain and a shop web page are set up.
- **Photos in the browser preview** don't survive a page reload; on phones they do.

## Before launch

- A native Hindi speaker should review all Hindi text (`src/i18n/strings.ts`); Claude wrote it.
- Test with five real makers on cheap Android phones.
- A React Native developer should review the code, set up the accounts with you and publish to the Play Store.
- A lawyer should review the privacy policy (India's DPDP Act).

## Where things are

| Path | What |
| --- | --- |
| `src/app/` | Screens (Expo Router). `buy/` buyer tabs, `sell/` maker tabs, `maker/` maker screens |
| `src/components/` | Shared pieces: `ui.tsx`, `shop.tsx`, `Intro.tsx` (launch animation), `Icon.tsx` (icons and logo) |
| `src/data/` | `types.ts`, `store.tsx` (demo-mode data and actions), `seed.ts` (sample data), `supabase.ts` |
| `src/i18n/strings.ts` | All English and Hindi text |
| `src/theme/` | Peacock colours, fonts (Sora, Plus Jakarta Sans, Anek Devanagari) |
| `supabase/schema.sql` | The online database, ready to run |

App name "Aangan"; store ID `com.aanganbazaar.app`.
