import { router, usePathname } from 'expo-router';
import type { ReactNode } from 'react';
import { Button, Empty, Screen } from '@/components/ui';
import { useMe } from '@/data/store';
import { useT, type Key } from '@/i18n';

/** Shows a tab's content to signed-in people, and a calm sign-in prompt to visitors. */
export function SignInGate({ title, text, children }: { title: string; text: Key; children: ReactNode }) {
  const { me } = useMe();
  const { t } = useT();
  const path = usePathname();
  if (me) return children;
  return (
    <Screen title={title} back={false} layout="full">
      <Empty icon="user" text={t(text)} action={<Button label={t('signIn')} onPress={() => router.push({ pathname: '/sign-in', params: { next: path } })} />} />
    </Screen>
  );
}
