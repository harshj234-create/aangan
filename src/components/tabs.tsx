import { Tabs } from 'expo-router/js-tabs';
import type { ComponentProps } from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useT, type Key } from '@/i18n';
import { colors } from '@/theme';
import { Icon, type IconName } from './Icon';
import { Txt } from './ui';

type Tab = { name: string; label: Key; icon: IconName; badge?: number; hidden?: boolean };
type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Ivory tab bar with top hairline. Active = emerald icon + label; inactive = inkMuted. */
function TabBar({ props, tabs }: { props: BarProps; tabs: Tab[] }) {
  const { t } = useT();
  const insets = useSafeAreaInsets();
  const { state, emitter, navigateToTab } = props;
  return (
    <View style={{ backgroundColor: colors.ivory, borderTopWidth: 1, borderTopColor: colors.line, paddingBottom: Math.max(insets.bottom, 8), paddingTop: 8, paddingHorizontal: 8, flexDirection: 'row' }}>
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
            accessibilityLabel={t(tab.label)}
            onPress={go}
            style={({ pressed }) => [{
              flex: 1,
              minHeight: 52,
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
            <Txt v="label" color={tint} numberOfLines={1} style={{ fontSize: 11, letterSpacing: 0.4, textTransform: 'none' }}>
              {t(tab.label)}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export function AppTabs({ tabs }: { tabs: Tab[] }) {
  const { t } = useT();
  return (
    <Tabs screenOptions={{ headerShown: false, freezeOnBlur: true }} tabBar={(props) => <TabBar props={props} tabs={tabs} />}>
      {tabs.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{ title: t(tab.label), href: tab.hidden ? null : undefined }} />
      ))}
    </Tabs>
  );
}
