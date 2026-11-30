# Vozes dos personagens

Cada personagem pode ter uma voz própria gerada por IA. O jogo já fala com **vozes diferentes do navegador** (tom e velocidade por personagem), e troca pela sua gravação automaticamente quando o arquivo existir.

## Passo a passo
1. Abra `roteiro-de-voz.csv` (ou `roteiro-de-voz.md`). Cada linha tem: personagem, **nome exato do arquivo**, voz sugerida e o texto.
2. Em uma ferramenta de voz com IA (por exemplo ElevenLabs), escolha **uma voz diferente para cada personagem**, seguindo a "voz sugerida".
3. Gere o áudio de cada texto e salve com o nome indicado, em **MP3**. Exemplo: `public/voices/helena/9k2fa1.mp3`.
4. Suba os arquivos junto com o jogo. Se uma fala não tiver arquivo, o jogo usa a voz do navegador só para ela.

## Importante
- O nome do arquivo depende do texto. Se você mudar uma frase no código, rode `node scripts/roteiro-vozes.mjs` para gerar o roteiro de novo.
- Use sempre vozes que você tenha direito de usar no seu jogo (confira a licença da ferramenta de IA).
- Para cada novo personagem, o roteiro cria uma pasta nova em `public/voices/`.
