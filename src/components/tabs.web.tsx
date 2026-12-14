import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT, type Key } from '@/i18n';
import { useWide } from '@/lib/wide';
import { colors, fonts } from '@/theme';
import { Logo } from './Logo';
import { Glass } from './Glass';
import { Icon, type IconName } from './Icon';
import { Txt } from './ui';

type Tab = { name: string; label: Key; icon: IconName; badge?: number; hidden?: boolean; sf?: unknown; md?: string };
type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Laptops: a side menu with the logo, like most web apps. */
function SideMenu({ props, tabs }: { props: BarProps; tabs: Tab[] }) {
  const { t } = useT();
  const { state, emitter, navigateToTab } = props;
  return (
    <View accessibilityRole="tablist" style={{ width: 232, paddingTop: 28, paddingHorizontal: 16, gap: 4, borderRightWidth: 1, borderColor: colors.line, backgroundColor: colors.ivory }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: 12, marginBottom: 24 }}>
        <Logo size={36} wordmark={false} />
        <Txt v="h3" style={{ marginLeft: 10, fontFamily: fonts.logo }}>aangan</Txt>
      </View>
      {state.routes.map((route, i) => {
        const tab = tabs.find((x) => x.name === route.name);
        if (!tab || tab.hidden) return null;
        const active = state.index === i;
        const tint = active ? colors.emerald : colors.inkMuted;
        const go = () => {
          const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!active && !e.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            aria-selected={active}
            onPress={go}
            style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => ({
              flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44, paddingHorizontal: 12, borderRadius: 12,
              backgroundColor: active ? 'rgba(15,77,59,0.08)' : hovered ? 'rgba(15,77,59,0.04)' : 'transparent',
              opacity: pressed ? 0.75 : 1,
            })}
          >
            <Icon name={tab.icon} size={22} color={tint} strokeWidth={1.5} />
            <Txt v={active ? 'bodyBold' : 'body'} color={active ? colors.ink : colors.inkMuted} style={{ flex: 1 }}>{t(tab.label)}</Txt>
            {!!tab.badge && (
              <View style={{ minWidth: 20, height: 20, borderRadius: 10, backgroundColor: colors.saffron, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 }}>
                <Txt v="label" color={colors.onSaffron} style={{ fontSize: 11, lineHeight: 13, letterSpacing: 0, textTransform: 'none' }}>{tab.badge}</Txt>
              </View>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Phone-size browsers: a frosted floating bar in the spirit of iOS 26. Phones use the system bar (tabs.tsx). */
function TabBar({ props, tabs }: { props: BarProps; tabs: Tab[] }) {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const wide = useWide();
  const { state, emitter, navigateToTab } = props;
  if (wide) return null; // laptops use the top bar (web/TopBar)
  return (
    <View accessibilityRole="tablist" style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 12) }}>
    <Glass style={{ borderRadius: 30, paddingVertical: 4, paddingHorizontal: 6, flexDirection: 'row' }}>
      {state.routes.map((route, i) => {
        const tab = tabs.find((x) => x.name === route.name);
        if (!tab || tab.hidden) return null;
        const active = state.index === i;
        const tint = active ? colors.emerald : colors.inkMuted;
        const go = () => {
          const e = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!active && !e.defaultPrevented) navigateToTab(route.key);
        };
        return (
          <Pressable
            key={route.key}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            aria-selected={active}
            accessibilityLabel={t(tab.label)}
            onPress={go}
            style={({ pressed }) => [{
              flex: 1,
              minHeight: 52, borderRadius: 26, backgroundColor: active ? 'rgba(15,77,59,0.08)' : 'transparent',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 4,
              opacity: pressed ? 0.75 : 1,
            }]}
          >
            <View>
              <Icon name={tab.icon} size={22} color={tint} strokeWidth={1.5} />
              {!!tab.badge && (
                <View style={{
                  position: 'absolute',
                  top: -4,
                  right: -10,
                  minWidth: 16,
                  height: 16,
                  borderRadius: 8,
                  backgroundColor: colors.saffron,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingHorizontal: 3,
                }}>
                  <Txt v="label" color={colors.onSaffron} style={{ fontSize: 10, lineHeight: 12, letterSpacing: 0, textTransform: 'none' }}>{tab.badge}</Txt>
                </View>
              )}
            </View>
            <Txt v="label" color={tint} numberOfLines={1} style={{ fontSize: 11, letterSpacing: 0, fontWeight: '500', textTransform: 'none' }}>
              {t(tab.label)}
            </Txt>
          </Pressable>
        );
      })}
    </Glass>
    </View>
  );
}

export function AppTabs({ tabs }: { tabs: Tab[] }) {
  const { t } = useT();
  const wide = useWide();
  return (
    <Tabs screenOptions={{ headerShown: false, freezeOnBlur: true, tabBarPosition: 'bottom' }} tabBar={(props) => <TabBar props={props} tabs={tabs} />}>
      {tabs.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: t(tab.label), href: tab.hidden ? null : undefined }} />
      ))}
    </Tabs>
  );
}
