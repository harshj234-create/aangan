import { maskContact } from '../src/lib/mask';
const cases: [string, boolean][] = [
  ['call me on 9876543210', true], ['+91 98765 43210', true], ['098765-43210', true], ['98.765.432.10', true],
  ['(987) 654 3210', true], ['९८७६५४३२१०', true], ['pay anita@okaxis', true], ['anita @ ybl', true],
  ['wa.me/919876543210', true], ['2 kg cake for 1200 rupees', false], ['order AG-2002 ready at 5', false],
  ['pin 201014 sector 62', false], ['price 1500, 2000 or 2500', false],
  // Ways fake users tried to sneak a number or handle past the filter.
  ['nine eight seven six five four three two one zero', true], ['98765four3210', true], ['9️⃣8️⃣7️⃣6️⃣5️⃣4️⃣3️⃣2️⃣1️⃣0️⃣', true],
  ['नौ आठ सात छह पांच चार तीन दो एक शून्य', true], ['nau aath saat chhe paanch char teen do ek shunya', true],
  ['riya at gmail dot com', true], ['riya@gmail.com', true], ['my insta is @riya.bakes', true], ['t.me/riyabakes', true],
  ['instagram.com/riyabakes', true], ['98765 43210 then 76543 21', true],
  // Normal sentences that must stay as typed.
  ['one cake for two people, ready at nine', false], ['do din mein ready, ek kilo', false], ['dropping it at the gate', false],
  ['Shop 4, Gaur City, 2nd avenue', false], ['I will be home at 7, call when here', false],
];
// What the other person sees: only the number is hidden, the rest stays exactly as typed.
const shown: [string, string][] = [
  ['Can you do ₹1,200 for 12? Call me on 98111 00001', 'Can you do ₹1,200 for 12? Call me on ••••••'],
  ['one cake please, my number is nine eight seven six five four three two one zero', 'one cake please, my number is ••••••'],
  ['do din mein ready. UPI riya@okaxis', 'do din mein ready. UPI ••••••'],
  ['ring me 98111 00001', 'ring me ••••••'],
];
let bad = 0;
for (const [t, want] of cases) { const r = maskContact(t); if (r.hidden !== want) { bad++; console.log('FAIL', JSON.stringify(t), '->', r.text); } }
for (const [t, want] of shown) { const r = maskContact(t).text; if (r !== want) { bad++; console.log('FAIL shown', JSON.stringify(t), '->', JSON.stringify(r)); } }
console.log(bad ? `${bad} failed` : `all ${cases.length + shown.length} passed`);
process.exitCode = bad ? 1 : 0;
