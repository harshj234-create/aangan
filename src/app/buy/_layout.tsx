import { AppTabs } from '@/components/tabs';

export default function BuyerLayout() {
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
