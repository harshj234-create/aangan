-- 023: hiding a number keeps the rest of the message as typed (journey test, 15 Dec 2026).
-- The old mask_contact turned number words into digits across the whole message once it found a number,
-- so "Can you do ₹1,200 for one hamper? Call me on 98111 00001" was stored as "Can you 2 ₹1,200 for 1 hamper? ...".
-- Same rules as src/lib/mask.ts: find numbers, UPI IDs, emails, handles and links on a digit form of the text,
-- then hide only those parts of the typed text. Needs regexp_instr (Postgres 15+). Safe to run more than once.

create or replace function public.mask_contact(t text) returns text language plpgsql immutable as $$
declare
  words jsonb := '{"zero":"0","one":"1","two":"2","three":"3","four":"4","five":"5","six":"6","seven":"7","eight":"8","nine":"9",
    "shunya":"0","ek":"1","do":"2","teen":"3","char":"4","paanch":"5","panch":"5","chhe":"6","che":"6","saat":"7","aath":"8","nau":"9",
    "शून्य":"0","एक":"1","दो":"2","तीन":"3","चार":"4","पांच":"5","पाँच":"5","छह":"6","छः":"6","सात":"7","आठ":"8","नौ":"9"}';
  word_re text := '^(zero|one|two|three|four|five|six|seven|eight|nine|shunya|ek|do|teen|char|paanch|panch|chhe|che|saat|aath|nau'
    || '|शून्य|एक|दो|तीन|चार|पांच|पाँच|छह|छः|सात|आठ|नौ)(?![a-zA-Zऀ-ॿ])';
  pats text[] := array[
    '(wa\.me|api\.whatsapp\.com|chat\.whatsapp\.com|t\.me|telegram\.me|instagram\.com|instagr\.am|fb\.me|facebook\.com)/\S*',
    '(\+?\s*91|(^|[^0-9a-zA-Z_])0)?[\s.()-]*[6-9]([\s.,()-]*[0-9]){9}',
    '[a-zA-Z0-9_.]{2,}\s+(at|@)\s+[a-zA-Z0-9_]+\s+(dot|\.)\s+[a-zA-Z0-9_]+',
    '[a-zA-Z0-9._-]{2,}\s*@\s*[a-zA-Z][a-zA-Z0-9.]*[a-zA-Z]',
    '(^|\s)@[a-zA-Z0-9_.]{3,}'];
  d text := '';            -- digit form of t
  frm int[] := '{}';       -- for each character of d: where it starts in t
  tto int[] := '{}';       -- and where it ends in t (exclusive)
  n int; p int := 1; c text; m text[]; dg text; k int;
  sa int[] := '{}'; sb int[] := '{}';   -- spans in d: start, end (exclusive)
  a int; b int; i int; out text := ''; at_ int := 1; ma int; mb int; r record;
begin
  if t is null then return null; end if;
  n := length(t);
  while p <= n loop
    c := substr(t, p, 1);
    if c ~ '[०-९]' then
      d := d || (ascii(c) - 2406)::text; frm := frm || p; tto := tto || (p + 1); p := p + 1;
    elsif c ~ '[0-9]' and substr(t, p + 1, 1) = chr(8419) then
      d := d || c; frm := frm || p; tto := tto || (p + 2); p := p + 2;
    elsif c ~ '[0-9]' and substr(t, p + 1, 1) = chr(65039) and substr(t, p + 2, 1) = chr(8419) then
      d := d || c; frm := frm || p; tto := tto || (p + 3); p := p + 3;
    else
      m := null;
      if p = 1 or substr(t, p - 1, 1) !~ '[a-zA-Zऀ-ॿ]' then m := regexp_match(substr(t, p, 12), word_re, 'i'); end if;
      if m is not null then
        dg := words ->> lower(m[1]);
        d := d || dg; frm := frm || p; tto := tto || (p + length(m[1])); p := p + length(m[1]);
      else
        d := d || c; frm := frm || p; tto := tto || (p + 1); p := p + 1;
      end if;
    end if;
  end loop;

  for i in 1 .. array_length(pats, 1) loop
    k := 1;
    loop
      a := regexp_instr(d, pats[i], 1, k, 0, case when i in (1, 3) then 'i' else '' end);
      exit when a = 0;
      b := regexp_instr(d, pats[i], 1, k, 1, case when i in (1, 3) then 'i' else '' end);
      -- Keep what comes before a number or handle (a space, a bracket) as typed.
      if i in (2, 5) then while a < b and substr(d, a, 1) !~ '[+0-9@]' loop a := a + 1; end loop; end if;
      if a < b then sa := sa || a; sb := sb || b; end if;
      k := k + 1;
    end loop;
  end loop;
  if coalesce(array_length(sa, 1), 0) = 0 then return t; end if;
  -- Once something was hidden, also hide leftover digit runs so a number can't be split across the mask.
  k := 1;
  loop
    a := regexp_instr(d, '[0-9]([\s.,()-]*[0-9]){4,}', 1, k, 0);
    exit when a = 0;
    sa := sa || a; sb := sb || regexp_instr(d, '[0-9]([\s.,()-]*[0-9]){4,}', 1, k, 1);
    k := k + 1;
  end loop;

  -- Back to the typed text, merged where spans touch.
  ma := null;
  for r in select frm[x.s] as ta, tto[x.e - 1] as tb from unnest(sa, sb) as x(s, e) order by 1, 2 loop
    if ma is not null and r.ta <= mb then mb := greatest(mb, r.tb);
    else
      if ma is not null then out := out || substr(t, at_, ma - at_) || '••••••'; at_ := mb; end if;
      ma := r.ta; mb := r.tb;
    end if;
  end loop;
  out := out || substr(t, at_, ma - at_) || '••••••';
  return out || substr(t, mb);
end;
$$;
revoke execute on function public.mask_contact(text) from anon;
