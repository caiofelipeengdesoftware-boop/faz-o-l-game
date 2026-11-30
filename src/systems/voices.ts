import { getAudioMix } from './audio';

/** Vozes dos personagens. Se existir o arquivo /voices/<personagem>/<id>.mp3, ele toca; senão usa a voz do navegador com timbre próprio. */
export type VoiceProfile = { key: string; pitch: number; rate: number; female: boolean };
export const VOICE_PROFILES: VoiceProfile[] = [
  { key: 'helena', pitch: 1.05, rate: 0.98, female: true }, { key: 'duarte', pitch: 0.68, rate: 0.9, female: false }, { key: 'marina', pitch: 1.3, rate: 1.04, female: true },
  { key: 'carla', pitch: 1.15, rate: 1.08, female: true }, { key: 'ze', pitch: 0.8, rate: 0.95, female: false }, { key: 'tavinho', pitch: 1.2, rate: 1.22, female: false },
  { key: 'ramos', pitch: 0.6, rate: 0.86, female: false }, { key: 'brandao', pitch: 0.75, rate: 0.88, female: false }, { key: 'cambista', pitch: 1.0, rate: 1.15, female: false },
  { key: 'seguranca', pitch: 0.55, rate: 0.9, female: false }, { key: 'bia', pitch: 1.35, rate: 1.0, female: true },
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
  const femaleVoices = voices.filter((voice) => /maria|francisca|luciana|helena|female|feminina|thalita/i.test(voice.name)); const maleVoices = voices.filter((voice) => !femaleVoices.includes(voice));
  const pool = (female ? femaleVoices : maleVoices); const list = pool.length ? pool : voices; const seed = parseInt(hashText(key), 36);
  const utterance = new SpeechSynthesisUtterance(text); utterance.lang = 'pt-BR'; utterance.voice = list.length ? list[seed % list.length] : null;
  utterance.pitch = profile?.pitch ?? (female ? 1.2 : 0.8 + (seed % 5) * 0.08); utterance.rate = profile?.rate ?? 0.95 + (seed % 4) * 0.05; utterance.volume = Math.min(1, getAudioMix().master + 0.2);
  window.speechSynthesis.cancel(); window.speechSynthesis.speak(utterance);
}

export function speakCharacter(speaker: string, text: string) {
  stopVoice(); const key = voiceKeyFor(speaker); const id = voiceLineId(speaker, text); const url = `/voices/${key}/${id}.mp3`;
  if (missing.has(url)) { synth(speaker, text); return; }
  const audio = new Audio(url); audio.volume = Math.min(1, getAudioMix().master + 0.15); current = audio;
  audio.addEventListener('error', () => { missing.add(url); if (current === audio) { current = null; synth(speaker, text); } }, { once: true });
  audio.play().catch(() => { missing.add(url); if (current === audio) { current = null; synth(speaker, text); } });
}
