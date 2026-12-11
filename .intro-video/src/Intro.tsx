// تركيب فيديو التمهيد: المشاهد بالترتيب مع انتقالات متحركة
import React from 'react';
import {AbsoluteFill, Html5Audio, Sequence, interpolate, staticFile} from 'remotion';
import {TransitionSeries, springTiming, linearTiming} from '@remotion/transitions';
import {slide} from '@remotion/transitions/slide';
import {wipe} from '@remotion/transitions/wipe';
import {flip} from '@remotion/transitions/flip';
import {cube} from '@remotion/transitions/cube';
import {iris} from '@remotion/transitions/iris';
import {clockWipe} from '@remotion/transitions/clock-wipe';
import {Bridge, Finale, LogicRain, LogicSara, MediaScene, Opening} from './scenes';

export const FPS = 30;
const RATE = 0.75;                                     // تبطيء المقاطع الحقيقية
const play = (sec: number) => Math.ceil((sec / RATE) * FPS);
const FACE = play(3.3077), VAC = play(4.2163);
const TR = 20;                                         // طول الانتقال بالإطارات
export const SCENES = [135, FACE + 45, 165, VAC + 36, 100, 220, 250, 300];
const START = SCENES.map((_, i) => SCENES.slice(0, i).reduce((a, b) => a + b, 0) - TR * i);

/** التعليق الصوتي (صوت Rehab من ElevenLabs): [ملف, رقم المشهد, الإطار داخل المشهد] */
const VO: [string, number, number][] = [
  ['1_open', 0, 6], ['2_face', 1, 12], ['3_rec', 2, 14], ['4_vac', 3, 14], ['5_bridge', 4, 6],
  ['6_rain', 5, 8], ['7_sara', 6, 8], ['8_final', 7, 6], ['9_title', 7, 128],
];
export const TOTAL = SCENES.reduce((a, b) => a + b, 0) - TR * (SCENES.length - 1);

const W = 1920, H = 1080;
const st = springTiming({config: {damping: 200}, durationInFrames: TR});
const lt = linearTiming({durationInFrames: TR});

export const Intro: React.FC = () => (
  <AbsoluteFill style={{background: '#050716'}}>
    <Html5Audio src={staticFile('sfx/pad.wav')} volume={(f) => interpolate(f, [0, 30, TOTAL - 60, TOTAL], [0, 0.32, 0.32, 0], {extrapolateRight: 'clamp'})} />
    {VO.map(([file, sc, at]) => (
      <Sequence key={file} from={START[sc] + at} layout="none">
        <Html5Audio src={staticFile(`vo/${file}.mp3`)} volume={1} />
      </Sequence>
    ))}
    <TransitionSeries>
      <TransitionSeries.Sequence durationInFrames={SCENES[0]}><Opening /></TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={iris({width: W, height: H})} timing={lt} />
      <TransitionSeries.Sequence durationInFrames={SCENES[1]}>
        <MediaScene src="faceId.mov" video aspect={1344 / 1736} playFrames={FACE} rate={RATE} q="كيف عرفني؟" />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={cube({direction: 'from-left'})} timing={st} />
      <TransitionSeries.Sequence durationInFrames={SCENES[2]}>
        <MediaScene src="recommenation.png" video={false} aspect={1400 / 933} playFrames={0} rate={1} q="كيف عرف وش أحب أشوف؟" tilt={-1} />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={flip({direction: 'from-left'})} timing={st} />
      <TransitionSeries.Sequence durationInFrames={SCENES[3]}>
        <MediaScene src="vaccum.mov" video aspect={2940 / 1736} playFrames={VAC} rate={RATE} q="مين قال لها وين تروح؟" />
      </TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={clockWipe({width: W, height: H})} timing={lt} />
      <TransitionSeries.Sequence durationInFrames={SCENES[4]}><Bridge /></TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={slide({direction: 'from-bottom'})} timing={st} />
      <TransitionSeries.Sequence durationInFrames={SCENES[5]}><LogicRain /></TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={wipe({direction: 'from-left'})} timing={lt} />
      <TransitionSeries.Sequence durationInFrames={SCENES[6]}><LogicSara /></TransitionSeries.Sequence>
      <TransitionSeries.Transition presentation={iris({width: W, height: H})} timing={lt} />
      <TransitionSeries.Sequence durationInFrames={SCENES[7]}><Finale /></TransitionSeries.Sequence>
    </TransitionSeries>
  </AbsoluteFill>
);
