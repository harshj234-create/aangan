import { Redirect } from 'expo-router';
import { AppTabs } from '@/components/tabs';
import { useMe } from '@/data/store';

export default function BuyerLayout() {
  const { me } = useMe();
  if (!me) return <Redirect href="/welcome" />;
  return (
    <AppTabs
      tabs={[
        { name: 'index', label: 'tabHome', icon: 'home' },
        { name: 'requests', label: 'tabRequests', icon: 'pen' },
        { name: 'orders', label: 'tabOrders', icon: 'bag' },
        { name: 'account', label: 'tabAccount', icon: 'user' },
      ]}
    />
  );
}
