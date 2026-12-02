# Como colocar o modo online para funcionar

O Netlify hospeda só o site. O modo online precisa de um servidor Node (`server.js`) ligado o tempo todo.
O jeito mais simples é hospedar **tudo no Render** (gratuito), no mesmo endereço.
Cada sala aceita até **4 jogadores**. Em **Sessão online**, escolha **Battle Royale** para saltar do avião, procurar equipamentos e disputar a rodada; escolha **Cidade Livre** para explorar e fazer missões.
O campo **Endereço do servidor** usa automaticamente o mesmo endereço onde o jogo foi aberto quando fica vazio. O navegador não pode descobrir o IP privado de outro computador por conta própria; na rede local, o anfitrião abre o endereço da máquina uma vez e os demais jogadores abrem exatamente o mesmo endereço.

## Opção A (recomendada): jogo e online no Render
1. Crie uma conta em render.com e clique em **New → Web Service**.
2. Conecte o repositório `faz-o-l-game` no GitHub.
3. O arquivo `render.yaml` já preenche tudo. Se pedir manualmente: Build `npm install && npm run build`, Start `node server.js`.
4. Quando terminar, abra o endereço `https://...onrender.com`. O canto da tela deve mostrar **"N NO DISTRITO"**.
   O plano gratuito dorme depois de um tempo parado; o primeiro acesso demora cerca de um minuto.

## Opção B: site no Netlify e servidor no Render
1. Suba o servidor no Render como acima.
2. No Render, em Environment, crie `ALLOWED_ORIGINS` com o endereço do Netlify (ex.: `https://meujogo.netlify.app`).
3. No Netlify, em Environment variables, crie `VITE_MULTIPLAYER_URL` com o endereço do Render e faça um novo deploy.
   Também é possível informar o endereço do Render no campo **Endereço do servidor** em **Sessão online**. Esse campo fica salvo no navegador de cada jogador.

O cliente usa o próprio endereço como servidor online quando `VITE_MULTIPLAYER_URL` não está definido. Isso funciona na Opção A e no desenvolvimento com o proxy do Vite; num site estático do Netlify, informe o endereço do Render pela variável ou pelo campo da sessão online. O indicador **ONLINE INDISPONÍVEL** significa que o cliente ainda não conseguiu conectar ao servidor.

## Jogar pela mesma rede (LAN)
1. No computador que será o anfitrião, abra a pasta do projeto e execute `npm install` e depois `npm start`.
2. Libere o Node.js na rede privada do Firewall do Windows, se o Windows perguntar.
3. O anfitrião encontra o endereço local do computador nas configurações de rede do Windows e abre `http://IP-DO-COMPUTADOR:3001` (por exemplo, `http://192.168.1.10:3001`). Os outros jogadores abrem o mesmo endereço no navegador.
4. Em **Sessão online**, deixe o endereço do servidor vazio. Todos estarão usando automaticamente o servidor do endereço aberto.

## Testar
Abra o jogo em duas abas (ou dois aparelhos), escolha **Sessão online → Entrar na cidade** nas duas. Cada uma deve ver o outro jogador.
Teste local no mesmo computador: `npm start` e abra `http://localhost:3001` em duas abas.

## Voz e chat
- **Voz:** tecla V (ou direcional → no controle) liga o microfone. O navegador pede permissão uma vez. Só funciona em endereço https (o Render e o Netlify já são). O áudio entre jogadores usa WebRTC com STUN; algumas redes corporativas ou operadoras exigem um servidor TURN.
- **Texto:** tecla T. No controle, o direcional ↓ abre frases rápidas (A envia).
- **Achar um amigo:** abra Pausa → Online e toque em Rastrear (marca no mapa e no minimapa) ou Ir até (teleporta até ele). O minimapa mostra amigos mesmo longe, com uma seta na borda.
- As teclas e os botões de voz, chat e celular podem ser trocados em Pausa → Configurações.
