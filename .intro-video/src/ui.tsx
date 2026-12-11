// عناصر مشتركة: الخط، الخلفية المتحركة، الكلمات النابضة، الجزيئات
import React, {useMemo} from 'react';
import {AbsoluteFill, interpolate, random, spring, useCurrentFrame, useVideoConfig, Html5Audio, Sequence, staticFile} from 'remotion';
import {loadFont} from '@remotion/google-fonts/Alexandria';

export const {fontFamily} = loadFont('normal', {weights: ['500', '700', '800', '900'], subsets: ['arabic', 'latin']});

export const C = {
  bg1: '#0B1030', bg2: '#050716', ink: '#EEF1FF', muted: '#A7B0DA',
  cyan: '#22D3EE', cyanL: '#A5F3FC', violet: '#7C5CFF', violetL: '#A78BFA', pink: '#F472B6',
};
export const GRAD = 'linear-gradient(90deg,#22D3EE,#A78BFA 50%,#F472B6)';

/** مؤثر صوتي عند إطار معيّن داخل المشهد */
export const Sfx: React.FC<{at: number; name: string; volume?: number}> = ({at, name, volume = 1}) => (
  <Sequence from={at} layout="none">
    <Html5Audio src={staticFile(`sfx/${name}.wav`)} volume={volume * 0.6} />
  </Sequence>
);

/** الخلفية: تدرّج + توهّجات تتحرك + شبكة تنزلق + شبكة عصبية حية */
export const Bg: React.FC<{dim?: number}> = ({dim = 0}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  const nodes = useMemo(
    () => new Array(42).fill(0).map((_, i) => ({
      x: random(`x${i}`) * width, y: random(`y${i}`) * height,
      p: random(`p${i}`) * Math.PI * 2, s: 0.4 + random(`s${i}`) * 0.8,
    })),
    [width, height],
  );
  const pts = nodes.map((n) => ({
    x: n.x + Math.sin(f / 70 * n.s + n.p) * 60,
    y: n.y + Math.cos(f / 90 * n.s + n.p) * 45,
    r: 2.5 + 1.8 * (0.5 + 0.5 * Math.sin(f / 12 + n.p)),
  }));
  const lines: React.ReactNode[] = [];
  for (let i = 0; i < pts.length; i++)
    for (let j = i + 1; j < pts.length; j++) {
      const d = Math.hypot(pts[i].x - pts[j].x, pts[i].y - pts[j].y);
      if (d < 300) lines.push(<line key={`${i}-${j}`} x1={pts[i].x} y1={pts[i].y} x2={pts[j].x} y2={pts[j].y} stroke="#94A3FF" strokeOpacity={(1 - d / 300) * 0.22} strokeWidth={1.2} />);
    }
  const g = (x: number, y: number, r: number, c: string) => (
    <div style={{position: 'absolute', left: x - r, top: y - r, width: r * 2, height: r * 2, borderRadius: '50%', background: `radial-gradient(circle, ${c}, transparent 70%)`}} />
  );
  return (
    <AbsoluteFill style={{background: `linear-gradient(160deg, ${C.bg1} 0%, #070A1C 60%, ${C.bg2} 100%)`, overflow: 'hidden'}}>
      {g(width * 0.12 + Math.sin(f / 60) * 80, height * 0.1 + Math.cos(f / 70) * 60, 760, 'rgba(124,92,255,.45)')}
      {g(width * 0.9 + Math.cos(f / 55) * 90, height * 0.9 + Math.sin(f / 65) * 50, 820, 'rgba(34,211,238,.28)')}
      {g(width * 0.88 + Math.sin(f / 80) * 60, height * 0.08, 520, 'rgba(236,72,153,.22)')}
      <AbsoluteFill style={{
        backgroundImage: 'linear-gradient(rgba(148,163,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(148,163,255,.08) 1px,transparent 1px)',
        backgroundSize: '64px 64px', backgroundPosition: `${f * 0.8}px ${f * 0.5}px`,
        maskImage: 'radial-gradient(ellipse at center,#000 20%,transparent 75%)', WebkitMaskImage: 'radial-gradient(ellipse at center,#000 20%,transparent 75%)',
      }} />
      <svg width={width} height={height} style={{position: 'absolute'}}>
        {lines}
        {pts.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r={p.r} fill={i % 3 ? C.cyanL : C.violetL} opacity={0.55} />)}
      </svg>
      {dim > 0 && <AbsoluteFill style={{background: `rgba(3,5,15,${dim})`}} />}
    </AbsoluteFill>
  );
};

/** علامات استفهام تطفو للأعلى */
export const FloatingQ: React.FC<{count?: number; opacity?: number}> = ({count = 14, opacity = 0.16}) => {
  const f = useCurrentFrame();
  const {width, height} = useVideoConfig();
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      {new Array(count).fill(0).map((_, i) => {
        const sp = 0.6 + random(`qs${i}`) * 1.4;
        const y = height + 150 - ((f * sp * 2.2 + random(`qy${i}`) * (height + 300)) % (height + 300));
        const x = random(`qx${i}`) * width + Math.sin(f / 30 + i) * 30;
        const size = 50 + random(`qz${i}`) * 110;
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, fontFamily, fontWeight: 900, fontSize: size, color: i % 2 ? C.cyan : C.violetL,
            opacity, transform: `rotate(${Math.sin(f / 25 + i) * 25}deg)`, textShadow: `0 0 30px ${C.cyan}`}}>؟</div>
        );
      })}
    </AbsoluteFill>
  );
};

/** نص تظهر كلماته واحدة واحدة بحركة نابضة (ارتداد + وضوح من الضبابية) */
export const Words: React.FC<{
  text: string; start?: number; stagger?: number; size: number; color?: string; gradient?: boolean;
  weight?: number; glow?: string; from?: 'up' | 'down' | 'zoom'; style?: React.CSSProperties;
}> = ({text, start = 0, stagger = 5, size, color = C.ink, gradient, weight = 800, glow, from = 'up', style}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const words = text.split(' ');
  return (
    <div style={{direction: 'rtl', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: size * 0.28, ...style}}>
      {words.map((w, i) => {
        const s = spring({frame: f - start - i * stagger, fps, config: {damping: 11, stiffness: 140, mass: 0.8}});
        const o = interpolate(f - start - i * stagger, [0, 6], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
        const ty = from === 'up' ? (1 - s) * size * 0.9 : from === 'down' ? (s - 1) * size * 0.9 : 0;
        const sc = from === 'zoom' ? interpolate(s, [0, 1], [2.2, 1]) : interpolate(s, [0, 1], [0.6, 1]);
        const blur = (1 - Math.min(1, s)) * 18;
        return (
          <span key={i} style={{
            display: 'inline-block', fontFamily, fontWeight: weight, fontSize: size, lineHeight: 1.35, opacity: o,
            transform: `translateY(${ty}px) scale(${sc})`, filter: `blur(${Math.max(0, blur)}px)`,
            ...(gradient ? {backgroundImage: GRAD, backgroundSize: '200% 100%', backgroundPosition: `${(f * 2) % 200}% 0`, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent'} : {color}),
            textShadow: glow && !gradient ? `0 0 40px ${glow}` : undefined,
          }}>{w}</span>
        );
      })}
    </div>
  );
};

/** انفجار شرارات من نقطة */
export const Burst: React.FC<{at: number; x: number; y: number; n?: number; dist?: number}> = ({at, x, y, n = 36, dist = 520}) => {
  const f = useCurrentFrame() - at;
  if (f < 0 || f > 60) return null;
  const p = interpolate(f, [0, 45], [0, 1], {extrapolateRight: 'clamp', easing: (t) => 1 - Math.pow(1 - t, 3)});
  return (
    <AbsoluteFill style={{pointerEvents: 'none'}}>
      <div style={{position: 'absolute', left: x - 300 * p, top: y - 300 * p, width: 600 * p, height: 600 * p, borderRadius: '50%',
        border: `${6 * (1 - p)}px solid ${C.cyanL}`, opacity: 1 - p}} />
      {new Array(n).fill(0).map((_, i) => {
        const a = (i / n) * Math.PI * 2 + random(`ba${i}`) * 0.3;
        const d = dist * (0.5 + random(`bd${i}`) * 0.6) * p;
        const s = 8 + random(`bs${i}`) * 10;
        return <div key={i} style={{position: 'absolute', left: x + Math.cos(a) * d - s / 2, top: y + Math.sin(a) * d - s / 2, width: s, height: s,
          borderRadius: '50%', background: [C.cyan, C.pink, C.violetL, '#FDE68A'][i % 4], opacity: 1 - p, boxShadow: `0 0 18px ${C.cyan}`}} />;
      })}
    </AbsoluteFill>
  );
};
