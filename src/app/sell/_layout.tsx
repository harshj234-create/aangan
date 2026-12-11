import { Redirect } from 'expo-router';
import { AppTabs } from '@/components/tabs';
import { useMe, useStore } from '@/data/store';

export default function MakerLayout() {
  const { state } = useStore();
  const { me, myShop } = useMe();
  if (!me) return <Redirect href="/welcome" />;
  if (!myShop) return <Redirect href="/maker/setup" />;
  const fresh = Object.values(state.orders).filter((o) => o.shopId === myShop.id && o.status === 'placed').length;
  const open = Object.values(state.requests).filter((r) => r.status === 'open' && r.buyerId !== me.id && !r.quotes.some((q) => q.shopId === myShop.id)).length;
  return (
    <AppTabs
      tabs={[
        { name: 'index', label: 'tabToday', icon: 'today' },
        { name: 'requests', label: 'tabRequests', icon: 'bell', badge: open },
        { name: 'orders', label: 'tabOrders', icon: 'bag', badge: fresh },
        { name: 'shop', label: 'tabShop', icon: 'store' },
        { name: 'account', label: 'tabAccount', icon: 'user' },
        // Customers stays reachable from Account / My shop.
        { name: 'customers', label: 'tabCustomers', icon: 'user', hidden: true },
      ]}
    />
  );
}
