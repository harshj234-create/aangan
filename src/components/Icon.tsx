import { memo } from 'react';
import Svg, { Circle, Path } from 'react-native-svg';
import { colors } from '@/theme';

// A small set of line icons drawn here, so the app needs no icon font.
const paths: Record<string, string[]> = {
  home: ['M4 11l8-7 8 7', 'M6 10v10h12V10', 'M10 20v-6h4v6'],
  search: ['M11 18a7 7 0 1 0 0-14a7 7 0 0 0 0 14z', 'M20 20l-4-4'],
  bag: ['M6 8h12l-1 12H7z', 'M9 8a3 3 0 0 1 6 0'],
  pen: ['M4 20h4L19 9l-4-4L4 16z', 'M13 7l4 4'],
  user: ['M12 12a4 4 0 1 0 0-8a4 4 0 0 0 0 8z', 'M5 20c0-4 3-6 7-6s7 2 7 6'],
  chat: ['M5 5h14v10H9l-4 4z'],
  star: ['M12 4l2.4 5 5.6.8-4 3.9.9 5.5L12 16.6 7.1 19.2l.9-5.5-4-3.9 5.6-.8z'],
  plus: ['M12 5v14', 'M5 12h14'],
  minus: ['M5 12h14'],
  trash: ['M4 7h16', 'M10 4h4', 'M6 7l1 13h10l1-13', 'M10 11v6', 'M14 11v6'],
  check: ['M5 12l5 5 9-10'],
  clock: ['M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18z', 'M12 7v5l3 2'],
  store: ['M4 9l1.5-5h13L20 9', 'M4 9a2.7 2.7 0 0 0 5.3 0a2.7 2.7 0 0 0 5.4 0a2.7 2.7 0 0 0 5.3 0', 'M5 11v9h14v-9'],
  share: ['M12 15V4', 'M8 8l4-4 4 4', 'M5 13v6h14v-6'],
  download: ['M12 4v11', 'M8 11l4 4 4-4', 'M5 19h14'],
  receipt: ['M6 3h12v18l-3-2-3 2-3-2-3 2z', 'M9 8h6', 'M9 12h6', 'M9 16h3'],
  shield: ['M12 3l7 3v6c0 4-3 7-7 9c-4-2-7-5-7-9V6z', 'M9 12l2 2 4-4'],
  chevron: ['M9 5l7 7-7 7'],
  chevronDown: ['M6 9l6 6 6-6'],
  back: ['M15 5l-7 7 7 7'],
  flag: ['M6 21V4', 'M6 4h11l-2 4 2 4H6'],
  heart: ['M12 20s-7-4.3-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.7-7 10-7 10z'],
  camera: ['M4 8h3l2-3h6l2 3h3v11H4z', 'M12 16.5a3.5 3.5 0 1 0 0-7a3.5 3.5 0 0 0 0 7z'],
  pin: ['M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z', 'M12 12.5a2.5 2.5 0 1 0 0-5a2.5 2.5 0 0 0 0 5z'],
  bell: ['M6 9a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7', 'M10 20a2 2 0 0 0 4 0'],
  grid: ['M4 4h7v7H4z', 'M13 4h7v7h-7z', 'M4 13h7v7H4z', 'M13 13h7v7h-7z'],
  today: ['M4 6h16v14H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
  send: ['M4 12l16-8-6 16-2-7z'],
  x: ['M6 6l12 12', 'M18 6L6 18'],
  globe: ['M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18z', 'M3 12h18', 'M12 3c3 3 3 15 0 18', 'M12 3c-3 3-3 15 0 18'],
  pause: ['M9 5v14', 'M15 5v14'],
  refresh: ['M20 11a8 8 0 1 0-2.3 5.7', 'M20 5v6h-6'],
  info: ['M12 21a9 9 0 1 0 0-18a9 9 0 0 0 0 18z', 'M12 11v6', 'M12 7.5v.5'],
  truck: ['M3 7h11v9H3z', 'M14 10h4l3 3v3h-7', 'M7 19a2 2 0 1 0 0-4a2 2 0 0 0 0 4z', 'M17 19a2 2 0 1 0 0-4a2 2 0 0 0 0 4z'],
  admin: ['M12 3l7 3v6c0 4-3 7-7 9c-4-2-7-5-7-9V6z'],
  thumb: ['M7 11v9H4v-9z', 'M7 11l4-7a2 2 0 0 1 2 2v4h5a2 2 0 0 1 2 2l-1.5 6a2 2 0 0 1-2 2H7'],
  qr: ['M4 4h6v6H4z', 'M14 4h6v6h-6z', 'M4 14h6v6H4z', 'M14 14h2v2h-2z', 'M18 18h2v2h-2z', 'M14 18h2'],
  logout: ['M10 5H5v14h5', 'M14 8l4 4-4 4', 'M18 12H9'],
  cake: ['M4 20h16', 'M5 20v-7h14v7', 'M5 14.5c2.3 1.6 4.7 1.6 7 0s4.7-1.6 7 0', 'M12 10V7', 'M12 7c-1.1-1-1.1-2.2 0-3.4c1.1 1.2 1.1 2.4 0 3.4z'],
  sweet: ['M12 17a5 5 0 1 0 0-10a5 5 0 0 0 0 10z', 'M7.5 9.5L4 7v10l3.5-2.5', 'M16.5 9.5L20 7v10l-3.5-2.5'],
  bowl: ['M4 11h16a8 8 0 0 1-16 0z', 'M9 8c0-1.5 1-2 1-3.5', 'M14 8c0-1.5 1-2 1-3.5'],
  needle: ['M18 4L7 15', 'M19.5 2.5a1.5 1.5 0 0 1 2 2L20 6l-2-2z', 'M7 15l-3 5 5-3', 'M5 9c3-1 6 1 4 4s-6 5-5 8'],
  leaf: ['M5 19c0-8 5-14 15-14c0 10-6 15-14 15', 'M5 19l8-8'],
  gift: ['M4 10h16v10H4z', 'M3 7h18v3H3z', 'M12 7v13', 'M12 7c-2-4-6-2-4 0', 'M12 7c2-4 6-2 4 0'],
  brush: ['M14 4l6 6-8 8-6-6z', 'M6 12l-2 6 6-2'],
  sparkle: ['M12 3v4', 'M12 17v4', 'M3 12h4', 'M17 12h4', 'M6 6l2.5 2.5', 'M15.5 15.5L18 18', 'M18 6l-2.5 2.5', 'M8.5 15.5L6 18'],
};

export type IconName = keyof typeof paths;

function IconImpl({ name, size = 22, color = colors.ink, strokeWidth = 1.5, fill }: { name: IconName; size?: number; color?: string; strokeWidth?: number; fill?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      {paths[name].map((d, i) => (
        <Path key={i} d={d} stroke={color} strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" fill={i === 0 && fill ? fill : 'none'} />
      ))}
    </Svg>
  );
}

// The courtyard mark: a rounded square seen from above, a doorway gap, and a dot in the middle.
function LogoMarkImpl({
  size = 48,
  wall = colors.emerald,
  dot = colors.brandDot,
  showWall = true,
  showDot = true,
}: {
  size?: number;
  wall?: string;
  dot?: string;
  showWall?: boolean;
  showDot?: boolean;
}) {
  return (
    <Svg width={size} height={size} viewBox="12 12 76 76" fill="none">
      {showWall ? <Path d="M58 80H68Q80 80 80 68V32Q80 20 68 20H32Q20 20 20 32V68Q20 80 32 80H42" stroke={wall} strokeWidth={8} strokeLinecap="round" /> : null}
      {showDot ? <Circle cx={50} cy={50} r={7} fill={dot} /> : null}
    </Svg>
  );
}

export const Icon = memo(IconImpl);

export const LogoMark = memo(LogoMarkImpl);
