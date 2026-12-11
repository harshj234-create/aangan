import { maskContact } from '../src/lib/mask';
const cases: [string, boolean][] = [
  ['call me on 9876543210', true], ['+91 98765 43210', true], ['098765-43210', true], ['98.765.432.10', true],
  ['(987) 654 3210', true], ['९८७६५४३२१०', true], ['pay anita@okaxis', true], ['anita @ ybl', true],
  ['wa.me/919876543210', true], ['2 kg cake for 1200 rupees', false], ['order AG-2002 ready at 5', false],
  ['pin 201014 sector 62', false], ['price 1500, 2000 or 2500', false],
];
let bad = 0;
for (const [t, want] of cases) { const r = maskContact(t); if (r.hidden !== want) { bad++; console.log('FAIL', JSON.stringify(t), '->', r.text); } }
console.log(bad ? `${bad} failed` : `all ${cases.length} passed`);
process.exitCode = bad ? 1 : 0;
