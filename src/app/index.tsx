import { Redirect } from 'expo-router';
import { useMe, useStore } from '@/data/store';

export default function Index() {
  const { state } = useStore();
  const { me, myShop } = useMe();
  if (!me) return <Redirect href="/welcome" />;
  if (!me.name) return <Redirect href="/about-you" />;
  if (state.session.mode === 'maker') return <Redirect href={myShop ? '/sell' : '/maker/setup'} />;
  return <Redirect href="/buy" />;
}
