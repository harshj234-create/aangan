import { AccountScreen } from '@/components/AccountScreen';
import { SignInGate } from '@/components/SignInGate';
import { useT } from '@/i18n';

export default function Account() {
  const { t } = useT();
  return <SignInGate title={t('account')} text="gateAccount"><AccountScreen /></SignInGate>;
}
