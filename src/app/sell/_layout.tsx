import { Redirect } from 'expo-router';
import { AppTabs } from '@/components/tabs';
import { useMe, useStore } from '@/data/store';
import { requestFitsShop } from '@/data/cats';

export default function MakerLayout() {
  const { state } = useStore();
  const { me, myShop } = useMe();
  if (!me) return <Redirect href="/welcome" />;
  if (!myShop) return <Redirect href="/maker/setup" />;
  const fresh = Object.values(state.orders).filter((o) => o.shopId === myShop.id && o.status === 'placed').length;
  const open = Object.values(state.requests).filter((r) => r.status === 'open' && r.buyerId !== me.id && requestFitsShop(r.category, myShop.category) && !r.quotes.some((q) => q.shopId === myShop.id)).length;
  return (
    <AppTabs
      tabs={[
        { name: 'index', label: 'tabToday', icon: 'today', sf: 'sun.max', md: 'today' },
        { name: 'requests', label: 'tabRequests', icon: 'bell', sf: { default: 'bell', selected: 'bell.fill' }, md: 'notifications', badge: open },
        { name: 'orders', label: 'tabOrders', icon: 'bag', sf: { default: 'bag', selected: 'bag.fill' }, md: 'shopping_bag', badge: fresh },
        { name: 'shop', label: 'tabShop', icon: 'store', sf: 'storefront', md: 'storefront' },
        { name: 'account', label: 'tabAccount', icon: 'user', sf: { default: 'person.crop.circle', selected: 'person.crop.circle.fill' }, md: 'account_circle' },
      ]}
    />
  );
}
