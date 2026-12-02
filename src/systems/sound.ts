import { audioNodes } from './audio';
import { Vector3, type Camera } from 'three';

/**
 * Sons do jogo. Cada som tenta primeiro um arquivo em /audio/<nome>.(mp3|ogg|wav); se não existir, usa um som sintetizado.
 * Veja AUDIO.md para a lista de nomes de arquivo aceitos.
 */
const samples = new Map<string, AudioBuffer | null | 'loading'>();
async function loadSample(name: string) {
  const nodes = audioNodes(); if (!nodes || samples.has(name)) return; samples.set(name, 'loading');
  for (const ext of ['mp3', 'ogg', 'wav']) {
    try {
      const response = await fetch(`/audio/${name}.${ext}`); const type = response.headers.get('content-type') ?? '';
      if (!response.ok || type.includes('text/html')) continue;
      samples.set(name, await nodes.audio.decodeAudioData(await response.arrayBuffer())); return;
    } catch { /* tenta a próxima extensão */ }
  }
  samples.set(name, null);
}
export const SAMPLE_NAMES = ['gun-pistol', 'gun-revolver', 'gun-rifle', 'gun-enemy', 'reload-pistol', 'reload-revolver', 'reload-rifle', 'empty-click', 'casing', 'impact-flesh', 'impact-concrete', 'impact-metal', 'punch',
  'step-asphalt-1', 'step-asphalt-2', 'step-asphalt-3', 'step-grass-1', 'step-grass-2', 'step-wood-1', 'step-wood-2', 'car-engine-loop', 'car-pass-1', 'car-pass-2', 'car-pass-3', 'car-horn', 'moto-pass-1',
  'dog-bark-1', 'dog-bark-2', 'dog-bark-3', 'dog-bark-4', 'cat-meow-1', 'ambience-day', 'ambience-night', 'rain-loop', 'siren-distant', 'stadium-crowd', 'bullet-whiz-1', 'bullet-whiz-2'];
export function preloadSamples() { for (const name of SAMPLE_NAMES) void loadSample(name); }
const ready = (name: string) => { const buffer = samples.get(name); if (buffer === undefined) void loadSample(name); return buffer instanceof AudioBuffer ? buffer : null; };

type PlayOptions = { volume?: number; rate?: number; loop?: boolean; at?: [number, number, number]; refDistance?: number; delay?: number };
function pannerAt(audio: AudioContext, at: [number, number, number], ref = 6) {
  const panner = audio.createPanner(); panner.panningModel = 'equalpower'; panner.distanceModel = 'inverse'; panner.refDistance = ref; panner.maxDistance = 220; panner.rolloffFactor = 1.35;
  if (panner.positionX) { panner.positionX.value = at[0]; panner.positionY.value = at[1]; panner.positionZ.value = at[2]; } else panner.setPosition(at[0], at[1], at[2]);
  return panner;
}
export function playSample(name: string, options: PlayOptions = {}) {
  const nodes = audioNodes(); const buffer = ready(name); if (!nodes || !buffer) return null;
  const { audio, bus } = nodes; const source = audio.createBufferSource(); source.buffer = buffer; source.loop = options.loop ?? false; source.playbackRate.value = options.rate ?? 1;
  const gain = audio.createGain(); gain.gain.value = options.volume ?? 1; source.connect(gain);
  if (options.at) gain.connect(pannerAt(audio, options.at, options.refDistance)).connect(bus); else gain.connect(bus);
  source.start(audio.currentTime + (options.delay ?? 0)); return { source, gain };
}

function env(gain: GainNode, now: number, peak: number, duration: number, attack = 0.002) {
  gain.gain.cancelScheduledValues(now); gain.gain.setValueAtTime(0.0001, now); gain.gain.linearRampToValueAtTime(peak, now + attack); gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
}
let reverb: ConvolverNode | null = null;
function getReverb() {
  const nodes = audioNodes(); if (!nodes) return null; if (reverb) return reverb;
  const { audio, bus } = nodes; const length = Math.floor(audio.sampleRate * 1.5); const ir = audio.createBuffer(2, length, audio.sampleRate);
  for (let channel = 0; channel < 2; channel++) { const data = ir.getChannelData(channel); for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 3.4; }
  reverb = audio.createConvolver(); reverb.buffer = ir; const out = audio.createGain(); out.gain.value = 0.5; reverb.connect(out).connect(bus); return reverb;
}
const SHOT = { pistol: { hp: 1900, crack: 0.62, f0: 230, f1: 70, dur: 0.13, tail: 0.26 }, revolver: { hp: 1100, crack: 0.9, f0: 160, f1: 36, dur: 0.26, tail: 0.55 }, rifle: { hp: 2400, crack: 0.8, f0: 290, f1: 85, dur: 0.11, tail: 0.42 } };
function synthShot(kind: keyof typeof SHOT, out: AudioNode, volume: number, delay = 0) {
  const nodes = audioNodes(); if (!nodes) return; const { audio, noise } = nodes; const p = SHOT[kind]; const now = audio.currentTime + delay; const tail = getReverb();
  const crack = audio.createBufferSource(); crack.buffer = noise; crack.playbackRate.value = 0.9 + Math.random() * 0.25;
  const hp = audio.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = p.hp; const gc = audio.createGain(); env(gc, now, p.crack * volume, 0.1);
  crack.connect(hp).connect(gc).connect(out); if (tail) { const send = audio.createGain(); send.gain.value = p.tail; gc.connect(send).connect(tail); } crack.start(now); crack.stop(now + 0.15);
  const mid = audio.createBufferSource(); mid.buffer = noise; const bp = audio.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 760; bp.Q.value = 0.8; const gm = audio.createGain(); env(gm, now, 0.42 * volume, 0.14);
  mid.connect(bp).connect(gm).connect(out); mid.start(now); mid.stop(now + 0.16);
  const body = audio.createOscillator(); body.type = 'sine'; body.frequency.setValueAtTime(p.f0, now); body.frequency.exponentialRampToValueAtTime(p.f1, now + p.dur);
  const gb = audio.createGain(); env(gb, now, 0.55 * volume, p.dur + 0.04); body.connect(gb).connect(out); body.start(now); body.stop(now + p.dur + 0.06);
}
export type GunKind = keyof typeof SHOT;
export function playWeaponShot(kind: GunKind, volume = 1) {
  if (playSample(`gun-${kind}`, { volume, rate: 0.96 + Math.random() * 0.08 })) return;
  const nodes = audioNodes(); if (nodes) synthShot(kind, nodes.bus, volume);
}
/** Tiro de outro personagem, com direção e distância. */
export function playEnemyShot(x: number, z: number, volume = 1) {
  if (playSample('gun-enemy', { at: [x, 1.4, z], volume, refDistance: 9 })) return;
  const nodes = audioNodes(); if (!nodes) return; const panner = pannerAt(nodes.audio, [x, 1.4, z], 9); panner.connect(nodes.bus); synthShot('pistol', panner, volume * 1.25);
}
export function playWhiz() {
  if (playSample(`bullet-whiz-${1 + Math.floor(Math.random() * 2)}`, { volume: 0.7 })) return;
  const nodes = audioNodes(); if (!nodes) return; const { audio, noise } = nodes; const now = audio.currentTime; const source = audio.createBufferSource(); source.buffer = noise;
  const bp = audio.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.setValueAtTime(3800, now); bp.frequency.exponentialRampToValueAtTime(1200, now + 0.16);
  const g = audio.createGain(); env(g, now, 0.18, 0.18, 0.02); source.connect(bp).connect(g).connect(nodes.bus); source.start(now); source.stop(now + 0.2);
}
export function playEmptyClick() {
  if (playSample('empty-click')) return; const nodes = audioNodes(); if (!nodes) return; const { audio } = nodes; const now = audio.currentTime;
  const osc = audio.createOscillator(); osc.type = 'square'; osc.frequency.value = 1700; const g = audio.createGain(); env(g, now, 0.07, 0.035); osc.connect(g).connect(nodes.bus); osc.start(now); osc.stop(now + 0.05);
}
export function playCasing() {
  if (playSample('casing', { delay: 0.22, volume: 0.6 })) return; const nodes = audioNodes(); if (!nodes) return; const { audio } = nodes; const now = audio.currentTime + 0.24;
  [0, 0.09, 0.15].forEach((d, i) => { const o = audio.createOscillator(); o.type = 'triangle'; o.frequency.value = 3400 - i * 380 + Math.random() * 200; const g = audio.createGain(); env(g, now + d, 0.035 / (i + 1), 0.07); o.connect(g).connect(nodes.bus); o.start(now + d); o.stop(now + d + 0.09); });
}
export function playWeaponReload(kind: GunKind) {
  if (playSample(`reload-${kind}`)) return; const nodes = audioNodes(); if (!nodes) return; const { audio, noise } = nodes; const total = kind === 'revolver' ? 2.2 : kind === 'rifle' ? 2.0 : 1.1;
  const hit = (delay: number, freq: number, vol: number, dur = 0.05) => {
    const now = audio.currentTime + delay; const o = audio.createOscillator(); o.type = 'square'; o.frequency.value = freq; const f = audio.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq * 1.4;
    const g = audio.createGain(); env(g, now, vol, dur); o.connect(f).connect(g).connect(nodes.bus); o.start(now); o.stop(now + dur + 0.02);
    const n = audio.createBufferSource(); n.buffer = noise; const ng = audio.createGain(); env(ng, now, vol * 0.8, 0.04); n.connect(ng).connect(nodes.bus); n.start(now); n.stop(now + 0.05);
  };
  hit(total * 0.1, 420, 0.07); hit(total * 0.45, 260, 0.09, 0.07); hit(total * 0.8, 520, 0.08);
  if (kind === 'rifle') hit(total * 0.92, 340, 0.1, 0.09);
  if (kind === 'revolver') [0.3, 0.38, 0.46, 0.54, 0.62].forEach((d) => hit(total * d, 700, 0.03, 0.03));
}
export function playImpactKind(kind: 'flesh' | 'hard', at?: [number, number, number]) {
  if (playSample(kind === 'flesh' ? 'impact-flesh' : 'impact-concrete', { at, volume: 0.9 })) return;
  const nodes = audioNodes(); if (!nodes) return; const { audio, noise } = nodes; const now = audio.currentTime; const out: AudioNode = nodes.bus;
  let dest = out; if (at) { const p = pannerAt(audio, at, 5); p.connect(out); dest = p; }
  const n = audio.createBufferSource(); n.buffer = noise; const f = audio.createBiquadFilter();
  if (kind === 'flesh') { f.type = 'lowpass'; f.frequency.value = 340; const g = audio.createGain(); env(g, now, 0.2, 0.13); n.connect(f).connect(g).connect(dest); const o = audio.createOscillator(); o.frequency.setValueAtTime(130, now); o.frequency.exponentialRampToValueAtTime(55, now + 0.1); const og = audio.createGain(); env(og, now, 0.22, 0.12); o.connect(og).connect(dest); o.start(now); o.stop(now + 0.14); }
  else { f.type = 'bandpass'; f.frequency.value = 2400; f.Q.value = 1.2; const g = audio.createGain(); env(g, now, 0.22, 0.09); n.connect(f).connect(g).connect(dest); const o = audio.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(1500 + Math.random() * 700, now); o.frequency.exponentialRampToValueAtTime(700, now + 0.08); const og = audio.createGain(); env(og, now, 0.05, 0.08); o.connect(og).connect(dest); o.start(now); o.stop(now + 0.1); }
  n.start(now); n.stop(now + 0.15);
}
/** Passos por superfície. Cai no passo sintetizado se não houver arquivo. */
export function playStep(running: boolean, surface: 'asphalt' | 'grass' | 'wood', fallback: (running: boolean) => void) {
  const index = 1 + Math.floor(Math.random() * (surface === 'asphalt' ? 3 : 2));
  if (playSample(`step-${surface}-${index}`, { volume: running ? 0.9 : 0.6, rate: 0.95 + Math.random() * 0.1 })) return; fallback(running);
}

const listenerDir = new Vector3();
export function setListener(camera: Camera) {
  const nodes = audioNodes(); if (!nodes) return; const l = nodes.audio.listener; camera.getWorldDirection(listenerDir); const p = camera.position;
  if (l.positionX) { l.positionX.value = p.x; l.positionY.value = p.y; l.positionZ.value = p.z; l.forwardX.value = listenerDir.x; l.forwardY.value = listenerDir.y; l.forwardZ.value = listenerDir.z; l.upX.value = 0; l.upY.value = 1; l.upZ.value = 0; }
  else { l.setPosition(p.x, p.y, p.z); l.setOrientation(listenerDir.x, listenerDir.y, listenerDir.z, 0, 1, 0); }
}

/* ---------- Ambiente da cidade ---------- */
type Ambience = { night: boolean; rain: boolean; inside: boolean };
let ambience: { master: GainNode; hum: GainNode; wind: GainNode; rain: GainNode; cricket: GainNode; timer: number; state: Ambience; sample: { day?: ReturnType<typeof playSample>; night?: ReturnType<typeof playSample>; rain?: ReturnType<typeof playSample> } } | null = null;
let nextChirp = 0; let nextSiren = 40;
export function startAmbience() {
  const nodes = audioNodes(); if (!nodes || ambience) return; const { audio, bus } = nodes;
  const buffer = audio.createBuffer(1, audio.sampleRate * 4, audio.sampleRate); const data = buffer.getChannelData(0); let last = 0;
  for (let i = 0; i < data.length; i++) { last = (last + (Math.random() * 2 - 1) * 0.04) / 1.02; data[i] = last * 6; }
  const white = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate); const w = white.getChannelData(0); for (let i = 0; i < w.length; i++) w[i] = Math.random() * 2 - 1;
  const master = audio.createGain(); master.gain.value = 0; master.connect(bus);
  const layer = (buf: AudioBuffer, type: BiquadFilterType, freq: number, q = 0.7) => { const s = audio.createBufferSource(); s.buffer = buf; s.loop = true; const f = audio.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = audio.createGain(); g.gain.value = 0; s.connect(f).connect(g).connect(master); s.start(); return g; };
  const hum = layer(buffer, 'lowpass', 240); const wind = layer(buffer, 'bandpass', 520, 0.4); const rain = layer(white, 'highpass', 1100);
  const cricket = audio.createGain(); cricket.gain.value = 0; const co = audio.createOscillator(); co.frequency.value = 4600; const pulse = audio.createOscillator(); pulse.type = 'square'; pulse.frequency.value = 24; const pg = audio.createGain(); pg.gain.value = 0.5; pulse.connect(pg).connect(cricket.gain); co.connect(cricket).connect(master); co.start(); pulse.start();
  ambience = { master, hum, wind, rain, cricket, timer: 0, state: { night: false, rain: false, inside: false }, sample: {} };
  master.gain.setTargetAtTime(1, audio.currentTime, 2);
  ambience.timer = window.setInterval(() => scheduleAmbientEvents(), 1000);
}
export function updateAmbience(state: Ambience) {
  const nodes = audioNodes(); if (!nodes || !ambience) return; const t = nodes.audio.currentTime; ambience.state = state;
  const outdoor = state.inside ? 0.25 : 1; const a = ambience;
  const day = ready('ambience-day'); const night = ready('ambience-night'); const rainSample = ready('rain-loop');
  if (day && !a.sample.day) a.sample.day = playSample('ambience-day', { loop: true, volume: 0 });
  if (night && !a.sample.night) a.sample.night = playSample('ambience-night', { loop: true, volume: 0 });
  if (rainSample && !a.sample.rain) a.sample.rain = playSample('rain-loop', { loop: true, volume: 0 });
  a.sample.day?.gain.gain.setTargetAtTime(state.night ? 0 : 0.7 * outdoor, t, 1.2); a.sample.night?.gain.gain.setTargetAtTime(state.night ? 0.7 * outdoor : 0, t, 1.2); a.sample.rain?.gain.gain.setTargetAtTime(state.rain ? 0.8 : 0, t, 1);
  a.hum.gain.setTargetAtTime((state.night ? 0.02 : 0.05) * outdoor * (a.sample.day || a.sample.night ? 0.4 : 1), t, 1);
  a.wind.gain.setTargetAtTime((state.rain ? 0.035 : 0.014) * outdoor, t, 1.5);
  a.rain.gain.setTargetAtTime(state.rain && !a.sample.rain ? (state.inside ? 0.025 : 0.075) : 0, t, 0.8);
  a.cricket.gain.setTargetAtTime(state.night && !state.rain && !a.sample.night ? 0.007 * outdoor : 0, t, 1.5);
}
function scheduleAmbientEvents() {
  const nodes = audioNodes(); if (!nodes || !ambience) return; const { audio, bus } = nodes; const s = ambience.state; const now = audio.currentTime;
  if (s.inside) return;
  if (!s.night && !s.rain && now > nextChirp) {
    nextChirp = now + 2 + Math.random() * 6; const pan = audio.createStereoPanner(); pan.pan.value = Math.random() * 2 - 1; pan.connect(bus);
    const count = 2 + Math.floor(Math.random() * 3); const base = 2600 + Math.random() * 1600;
    for (let i = 0; i < count; i++) { const t = now + i * 0.11; const o = audio.createOscillator(); o.frequency.setValueAtTime(base, t); o.frequency.exponentialRampToValueAtTime(base * 1.35, t + 0.07); const g = audio.createGain(); env(g, t, 0.014, 0.08, 0.01); o.connect(g).connect(pan); o.start(t); o.stop(t + 0.1); }
  }
  if (now > nextSiren && !s.rain) {
    nextSiren = now + 50 + Math.random() * 70;
    if (playSample('siren-distant', { at: [(Math.random() - 0.5) * 300, 4, (Math.random() - 0.5) * 300], volume: 0.5 })) return;
    const pan = audio.createStereoPanner(); pan.pan.value = Math.random() * 1.6 - 0.8; const g = audio.createGain(); g.gain.setValueAtTime(0.0001, now); g.gain.linearRampToValueAtTime(0.012, now + 1.5); g.gain.linearRampToValueAtTime(0.0001, now + 6);
    const o = audio.createOscillator(); o.type = 'sawtooth'; const lfo = audio.createOscillator(); lfo.frequency.value = 0.42; const lg = audio.createGain(); lg.gain.value = 170; o.frequency.value = 780; lfo.connect(lg).connect(o.frequency);
    const lp = audio.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400; o.connect(lp).connect(g).connect(pan).connect(bus); o.start(now); lfo.start(now); o.stop(now + 6.2); lfo.stop(now + 6.2);
  }
}

/* ---------- Trânsito (motor com direção, distância e efeito Doppler) ---------- */
export type TrafficVoiceCar = { x: number; z: number; vx: number; vz: number; moto: boolean };
export const trafficCars = new Map<number, TrafficVoiceCar>();
type EngineVoice = { osc: OscillatorNode; osc2: OscillatorNode; gain: GainNode; panner: PannerNode; wind: GainNode; car: number; passed: boolean; sample: ReturnType<typeof playSample> };
let engines: EngineVoice[] = []; const passedAt = new Map<number, number>();
function ensureEngines() {
  const nodes = audioNodes(); if (!nodes || engines.length) return; const { audio, bus, noise } = nodes;
  for (let i = 0; i < 4; i++) {
    const panner = pannerAt(audio, [0, 0, 0], 5); panner.connect(bus);
    const gain = audio.createGain(); gain.gain.value = 0; const lp = audio.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const osc = audio.createOscillator(); osc.type = 'sawtooth'; osc.frequency.value = 44; const osc2 = audio.createOscillator(); osc2.type = 'square'; osc2.frequency.value = 88; const g2 = audio.createGain(); g2.gain.value = 0.35;
    osc.connect(lp); osc2.connect(g2).connect(lp); lp.connect(gain).connect(panner); osc.start(); osc2.start();
    const tire = audio.createBufferSource(); tire.buffer = noise; tire.loop = true; const tf = audio.createBiquadFilter(); tf.type = 'bandpass'; tf.frequency.value = 900; const wind = audio.createGain(); wind.gain.value = 0; tire.connect(tf).connect(wind).connect(panner); tire.start();
    engines.push({ osc, osc2, gain, panner, wind, car: -1, passed: false, sample: null });
  }
}
export function updateTrafficAudio(lx: number, lz: number) {
  const nodes = audioNodes(); if (!nodes) return; ensureEngines(); const t = nodes.audio.currentTime;
  const near = [...trafficCars.entries()].map(([id, car]) => ({ id, car, d: Math.hypot(car.x - lx, car.z - lz) })).filter((item) => item.d < 95).sort((a, b) => a.d - b.d).slice(0, engines.length);
  engines.forEach((voice, index) => {
    const entry = near[index];
    if (!entry) { voice.gain.gain.setTargetAtTime(0, t, 0.2); voice.wind.gain.setTargetAtTime(0, t, 0.2); voice.car = -1; return; }
    const { car, d, id } = entry; const speed = Math.hypot(car.vx, car.vz); const radial = d > 0.1 ? ((car.vx * (lx - car.x) + car.vz * (lz - car.z)) / d) : 0;
    const doppler = Math.min(1.35, Math.max(0.74, 343 / (343 - radial * 3.2)));
    const base = (car.moto ? 82 : 46) + speed * (car.moto ? 4.2 : 3.2);
    voice.osc.frequency.setTargetAtTime(base * doppler, t, 0.06); voice.osc2.frequency.setTargetAtTime(base * 2.02 * doppler, t, 0.06);
    const p = voice.panner; if (p.positionX) { p.positionX.setTargetAtTime(car.x, t, 0.05); p.positionY.value = 0.7; p.positionZ.setTargetAtTime(car.z, t, 0.05); } else p.setPosition(car.x, 0.7, car.z);
    const fade = Math.max(0, 1 - d / 95); voice.gain.gain.setTargetAtTime((car.moto ? 0.2 : 0.17) * Math.min(1, speed / 3) * fade, t, 0.12); voice.wind.gain.setTargetAtTime(0.045 * Math.min(1, speed / 6) * fade, t, 0.15);
    if (voice.car !== id) { voice.car = id; voice.passed = false; }
    if (!voice.passed && d < 11 && (passedAt.get(id) ?? 0) < t - 6) { voice.passed = true; passedAt.set(id, t); if (Math.random() < 0.7) playSample(car.moto ? 'moto-pass-1' : `car-pass-${1 + Math.floor(Math.random() * 3)}`, { at: [car.x, 0.7, car.z], volume: 0.9, refDistance: 7 }); }
  });
}
export function playCarHorn(x: number, z: number) { if (!playSample('car-horn', { at: [x, 1, z], volume: 0.8 })) return; }

/* ---------- Animais ---------- */
export function playDogBark(x: number, z: number) {
  const index = 1 + Math.floor(Math.random() * 4); if (playSample(`dog-bark-${index}`, { at: [x, 0.6, z], volume: 1, refDistance: 4, rate: 0.92 + Math.random() * 0.2 })) return;
  const nodes = audioNodes(); if (!nodes) return; const { audio, noise } = nodes; const panner = pannerAt(audio, [x, 0.6, z], 4); panner.connect(nodes.bus); const barks = 1 + Math.floor(Math.random() * 3); const pitch = 0.85 + Math.random() * 0.4;
  for (let i = 0; i < barks; i++) {
    const t = audio.currentTime + i * 0.24; const o = audio.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(430 * pitch, t); o.frequency.exponentialRampToValueAtTime(230 * pitch, t + 0.13);
    const bp = audio.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1000; bp.Q.value = 1.1; const g = audio.createGain(); env(g, t, 0.34, 0.15, 0.008); o.connect(bp).connect(g).connect(panner); o.start(t); o.stop(t + 0.17);
    const n = audio.createBufferSource(); n.buffer = noise; const nf = audio.createBiquadFilter(); nf.type = 'highpass'; nf.frequency.value = 1500; const ng = audio.createGain(); env(ng, t, 0.1, 0.06); n.connect(nf).connect(ng).connect(panner); n.start(t); n.stop(t + 0.08);
  }
}
export function playCatMeow(x: number, z: number) {
  if (playSample('cat-meow-1', { at: [x, 0.4, z], volume: 0.8, refDistance: 3 })) return; const nodes = audioNodes(); if (!nodes) return; const { audio } = nodes; const panner = pannerAt(audio, [x, 0.4, z], 3); panner.connect(nodes.bus);
  const t = audio.currentTime; const o = audio.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(620, t); o.frequency.linearRampToValueAtTime(980, t + 0.18); o.frequency.linearRampToValueAtTime(560, t + 0.5);
  const f = audio.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = 2; const g = audio.createGain(); env(g, t, 0.16, 0.5, 0.06); o.connect(f).connect(g).connect(panner); o.start(t); o.stop(t + 0.55);
}
