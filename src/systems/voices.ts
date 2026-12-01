import { getAudioMix, isAudioEnabled } from './audio';

/** Vozes dos personagens. Se existir o arquivo /voices/<personagem>/<id>.mp3, ele toca; senão usa a voz do navegador com timbre próprio. */
export type VoiceProfile = { key: string; pitch: number; rate: number; female: boolean };
export const VOICE_PROFILES: VoiceProfile[] = [
  // SpeechSynthesis does not sound natural with large pitch/rate changes. Keep
  // each character recognizable through a small, comfortable variation.
  { key: 'helena', pitch: 1.04, rate: 0.96, female: true }, { key: 'duarte', pitch: 0.98, rate: 0.94, female: false }, { key: 'marina', pitch: 1.08, rate: 1.01, female: true },
  { key: 'carla', pitch: 1.02, rate: 1.02, female: true }, { key: 'ze', pitch: 0.96, rate: 0.98, female: false }, { key: 'tavinho', pitch: 1.02, rate: 1.03, female: false },
  { key: 'ramos', pitch: 0.93, rate: 0.94, female: false }, { key: 'brandao', pitch: 0.97, rate: 0.95, female: false }, { key: 'cambista', pitch: 1.01, rate: 1.02, female: false },
  { key: 'seguranca', pitch: 0.92, rate: 0.96, female: false }, { key: 'bia', pitch: 1.06, rate: 1.0, female: true },
];
const NAME_TO_KEY: [RegExp, string][] = [[/helena/i, 'helena'], [/duarte/i, 'duarte'], [/marina/i, 'marina'], [/carla/i, 'carla'], [/z[eé]/i, 'ze'], [/tavinho/i, 'tavinho'], [/ramos/i, 'ramos'], [/brand[aã]o|secret[aá]rio/i, 'brandao'], [/cambista/i, 'cambista'], [/seguran/i, 'seguranca'], [/bia/i, 'bia']];
const FEMALE_NAMES = /dona|célia|lúcia|nina|marta|elisa|sônia|bia/i;

export function hashText(text: string) { let h = 5381; for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
export function voiceKeyFor(speaker: string) { return NAME_TO_KEY.find(([re]) => re.test(speaker))?.[1] ?? `morador-${speaker.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}`; }
export function voiceLineId(speaker: string, text: string) { return hashText(`${voiceKeyFor(speaker)}|${text}`); }

const missing = new Set<string>(); let current: HTMLAudioElement | null = null;
export function stopVoice() { if (current) { current.pause(); current = null; } if (typeof window !== 'undefined' && 'speechSynthesis' in window) window.speechSynthesis.cancel(); }

function synth(speaker: string, text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const key = voiceKeyFor(speaker); const profile = VOICE_PROFILES.find((item) => item.key === key); const female = profile?.female ?? FEMALE_NAMES.test(speaker);
  const voices = window.speechSynthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('pt'));
  const femaleVoices = voices.filter((voice) => /maria|francisca|luciana|helena|female|feminina|thalita/i.test(voice.name));
  const maleVoices = voices.filter((voice) => /ant[oô]nio|daniel|jo[aã]o|male|masculina|ricardo/i.test(voice.name));
  const pool = female ? femaleVoices : maleVoices;
  // Prefer a matching Brazilian Portuguese voice; if the OS exposes no gender
  // labels, use its first Portuguese voice instead of a random, harsh timbre.
  const brazilian = voices.filter((voice) => voice.lang.toLowerCase() === 'pt-br');
  const list = pool.length ? pool : (brazilian.length ? brazilian : voices);
  const seed = parseInt(hashText(key), 36);
  const utterance = new SpeechSynthesisUtterance(text); utterance.lang = 'pt-BR'; utterance.voice = list.length ? list[seed % list.length] : null;
  utterance.pitch = profile?.pitch ?? (female ? 1.04 : 0.96); utterance.rate = profile?.rate ?? 0.98; utterance.volume = getAudioMix().master;
  window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance);
}

export function speakCharacter(speaker: string, text: string) {
  stopVoice(); if (!isAudioEnabled()) return;
  const key = voiceKeyFor(speaker); const id = voiceLineId(speaker, text); const url = `/voices/${key}/${id}.mp3`;
  if (missing.has(url)) { synth(speaker, text); return; }
  const audio = new Audio(url); audio.volume = Math.min(1, getAudioMix().master); current = audio;
  audio.addEventListener('error', () => { missing.add(url); if (current === audio) { current = null; synth(speaker, text); } }, { once: true });
  audio.play().catch(() => { missing.add(url); if (current === audio) { current = null; synth(speaker, text); } });
}
