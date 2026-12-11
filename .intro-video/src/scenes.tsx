// مشاهد فيديو التمهيد
import React from 'react';
import {AbsoluteFill, Freeze, Img, OffthreadVideo, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Bg, Burst, C, FloatingQ, GRAD, Sfx, Words, fontFamily} from './ui';

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/* ===================== 1) الافتتاحية ===================== */
export const Opening: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const drop = spring({frame: f - 4, fps, config: {damping: 8, stiffness: 120}});
  const line = interpolate(f, [34, 60], [0, 1], {...clamp, easing: (t) => 1 - Math.pow(1 - t, 3)});
  const zoom = interpolate(f, [0, 110], [1.08, 1]);
  return (
    <AbsoluteFill>
      <Bg />
      <FloatingQ count={10} opacity={0.1} />
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', transform: `scale(${zoom})`}}>
        <div style={{fontSize: 150, transform: `translateY(${(1 - drop) * -500}px) rotate(${(1 - drop) * -40 + Math.sin(f / 10) * 4}deg)`, filter: 'drop-shadow(0 0 40px rgba(124,92,255,.8))'}}>🎬</div>
        <Words text="شاهدي جيدًا… وفكّري" start={14} stagger={7} size={120} weight={900} glow="rgba(124,92,255,.9)" from="zoom" />
        <div style={{height: 8, width: 760 * line, borderRadius: 8, background: GRAD, boxShadow: `0 0 30px ${C.cyan}`, margin: '10px 0 30px'}} />
        <Words text="ما الذي يجمع هذه اللقطات؟ 🤔" start={48} stagger={4} size={58} weight={600} color={C.cyanL} />
      </AbsoluteFill>
      <Sfx at={2} name="whoosh" volume={0.6} />
      <Sfx at={12} name="pop" volume={0.6} />
      <Sfx at={34} name="draw" volume={0.4} />
    </AbsoluteFill>
  );
};

/* ===================== 2) لقطة من الواقع (فيديو أو صورة) ===================== */
export const MediaScene: React.FC<{src: string; video: boolean; q: string; aspect: number; playFrames: number; rate: number; tilt?: number}> = ({src, video, q, aspect, playFrames, rate, tilt = 1}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const enter = spring({frame: f, fps, config: {damping: 15, stiffness: 90, mass: 1.1}});
  const maxW = 1500, maxH = 740;
  const w = Math.min(maxW, maxH * aspect), h = w / aspect;
  const rotY = interpolate(enter, [0, 1], [-55 * tilt, 0]) + Math.sin(f / 45) * 4;
  const rotX = interpolate(enter, [0, 1], [18, 0]) + Math.cos(f / 55) * 2.5;
  const sc = interpolate(enter, [0, 1], [0.55, 1]) * (1 + f * 0.0006);

  const media = (style: React.CSSProperties) =>
    video ? (
      <Freeze frame={playFrames - 2} active={f >= playFrames - 2}>
        <OffthreadVideo src={staticFile(src)} playbackRate={rate} muted style={style} />
      </Freeze>
    ) : (
      <Img src={staticFile(src)} style={{...style, transform: `scale(${1.02 + f * 0.0012})`}} />
    );

  // خط مسح يتحرك على اللقطة + أقواس «رصد» في الزوايا
  const scanY = ((f - 14) % 55) / 55;
  const br = spring({frame: f - 16, fps, config: {damping: 12}});
  const inset = interpolate(br, [0, 1], [-70, 22]);
  const corner = (pos: React.CSSProperties, rot: number) => (
    <div style={{position: 'absolute', width: 70, height: 70, ...pos, borderTop: `7px solid ${C.cyan}`, borderRight: `7px solid ${C.cyan}`, borderRadius: '0 18px 0 0',
      transform: `rotate(${rot}deg)`, opacity: br, filter: `drop-shadow(0 0 12px ${C.cyan})`}} />
  );

  // شريط السؤال
  const cap = spring({frame: f - 20, fps, config: {damping: 11, stiffness: 120}});
  const emojiWob = Math.sin(f / 6) * 14;

  return (
    <AbsoluteFill style={{overflow: 'hidden', background: C.bg2}}>
      <AbsoluteFill style={{filter: 'blur(48px) brightness(.42) saturate(1.3)', transform: 'scale(1.25)'}}>
        {media({width: '100%', height: '100%', objectFit: 'cover'})}
      </AbsoluteFill>
      <AbsoluteFill style={{background: 'radial-gradient(ellipse at center, transparent 30%, rgba(5,7,22,.85) 100%)'}} />
      <FloatingQ count={10} opacity={0.13} />

      <AbsoluteFill style={{perspective: 1800, alignItems: 'center', paddingTop: 50}}>
        <div style={{width: w, height: h, position: 'relative', transform: `rotateY(${rotY}deg) rotateX(${rotX}deg) scale(${sc})`, opacity: Math.min(1, enter * 1.6)}}>
          <div style={{position: 'absolute', inset: 0, borderRadius: 30, overflow: 'hidden', boxShadow: `0 40px 120px rgba(0,0,0,.7), 0 0 0 3px rgba(34,211,238,.55), 0 0 60px rgba(34,211,238,.35)`}}>
            {media({width: '100%', height: '100%', objectFit: 'cover'})}
            {f > 14 && (
              <div style={{position: 'absolute', left: 0, right: 0, top: `${scanY * 100}%`, height: 140, transform: 'translateY(-100%)',
                background: 'linear-gradient(180deg, transparent, rgba(34,211,238,.28))', borderBottom: `4px solid ${C.cyanL}`, boxShadow: `0 6px 30px ${C.cyan}`}} />
            )}
            <div style={{position: 'absolute', inset: 0, backgroundImage: 'linear-gradient(rgba(34,211,238,.07) 1px,transparent 1px),linear-gradient(90deg,rgba(34,211,238,.07) 1px,transparent 1px)', backgroundSize: '40px 40px', opacity: br}} />
          </div>
          {corner({top: inset, right: inset}, 0)}
          {corner({bottom: inset, right: inset}, 90)}
          {corner({bottom: inset, left: inset}, 180)}
          {corner({top: inset, left: inset}, 270)}
        </div>
      </AbsoluteFill>

      <AbsoluteFill style={{justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 46}}>
        <div style={{direction: 'rtl', display: 'flex', alignItems: 'center', gap: 26, padding: '22px 60px', borderRadius: 999,
          background: 'rgba(11,16,48,.9)', border: `3px solid ${C.cyan}`, boxShadow: `0 0 50px rgba(34,211,238,.5)`,
          transform: `translateY(${(1 - cap) * 220}px) scale(${interpolate(cap, [0, 1], [0.7, 1])})`}}>
          <Words text={q} start={26} stagger={5} size={70} weight={800} />
          <span style={{fontSize: 74, display: 'inline-block', transform: `rotate(${emojiWob}deg) scale(${spring({frame: f - 45, fps, config: {damping: 6}})})`}}>🤔</span>
        </div>
      </AbsoluteFill>

      <Sfx at={0} name="whoosh" volume={0.7} />
      <Sfx at={16} name="blip" volume={0.35} />
      <Sfx at={20} name="pop" volume={0.6} />
      <Sfx at={45} name="pop" volume={0.45} />
    </AbsoluteFill>
  );
};

/* ===================== 3) الجسر: مين يفكّر هنا؟ ===================== */
export const Bridge: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const big = spring({frame: f, fps, config: {damping: 7, stiffness: 60}});
  return (
    <AbsoluteFill>
      <Bg />
      {[0, 1, 2, 3].map((i) => {
        const p = ((f + i * 18) % 72) / 72;
        return <div key={i} style={{position: 'absolute', left: 960 - 900 * p, top: 540 - 900 * p, width: 1800 * p, height: 1800 * p, borderRadius: '50%',
          border: `3px solid ${i % 2 ? C.cyan : C.violetL}`, opacity: (1 - p) * 0.5}} />;
      })}
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center'}}>
        <div style={{position: 'absolute', fontFamily, fontWeight: 900, fontSize: 900, lineHeight: 1, backgroundImage: GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
          opacity: 0.22 * big, transform: `scale(${big}) rotate(${Math.sin(f / 14) * 12}deg)`, filter: 'blur(2px)'}}>؟</div>
        <Words text="مين يفكّر هنا؟" start={8} stagger={9} size={150} weight={900} glow="rgba(34,211,238,.9)" from="zoom" />
        <div style={{fontSize: 140, marginTop: 10, transform: `scale(${spring({frame: f - 40, fps, config: {damping: 6}})}) rotate(${Math.sin(f / 7) * 10}deg)`}}>🧐</div>
      </AbsoluteFill>
      <Sfx at={0} name="whoosh" volume={0.7} />
      <Sfx at={8} name="pop" volume={0.6} />
      <Sfx at={17} name="pop" volume={0.6} />
      <Sfx at={26} name="pop" volume={0.6} />
      <Sfx at={40} name="chime" volume={0.4} />
    </AbsoluteFill>
  );
};

/* ===================== أدوات مشهد المنطق ===================== */
const Card: React.FC<{x: number; y: number; w: number; h: number; enter: number; tag?: string; tagColor?: string; mode?: 'slide' | 'flip' | 'pop'; glow?: number; children: React.ReactNode}> = ({x, y, w, h, enter, tag, tagColor = C.pink, mode = 'slide', glow = 0, children}) => {
  const t = mode === 'slide' ? `translateX(${(1 - enter) * 420}px)` : mode === 'flip' ? `perspective(1400px) rotateY(${(1 - enter) * 100}deg)` : `scale(${enter})`;
  return (
    <div style={{position: 'absolute', left: x - w / 2, top: y - h / 2, width: w, height: h, transform: t, opacity: Math.min(1, enter * 1.5)}}>
      <div style={{position: 'absolute', inset: 0, borderRadius: 34, background: 'linear-gradient(145deg, rgba(30,27,75,.92), rgba(11,16,48,.92))',
        border: `3px solid ${tagColor}`, boxShadow: `0 30px 80px rgba(0,0,0,.55), 0 0 ${30 + glow * 70}px ${tagColor}${glow ? 'CC' : '66'}`, overflow: 'hidden'}}>
        {children}
      </div>
      {tag && (
        <div style={{position: 'absolute', top: -34, right: 40, padding: '6px 34px', borderRadius: 999, background: tagColor, color: '#0B1030',
          fontFamily, fontWeight: 900, fontSize: 44, boxShadow: `0 0 30px ${tagColor}`}}>{tag}</div>
      )}
    </div>
  );
};

/** سهم يُرسم من نقطة لنقطة مع نقطة مضيئة تسير عليه */
const Arrow: React.FC<{d: string; len: number; p: number; color?: string}> = ({d, len, p, color = C.cyan}) => {
  const {width, height} = useVideoConfig();
  return (
    <svg width={width} height={height} style={{position: 'absolute', left: 0, top: 0, overflow: 'visible'}}>
      <defs>
        <marker id={`h${color}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill={color} opacity={p >= 0.98 ? 1 : 0} />
        </marker>
      </defs>
      <path d={d} fill="none" stroke={color} strokeWidth={9} strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)}
        markerEnd={`url(#h${color})`} style={{filter: `drop-shadow(0 0 14px ${color})`}} />
    </svg>
  );
};
const PathDot: React.FC<{pts: [number, number][]; p: number}> = ({pts, p}) => {
  if (p <= 0 || p >= 1) return null;
  const seg = (pts.length - 1) * p, i = Math.min(pts.length - 2, Math.floor(seg)), k = seg - i;
  const x = pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, y = pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k;
  return <div style={{position: 'absolute', left: x - 18, top: y - 18, width: 36, height: 36, borderRadius: '50%', background: '#fff', boxShadow: `0 0 30px 12px ${C.cyan}`}} />;
};

const Header: React.FC<{text: string}> = ({text}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const s = spring({frame: f - 2, fps, config: {damping: 13}});
  return (
    <div style={{position: 'absolute', top: 70, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - s) * -120}px)`, opacity: s}}>
      <div style={{fontFamily, fontWeight: 800, fontSize: 56, color: C.ink, padding: '12px 46px', borderRadius: 999, background: 'rgba(124,92,255,.2)', border: `2px solid ${C.violetL}`, direction: 'rtl'}}>{text}</div>
    </div>
  );
};
const T: React.FC<{size?: number; color?: string; children: React.ReactNode}> = ({size = 62, color = C.ink, children}) => (
  <div style={{position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', direction: 'rtl', fontFamily, fontWeight: 800, fontSize: size, color, textAlign: 'center', padding: '0 40px', lineHeight: 1.4}}>{children}</div>
);

/* ===================== 4) المنطق (أ): المطر والمظلة ===================== */
export const LogicRain: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const c1 = spring({frame: f - 12, fps, config: {damping: 14}});
  const ap = interpolate(f, [50, 78], [0, 1], {...clamp, easing: (t) => t * t * (3 - 2 * t)});
  const c2 = spring({frame: f - 80, fps, config: {damping: 11, stiffness: 90}});
  const umb = spring({frame: f - 92, fps, config: {damping: 5, stiffness: 120}});
  const glow = f > 92 ? 0.5 + 0.5 * Math.sin((f - 92) / 6) : 0;
  const rule = spring({frame: f - 135, fps, config: {damping: 12}});
  return (
    <AbsoluteFill>
      <Bg dim={0.2} />
      <Header text="💭 كيف اتّخذ القرار؟" />
      <Card x={1390} y={520} w={680} h={330} enter={c1} tag="إذا" tagColor={C.pink}>
        {new Array(34).fill(0).map((_, i) => {
          const x = random(`r${i}`) * 680, sp = 14 + random(`rs${i}`) * 10;
          const y = ((f * sp + random(`ry${i}`) * 400) % 420) - 60;
          return <div key={i} style={{position: 'absolute', left: x, top: y, width: 4, height: 36, borderRadius: 4, background: 'linear-gradient(180deg,transparent,#7DD3FC)', transform: 'rotate(12deg)', opacity: 0.7}} />;
        })}
        <div style={{position: 'absolute', top: 18, left: 0, right: 0, textAlign: 'center', fontSize: 90, transform: `translateX(${Math.sin(f / 20) * 20}px)`}}>🌧️</div>
        <div style={{position: 'absolute', bottom: 46, left: 0, right: 0, textAlign: 'center', fontFamily, fontWeight: 800, fontSize: 66, color: C.ink, direction: 'rtl'}}>كانت السماء تمطر</div>
      </Card>
      <Arrow d="M 1030 520 L 900 520" len={130} p={ap} />
      <PathDot pts={[[1030, 520], [900, 520]]} p={ap} />
      <Card x={540} y={520} w={640} h={330} enter={c2} tag="إذن" tagColor={C.cyan} mode="flip" glow={glow}>
        <div style={{position: 'absolute', top: 24, left: 0, right: 0, textAlign: 'center', fontSize: 130, transform: `scale(${umb}) rotate(${(1 - umb) * -60 + Math.sin(f / 9) * 8}deg)`}}>☂️</div>
        <div style={{position: 'absolute', bottom: 46, left: 0, right: 0, textAlign: 'center', fontFamily, fontWeight: 800, fontSize: 66, color: C.cyanL, direction: 'rtl'}}>آخذ مظلة</div>
      </Card>
      <div style={{position: 'absolute', bottom: 120, left: 0, right: 0, display: 'flex', justifyContent: 'center', opacity: rule, transform: `translateY(${(1 - rule) * 60}px)`}}>
        <div style={{direction: 'rtl', fontFamily, fontWeight: 800, fontSize: 60, color: C.ink, padding: '16px 56px', borderRadius: 24, background: 'rgba(255,255,255,.06)', border: '2px dashed rgba(167,176,218,.6)'}}>
          <span style={{color: C.pink}}>إذا</span> … <span style={{color: C.cyan}}>⟵ إذن</span> …
        </div>
      </div>
      <Burst at={92} x={540} y={470} n={26} dist={380} />
      <Sfx at={0} name="whoosh" volume={0.6} />
      <Sfx at={12} name="whoosh" volume={0.5} />
      <Sfx at={50} name="draw" volume={0.6} />
      <Sfx at={84} name="pop" volume={0.7} />
      <Sfx at={92} name="chime" volume={0.6} />
      <Sfx at={135} name="blip" volume={0.5} />
    </AbsoluteFill>
  );
};

/* ===================== 5) المنطق (ب): سارة حاضرة ===================== */
export const LogicSara: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const p1 = spring({frame: f - 10, fps, config: {damping: 14}});
  const p2 = spring({frame: f - 62, fps, config: {damping: 14}});
  const lines = interpolate(f, [92, 118], [0, 1], {...clamp, easing: (t) => t * t * (3 - 2 * t)});
  const node = spring({frame: f - 116, fps, config: {damping: 6}});
  const ap = interpolate(f, [122, 142], [0, 1], {...clamp, easing: (t) => t * t * (3 - 2 * t)});
  const res = spring({frame: f - 140, fps, config: {damping: 10}});
  const stamp = spring({frame: f - 172, fps, config: {damping: 9, stiffness: 160}});
  const shake = f >= 172 && f < 184 ? Math.sin(f * 3) * (184 - f) * 0.8 : 0;
  return (
    <AbsoluteFill style={{transform: `translate(${shake}px, ${shake * 0.5}px)`}}>
      <Bg dim={0.2} />
      <Header text="💭 وهنا؟" />
      <Card x={1400} y={390} w={840} h={180} enter={p1} tagColor={C.pink}><T size={56}>كل طالبات الفصل حاضرات</T></Card>
      <Card x={1400} y={680} w={840} h={180} enter={p2} tagColor={C.pink}><T size={56}>سارة من طالبات الفصل</T></Card>
      <Arrow d="M 975 390 C 935 390, 945 535, 905 535" len={260} p={lines} color={C.violetL} />
      <Arrow d="M 975 680 C 935 680, 945 535, 905 535" len={260} p={lines} color={C.violetL} />
      <div style={{position: 'absolute', left: 880 - 34, top: 535 - 34, width: 68, height: 68, borderRadius: '50%', background: GRAD, transform: `scale(${node})`, boxShadow: `0 0 50px ${C.violetL}`}} />
      <Arrow d="M 845 535 L 760 535" len={85} p={ap} />
      <Card x={440} y={535} w={600} h={290} enter={res} tag="إذن" tagColor={C.cyan} mode="pop" glow={f > 172 ? 0.6 + 0.4 * Math.sin(f / 6) : 0}>
        <T size={70} color={C.cyanL}>سارة حاضرة</T>
      </Card>
      <div style={{position: 'absolute', left: 440 - 330, top: 535 - 230, fontSize: 150, transform: `scale(${interpolate(stamp, [0, 1], [3, 1])}) rotate(${(1 - stamp) * -50 + 8}deg)`, opacity: stamp > 0.02 ? 1 : 0}}>✅</div>
      <Burst at={172} x={190} y={400} />
      <Sfx at={0} name="whoosh" volume={0.6} />
      <Sfx at={10} name="whoosh" volume={0.45} />
      <Sfx at={62} name="whoosh" volume={0.45} />
      <Sfx at={92} name="draw" volume={0.6} />
      <Sfx at={116} name="pop" volume={0.7} />
      <Sfx at={140} name="pop" volume={0.7} />
      <Sfx at={172} name="chime" volume={0.7} />
    </AbsoluteFill>
  );
};

/* ===================== 6) الختام: ما عنوان درسنا؟ ===================== */
export const Finale: React.FC = () => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const cam = interpolate(f, [0, 300], [1.12, 1]);
  const q = spring({frame: f - 78, fps, config: {damping: 6, stiffness: 100}});
  const flash = interpolate(f, [128, 132, 150], [0, 0.7, 0], clamp);
  return (
    <AbsoluteFill>
      <Bg dim={0.35} />
      <AbsoluteFill style={{background: `radial-gradient(circle at 50% 45%, rgba(124,92,255,${0.25 + 0.1 * Math.sin(f / 10)}), transparent 55%)`}} />
      <FloatingQ count={16} opacity={0.12} />
      <AbsoluteFill style={{justifyContent: 'center', alignItems: 'center', transform: `scale(${cam})`}}>
        <div style={{direction: 'rtl', display: 'flex', alignItems: 'center', gap: 40, marginTop: -60}}>
          <Words text="آلة…" start={8} size={140} weight={900} glow="rgba(124,92,255,.9)" from="zoom" />
          <Words text="تفكّر بطريقة…" start={30} stagger={16} size={140} weight={900} glow="rgba(124,92,255,.9)" from="zoom" />
          <div style={{fontFamily, fontWeight: 900, fontSize: 220, lineHeight: 1, backgroundImage: GRAD, WebkitBackgroundClip: 'text', backgroundClip: 'text', color: 'transparent',
            transform: `translateY(${(1 - q) * -700}px) rotate(${Math.sin(f / 8) * 14}deg) scale(${1 + 0.06 * Math.sin(f / 5)})`, filter: `drop-shadow(0 0 30px ${C.pink})`}}>؟</div>
        </div>
        <div style={{marginTop: 50}}>
          <Words text="ما عنوان درسنا اليوم؟" start={130} stagger={6} size={104} weight={900} gradient from="up" />
        </div>
      </AbsoluteFill>
      <Burst at={130} x={960} y={700} n={48} dist={760} />
      <AbsoluteFill style={{background: '#fff', opacity: flash}} />
      <Sfx at={0} name="whoosh" volume={0.6} />
      <Sfx at={8} name="pop" volume={0.6} />
      <Sfx at={30} name="pop" volume={0.6} />
      <Sfx at={46} name="pop" volume={0.6} />
      <Sfx at={60} name="riser" volume={0.6} />
      <Sfx at={80} name="pop" volume={0.8} />
      <Sfx at={128} name="reveal" volume={0.9} />
    </AbsoluteFill>
  );
};
