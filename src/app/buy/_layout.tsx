import { AppTabs } from '@/components/tabs';

export default function BuyerLayout() {
  return (
    <AppTabs
      tabs={[
        { name: 'index', label: 'tabHome', icon: 'home', sf: { default: 'house', selected: 'house.fill' }, md: 'home' },
        { name: 'requests', label: 'tabRequests', icon: 'pen', sf: 'square.and.pencil', md: 'edit' },
        { name: 'orders', label: 'tabOrders', icon: 'bag', sf: { default: 'bag', selected: 'bag.fill' }, md: 'shopping_bag' },
        { name: 'account', label: 'tabAccount', icon: 'user', sf: { default: 'person.crop.circle', selected: 'person.crop.circle.fill' }, md: 'account_circle' },
      ]}
    />
  );
}
