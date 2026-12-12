import { Redirect } from 'expo-router';
import { useMe, useStore } from '@/data/store';
import { useWide } from '@/lib/wide';

export default function Index() {
  const { state } = useStore();
  const { me, myShop } = useMe();
  // Laptops open on the shops, like a website; the top bar has sign-in and "I make things at home".
  const wide = useWide();
  // Apple guideline 5.1.1: people can look around before making an account.
  if (!me) return <Redirect href={state.session.browsing || wide ? '/buy' : '/welcome'} />;
  if (!me.name) return <Redirect href="/about-you" />;
  if (state.session.mode === 'maker') return <Redirect href={myShop ? '/sell' : '/maker/setup'} />;
  return <Redirect href="/buy" />;
}
