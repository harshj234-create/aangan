# Aangan dogfood report: iPhone

**Date:** 11 Dec 2026
**Device:** iPhone 18 Pro simulator, iOS 27, Expo Go
**Scope:** buyer journeys (home, search, shop, order, request) and maker journeys (Today, requests, quotes)

## Summary

| Severity | Found | Fixed |
|---|---|---|
| High | 2 | 2 |
| Medium | 4 | 4 |
| Low | 3 | 1 |
| **Total** | **9** | **7** |

After the fixes: type check passes, 13 of 13 unit tests pass and 4 of 4 browser journeys pass.

## Issues

### 1. Phone numbers and UPI IDs were shown to makers (HIGH, fixed)
The request, order note and quote note were saved exactly as typed. The app says "Your number stays private", but the number was visible.
1. Post a request: "Rakhi thali for 10, UPI me at neha@okaxis or 9876543210".
2. Open it, as the buyer or as a maker.
3. **Before:** the number is shown in full. **After:** it shows "UPI me at •••••• or ••••••".

Evidence: `screenshots/issue-004-request-shows-phone.png`, `screenshots/fixed-request-masked.png`.
**Note:** the app hides these on the phone only. The backend in stage 3 must hide them on the server too.

### 2. The keyboard covered the field being typed in (HIGH, fixed)
On the order note, and on the request's quantity and budget fields, the keyboard covered the field. You could not see what you typed.
Fix: the page scrolls the field into view, and a downward drag closes the keyboard.
Evidence: `screenshots/issue-002-keyboard-covers-form.png`, `screenshots/issue-002-order-note-hidden.png`.

### 3. The number pad and note keyboards had no way to close (MEDIUM, fixed)
iPhone number pads have no return key, so you were stuck in the field.
Fix: every field now has a "Done" bar above the keyboard.
Evidence: `screenshots/issue-003-numberpad-no-done.png`, `screenshots/fixed-keyboard-done-bar.png`.

### 4. "How many?" accepted letters (MEDIUM, fixed)
Typing "abc" was saved and shown on the request. The quantity and budget fields now take digits only.

### 5. An unverified maker could send prices nobody could accept (MEDIUM, fixed)
The app let the maker send a price. The buyer's Accept was then blocked because the maker was not verified, so the buyer hit a dead end.
Fix: the maker sees "Finish verification" instead of the send-price action.

### 6. The tab bar got stuck shrunk to one icon (MEDIUM, fixed)
On short screens, scrolling down shrank the tab bar to a single icon, and it did not come back.
Fix: the tab bar now stays full size.
Evidence: `screenshots/issue-005-tabbar-stuck-minimized.png`.

### 7. Search had no clear button (LOW, fixed)
Evidence: `screenshots/issue-001-search-no-clear.png`.

### 8. Order page date chips are cut off at the page edge (LOW, open)
The last chip shows as "Mo" inside the page margin instead of scrolling edge to edge.

### 9. Home card subtitle cuts off early (LOW, open)
Anita's card on home reads "1.2 km away…".

## What worked
- Request validation ("Describe what you need.")
- Posting a request and seeing it under My requests
- Swipe back, shop add and stepper, placing an order
- Makers do not see their own requests
- Tapping outside a field closes the keyboard
