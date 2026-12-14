# App Store review checklist (14 Dec 2026)

From a Reel on the 8 things Apple's reviewer checks in ~90 seconds. Status of the Aangan iPhone app (com.aanganbazaar.app).

| # | What Apple checks | Aangan today |
|---|---|---|
| 1 | Crashes and broken flows on first open | Run the release build on a clean iPhone before upload (EXPO_PUBLIC_TEST_UAE=0, live keys, no TestBanner). |
| 2 | Placeholder or demo content | Demo mode only runs without live keys. Before submitting, at least one real approved shop with real photos must show near the reviewer's PIN, or the buyer home looks empty. |
| 3 | Working demo login in the review notes | **Open.** Sign-in is phone OTP only, and the reviewer can't receive an Indian SMS. Needs one review-only test number with a fixed code in Supabase Auth (live), tied to a maker shop that is approved, so both buyer and maker sides can be tried. Remove it after approval. |
| 4 | Digital goods sold outside Apple in-app purchase | **Fixed in code.** The ₹199 / ₹1,999 maker plan unlocks app features, so 3.1.1 applies; no India exception. The iPhone app now only shows plan status (no Subscribe button, no price, no "subscribe" wording, /subscribe redirects home). Makers pay on the website or Android. Flag: src/config/launch.ts planPurchaseInApp. Buyer payments for physical goods (UPI, Razorpay) are allowed outside IAP (3.1.3(e)). |
| 5 | Links or wording that send people to pay elsewhere | Same fix as 4. Don't add "pay on aanganbazaar.in" text in the iPhone app. |
| 6 | Every permission has a clear, specific reason | Camera and Photos have Aangan-specific text. **Fixed:** the default "access your microphone" text was removed (photos only; expo-image-picker microphonePermission false). Location is not requested. |
| 7 | Account deletion inside the app, privacy policy link | Done: Account > Delete my account, privacy policy at sign-in and in Account. Also add the privacy URL in App Store Connect. |
| 8 | Sign in with Apple if Google/Facebook login is offered | Not needed: phone OTP only (own account system). If Google sign-in is ever added, Sign in with Apple must come with it. |

## Review notes draft (App Store Connect)
Aangan is a marketplace for home makers in Delhi NCR and Uttar Pradesh, India. Sign in with phone number +91 <review number> and code <fixed code>. This account owns an approved maker shop, so you can see both the buyer side (Buy tab) and the maker side (Sell tab). Payments for physical goods go maker to buyer by UPI. The maker plan is not sold in the iOS app.
