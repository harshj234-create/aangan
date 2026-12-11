# Fake-user test: 11 Dec 2026

Ten made-up people (plus a crowd of 30 buyers) share one app and try normal, careless and rule-breaking things.
Run it any time with `npx playwright test e2e/fake-users.spec.ts`.

**First run:** 5 of 8 groups failed, 25 holes. **Now:** 9 of 9 pass, three runs in a row, plus 29 of 29 number-hiding checks.

## Holes found and closed
**Rule-breaking buyer (Vikram)**
- Could make himself staff ("admin"), then suspend any shop.
- Could close other people's requests.
- Could write the "maker's reply" under a review of a shop that isn't his.
- Could send himself a ₹1 price slip in chat and order from it.
- Could send a 20,000-letter message. Now capped at 2,000.
- Could give 99 stars. Phone numbers in review text weren't hidden.

**Rule-breaking maker (Rohit)**
- Could mark his own shop as verified and trusted, skipping ID and bank checks.
- Could change the shop's owner and add fake followers.
- Could edit, hide or delete another maker's products, for example set Anita's cake to ₹1.
- Could add products priced ₹0 or minus ₹100, or with no name.
- Could order from his own shop, which would let him review himself.
- Could send prices on his own requests, or a negative price.
- Could reply under a rival's reviews.

**Careless buyer (Kabir)**
- 1.5 cupcakes could be ordered. Quantities are now whole numbers from 1 to 99.
- Empty requests, past dates and a negative budget were accepted.

**Number-hiding filter**
- Got past it before: "nine eight seven…", Hindi or Hinglish number words, emoji digits, "riya at gmail dot com", @insta handles, t.me and instagram.com links, and numbers split around the hidden part.

## Still true
- All of these rules run inside the app. When the backend is built (stage 3), the server must enforce the same rules, because a modified app can skip them.
- On iPhone, a tap within about a third of a second of closing the keyboard can miss. At normal human speed it works.
