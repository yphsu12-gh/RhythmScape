// 示意插圖（原創 SVG）。未來可替換為田野照片：在此依 id 回傳 <img>。
import type { IndoorActivityId, LandscapeId } from '../data/types';

const C = {
  sky: '#F3E9D8',
  sky2: '#E8EFE6',
  sage: '#8FA394',
  deep: '#4F6B58',
  clay: '#C0703F',
  claySoft: '#E7B998',
  ink: '#3A3F3C',
  sand: '#E9DCC4',
  cream: '#FBF8F2',
  red: '#B5513A',
  gold: '#D9A441',
};

export function LandscapeArt({ id, className = '' }: { id: LandscapeId; className?: string }) {
  return (
    <svg viewBox="0 0 320 180" className={className} role="img" aria-label="示意插圖" preserveAspectRatio="xMidYMid slice">
      {id === 'yonglian' && (
        <g>
          <rect width="320" height="180" fill={C.sky} />
          <circle cx="250" cy="45" r="22" fill={C.claySoft} opacity="0.8" />
          <rect x="0" y="140" width="320" height="40" fill={C.sand} />
          <rect x="85" y="80" width="150" height="60" fill={C.cream} stroke={C.ink} strokeWidth="2" />
          <path d="M60 82 Q160 40 260 82 L250 70 Q160 30 70 70 Z" fill={C.red} />
          <path d="M60 82 Q55 74 50 70 M260 82 Q265 74 270 70" stroke={C.red} strokeWidth="4" fill="none" strokeLinecap="round" />
          <path d="M95 60 Q160 28 225 60" stroke={C.gold} strokeWidth="3" fill="none" />
          <rect x="140" y="100" width="40" height="40" fill={C.red} opacity="0.85" />
          <rect x="100" y="95" width="25" height="30" fill={C.sage} opacity="0.5" />
          <rect x="195" y="95" width="25" height="30" fill={C.sage} opacity="0.5" />
          <path d="M40 150 v-12 M40 138 q-6 -10 0 -18 q6 8 0 18" stroke={C.clay} strokeWidth="2" fill="none" />
          <path d="M280 150 v-12 M280 138 q-6 -10 0 -18 q6 8 0 18" stroke={C.clay} strokeWidth="2" fill="none" />
        </g>
      )}
      {id === 'shenjiang' && (
        <g>
          <rect width="320" height="180" fill={C.sky} />
          <rect x="0" y="145" width="320" height="35" fill={C.sand} />
          {/* 神將（抽象剪影） */}
          <g transform="translate(150 30)">
            <circle cx="20" cy="22" r="20" fill={C.ink} />
            <path d="M0 16 q20 -24 40 0" fill={C.gold} />
            <rect x="-8" y="42" width="56" height="70" rx="14" fill={C.red} />
            <path d="M-8 60 q28 14 56 0" stroke={C.gold} strokeWidth="4" fill="none" />
            <rect x="0" y="110" width="12" height="8" fill={C.ink} />
            <rect x="28" y="110" width="12" height="8" fill={C.ink} />
          </g>
          {/* 鼓 */}
          <g transform="translate(40 95)">
            <ellipse cx="35" cy="10" rx="35" ry="10" fill={C.claySoft} />
            <rect x="0" y="10" width="70" height="40" fill={C.red} />
            <ellipse cx="35" cy="50" rx="35" ry="10" fill={C.red} />
            <line x1="60" y1="-25" x2="40" y2="5" stroke={C.ink} strokeWidth="4" strokeLinecap="round" />
          </g>
          <g stroke={C.clay} strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.7">
            <path d="M120 70 q8 10 0 20" />
            <path d="M130 62 q12 18 0 36" />
            <path d="M225 70 q-8 10 0 20" />
            <path d="M235 62 q-12 18 0 36" />
          </g>
        </g>
      )}
      {id === 'market' && (
        <g>
          <rect width="320" height="180" fill={C.sky} />
          <rect x="0" y="140" width="320" height="40" fill={C.sand} />
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${20 + i * 100} 60)`}>
              <path d="M0 20 L90 20 L80 0 L10 0 Z" fill={i % 2 ? C.sage : C.clay} />
              {[0, 1, 2, 3].map((k) => (
                <path key={k} d={`M${k * 22.5} 20 q11 12 22.5 0`} fill={i % 2 ? C.sage : C.clay} />
              ))}
              <rect x="5" y="55" width="80" height="25" fill={C.cream} stroke={C.ink} strokeWidth="1.5" />
              <circle cx="22" cy="52" r="8" fill={C.red} />
              <circle cx="40" cy="50" r="9" fill="#7BA05B" />
              <circle cx="60" cy="52" r="8" fill={C.gold} />
              <line x1="5" y1="20" x2="5" y2="80" stroke={C.ink} strokeWidth="1.5" />
              <line x1="85" y1="20" x2="85" y2="80" stroke={C.ink} strokeWidth="1.5" />
            </g>
          ))}
        </g>
      )}
      {id === 'street' && (
        <g>
          <rect width="320" height="180" fill={C.sky2} />
          <rect x="0" y="145" width="320" height="35" fill="#D8D2C4" />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i} transform={`translate(${i * 66} ${30 + (i % 2) * 12})`}>
              <rect x="0" y="0" width="62" height={115 - (i % 2) * 12} fill={i % 2 ? C.cream : '#EFE6D6'} stroke={C.ink} strokeWidth="1.2" />
              <rect x="8" y="12" width="18" height="16" fill={C.sage} opacity="0.6" />
              <rect x="36" y="12" width="18" height="16" fill={C.sage} opacity="0.6" />
              <rect x="8" y="40" width="46" height="10" fill={i % 2 ? C.clay : C.deep} />
              <rect x="10" y={78 - (i % 2) * 12} width="42" height="37" fill={C.ink} opacity="0.15" />
            </g>
          ))}
          <g stroke={C.cream} strokeWidth="3" strokeDasharray="14 10">
            <line x1="0" y1="165" x2="320" y2="165" />
          </g>
        </g>
      )}
      {id === 'park' && (
        <g>
          <rect width="320" height="180" fill={C.sky2} />
          <path d="M0 130 Q80 110 160 128 T320 122 V180 H0 Z" fill="#B9C9B4" />
          <path d="M0 150 Q120 135 320 152 V180 H0 Z" fill={C.sage} opacity="0.6" />
          {[
            [60, 70, 34],
            [150, 55, 42],
            [250, 72, 32],
          ].map(([x, y, r], i) => (
            <g key={i}>
              <rect x={x - 4} y={y + r - 6} width="8" height="40" fill="#7A5B43" />
              <circle cx={x} cy={y} r={r} fill={C.deep} opacity="0.85" />
              <circle cx={x - r * 0.4} cy={y + 6} r={r * 0.6} fill={C.sage} />
            </g>
          ))}
          <path d="M200 30 q6 -6 12 0 q6 -6 12 0" stroke={C.ink} strokeWidth="2" fill="none" />
          <path d="M100 25 q5 -5 10 0 q5 -5 10 0" stroke={C.ink} strokeWidth="2" fill="none" />
        </g>
      )}
      {id === 'home' && (
        <g>
          <rect width="320" height="180" fill={C.sky} />
          <rect x="0" y="140" width="320" height="40" fill="#D9C7A8" />
          <rect x="110" y="30" width="100" height="80" fill={C.sky2} stroke={C.ink} strokeWidth="3" />
          <line x1="160" y1="30" x2="160" y2="110" stroke={C.ink} strokeWidth="3" />
          <line x1="110" y1="70" x2="210" y2="70" stroke={C.ink} strokeWidth="3" />
          <path d="M120 40 q15 20 0 60" stroke={C.claySoft} strokeWidth="8" fill="none" opacity="0.6" />
          <rect x="230" y="95" width="50" height="45" rx="6" fill={C.clay} />
          <rect x="235" y="80" width="40" height="22" rx="6" fill={C.claySoft} />
          <circle cx="70" cy="115" r="16" fill={C.sage} />
          <rect x="62" y="125" width="16" height="15" fill={C.red} />
        </g>
      )}
    </svg>
  );
}

export function ActivityArt({ id, className = '' }: { id: IndoorActivityId; className?: string }) {
  const stroke = { stroke: C.deep, strokeWidth: 6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };
  return (
    <svg viewBox="0 0 100 100" className={className} role="img" aria-label="活動示意圖">
      <circle cx="50" cy="50" r="48" fill={C.sky} />
      {id === 'jog' && (
        <g>
          <circle cx="52" cy="20" r="8" fill={C.clay} />
          <path d="M52 30 L48 55" {...stroke} />
          <path d="M50 38 L36 46 M50 38 L64 32" {...stroke} />
          <path d="M48 55 L38 70 L40 82 M48 55 L60 66 L56 78" {...stroke} />
          <path d="M22 86 h56" stroke={C.claySoft} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {id === 'march' && (
        <g>
          <circle cx="50" cy="18" r="8" fill={C.clay} />
          <path d="M50 28 L50 56" {...stroke} />
          <path d="M50 36 L38 50 M50 36 L62 28" {...stroke} />
          <path d="M50 56 L48 84 M50 56 L64 62 L62 78" {...stroke} />
          <path d="M22 86 h56" stroke={C.claySoft} strokeWidth="3" strokeLinecap="round" />
        </g>
      )}
      {id === 'seated' && (
        <g>
          <path d="M30 40 V84 M30 62 H62 V84" stroke={C.clay} strokeWidth="5" strokeLinecap="round" fill="none" />
          <circle cx="42" cy="20" r="8" fill={C.clay} />
          <path d="M42 30 L42 58" {...stroke} />
          <path d="M42 38 L58 30 M42 38 L56 48" {...stroke} />
          <path d="M42 58 L64 58 L70 76 M42 58 L60 66 L62 82" {...stroke} />
        </g>
      )}
    </svg>
  );
}
