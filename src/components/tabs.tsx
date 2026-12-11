import { NativeTabs } from 'expo-router/unstable-native-tabs';
import type { SFSymbol } from 'sf-symbols-typescript';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';
import type { IconName } from './Icon';

type Sf = SFSymbol | { default?: SFSymbol; selected: SFSymbol };
type Tab = { name: string; label: Key; sf: Sf; md: string; icon: IconName; badge?: number };

/** System tab bar: Liquid Glass on iOS 26+, Material 3 on Android. Emerald marks the selected tab. */
export function AppTabs({ tabs }: { tabs: Tab[] }) {
  const { t } = useT();
  return (
    <NativeTabs tintColor={colors.emerald} minimizeBehavior="onScrollDown">
      {tabs.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name} disableAutomaticContentInsets>
          <NativeTabs.Trigger.Icon sf={tab.sf} md={tab.md as never} />
          <NativeTabs.Trigger.Label>{t(tab.label)}</NativeTabs.Trigger.Label>
          {!!tab.badge && <NativeTabs.Trigger.Badge>{String(tab.badge)}</NativeTabs.Trigger.Badge>}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
