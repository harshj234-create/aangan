import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { cancelAnimation, useAnimatedStyle, useSharedValue, withRepeat, withTiming } from 'react-native-reanimated';
import type { Order, OrderStatus } from '@/data/types';
import { useT, type Key } from '@/i18n';
import { duration, easeStandard, pulse, useReduceMotion } from '@/lib/motion';
import { colors } from '@/theme';
import { Row, Txt } from './ui';

const FLOW: OrderStatus[] = ['placed', 'accepted', 'making', 'ready', 'delivered', 'completed'];

function PulseDot({ active, done }: { active: boolean; done: boolean }) {
  const reduce = useReduceMotion();
  const op = useSharedValue(1);
  useEffect(() => {
    if (active && !reduce) {
      op.value = withRepeat(
        withTiming(pulse.minOpacity, { duration: pulse.duration, easing: easeStandard }),
        -1,
        true,
      );
    } else {
      cancelAnimation(op);
      op.value = withTiming(1, { duration: duration.fast });
    }
  }, [active, reduce, op]);
  const style = useAnimatedStyle(() => ({ opacity: op.value }));
  return (
    <Animated.View style={[{
      width: 26, height: 26, borderRadius: 13,
      backgroundColor: done ? colors.emerald : colors.line,
      alignItems: 'center', justifyContent: 'center',
    }, style]}>
      {done && <Txt v="label" color={colors.ivory}>✓</Txt>}
    </Animated.View>
  );
}

export function OrderTimeline({ order }: { order: Order }) {
  const { t, ago } = useT();
  const current = FLOW.indexOf(order.status);
  const reached = (s: OrderStatus) => order.history.find((h) => h.status === s);
  return (
    <>
      {FLOW.map((s, i) => {
        const h = reached(s);
        const done = i <= current;
        const active = i === current && order.status !== 'completed';
        return (
          <Row key={s} gap={12}>
            <PulseDot active={active} done={done} />
            <Txt v={active ? 'bodyBold' : 'body'} color={done ? colors.ink : colors.inkMuted} style={{ flex: 1 }}>
              {s === 'placed' ? t('orderPlaced') : s === 'delivered' && order.mode === 'pickup' ? t('pickedUp') : t(`st_${s}` as Key)}
            </Txt>
            {h && <Txt v="small" color={colors.inkMuted}>{ago(h.at)}</Txt>}
          </Row>
        );
      })}
    </>
  );
}
