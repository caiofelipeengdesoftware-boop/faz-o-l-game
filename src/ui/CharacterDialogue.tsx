import { useEffect } from 'react';
import { speakCharacter, stopVoice } from '../systems/voices';
import { useGameStore } from '../state';

export function CharacterDialogue({ onClose }: { onClose: () => void }) {
  const dialogue = useGameStore((state) => state.characterDialogue);
  useEffect(() => {
    if (!dialogue) return;
    speakCharacter(dialogue.speaker, dialogue.text);
    return () => stopVoice();
  }, [dialogue]);
  useEffect(() => {
    if (!dialogue) return;
    const onKey = (event: KeyboardEvent) => { if (['Enter', ' ', 'e', 'E', 'Escape'].includes(event.key)) { event.preventDefault(); onClose(); } };
    const onPad = () => onClose();
    window.addEventListener('keydown', onKey); window.addEventListener('pad:back', onPad);
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('pad:back', onPad); };
  }, [dialogue, onClose]);
  if (!dialogue) return null;
  return <section className="character-dialogue" data-pad-scope role="dialog" aria-live="polite" aria-label={`Fala de ${dialogue.speaker}`}>
    <div className="eyebrow">CONVERSA · REPÚBLICA DE AURORA</div>
    <div className="character-dialogue-row"><div className="speaker-mark">{dialogue.speaker.slice(0, 1)}</div><div><strong>{dialogue.speaker}</strong><p>{dialogue.text}</p></div></div>
    <button className="primary" data-pad-default onClick={onClose}>Continuar <span>↵</span></button>
    <small>Enter, E, A ou B pulam a conversa · voz própria de cada personagem</small>
  </section>;
}
