// Gera VOZES/roteiro-de-voz.csv com todas as falas do jogo, o nome do arquivo de cada uma e a voz sugerida.
// Uso: node scripts/roteiro-vozes.mjs
import { readFileSync, readdirSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const hashText = (text) => { let h = 5381; for (let i = 0; i < text.length; i++) h = ((h << 5) + h + text.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const NAME_TO_KEY = [[/helena/i, 'helena'], [/duarte/i, 'duarte'], [/marina/i, 'marina'], [/carla/i, 'carla'], [/z[eé]/i, 'ze'], [/tavinho/i, 'tavinho'], [/ramos/i, 'ramos'], [/brand[aã]o|secret[aá]rio/i, 'brandao'], [/cambista/i, 'cambista'], [/seguran/i, 'seguranca'], [/bia/i, 'bia']];
const keyFor = (speaker) => NAME_TO_KEY.find(([re]) => re.test(speaker))?.[1] ?? `morador-${speaker.toLowerCase().normalize('NFD').replace(/[^a-z]/g, '')}`;
const STYLE = {
  helena: 'Mulher, 40 e poucos anos, firme e justa, voz grave e controlada, ritmo médio', duarte: 'Homem, 50 anos, voz grave e cansada, fala pouco, ritmo lento',
  marina: 'Mulher, 30 anos, nervosa e baixa, voz aguda e rápida, medo na voz', carla: 'Mulher, 35 anos, repórter, voz clara e rápida, tom investigativo',
  ze: 'Homem, 55 anos, simpático, voz rouca de balcão, ritmo calmo', tavinho: 'Homem jovem, 20 anos, acelerado e assustado, voz aguda',
  ramos: 'Homem, 55 anos, voz grave e melosa, sorriso falso, ritmo lento', brandao: 'Homem, 60 anos, voz de poder, baixa e suave, ameaça educada',
  cambista: 'Homem, 35 anos, esperto e nervoso, fala rápida de rua', seguranca: 'Homem, 40 anos, muito grave e seco, poucas palavras', bia: 'Mulher, 25 anos, atendente simpática, voz doce e animada',
  narrador: 'Narrador de cinema, voz grave e cinematográfica, ritmo lento',
};
const walk = (dir) => readdirSync(dir).flatMap((name) => { const p = join(dir, name); return statSync(p).isDirectory() ? walk(p) : /\.(tsx?|ts)$/.test(name) ? [p] : []; });
const lines = new Map(); const add = (speaker, text, file) => { text = text.replace(/\\'/g, "'").replace(/\\n/g, ' ').trim(); if (!speaker || !text || text.length < 3) return; const key = keyFor(speaker); const id = hashText(`${key}|${text}`); lines.set(`${key}/${id}`, { key, id, speaker, text, file }); };
for (const file of walk('src')) {
  const src = readFileSync(file, 'utf8');
  for (const m of src.matchAll(/speaker: '((?:[^'\\]|\\.)*)', text: '((?:[^'\\]|\\.)*)'/g)) add(m[1], m[2], file);
  for (const m of src.matchAll(/showCharacterDialogue\('((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)'\)/g)) add(m[1], m[2], file);
  for (const m of src.matchAll(/speakCharacter\('((?:[^'\\]|\\.)*)', '((?:[^'\\]|\\.)*)'\)/g)) add(m[1], m[2], file);
  const names = src.match(/const NAMES = (\[[\s\S]*?\]);/); const texts = src.match(/const LINES = (\[[\s\S]*?\]);/);
  if (names && texts) { const n = new Function(`return ${names[1]}`)(); const t = new Function(`return ${texts[1]}`)(); n.forEach((name, i) => t[i] && add(name, t[i], file)); }
  for (const m of src.matchAll(/voice: '((?:[^'\\]|\\.)*)'/g)) add('Narrador', m[1], file);
}
const rows = [...lines.values()].sort((a, b) => a.key.localeCompare(b.key) || a.text.localeCompare(b.text));
const esc = (v) => `"${String(v).replace(/"/g, '""')}"`;
const csv = ['personagem,arquivo,voz_sugerida,texto', ...rows.map((r) => [esc(r.speaker), esc(`public/voices/${r.key}/${r.id}.mp3`), esc(STYLE[r.key] ?? 'Voz natural de morador da cidade, tom casual'), esc(r.text)].join(','))].join('\n');
writeFileSync('VOZES/roteiro-de-voz.csv', csv);
const md = ['# Roteiro de vozes', '', `Total: ${rows.length} falas, ${new Set(rows.map((r) => r.key)).size} personagens.`, '', ...[...new Set(rows.map((r) => r.key))].flatMap((key) => [`## ${key}`, `_Voz sugerida:_ ${STYLE[key] ?? 'Voz natural de morador'}`, '', ...rows.filter((r) => r.key === key).map((r) => `- \`public/voices/${key}/${r.id}.mp3\` — ${r.text}`), ''])].join('\n');
writeFileSync('VOZES/roteiro-de-voz.md', md);
console.log(`${rows.length} falas em ${new Set(rows.map((r) => r.key)).size} personagens`);
