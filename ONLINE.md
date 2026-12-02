# Multiplayer online

O projeto serve o jogo e o servidor Socket.IO pelo mesmo processo Node. O servidor aceita até **100 conexões por instância** por padrão (`MAX_PLAYERS`, limitado a 100). Esse é o limite configurado, não uma garantia de que qualquer hospedagem gratuita aguente 100 jogadores ao mesmo tempo; a capacidade real depende do plano e precisa de teste de carga antes de divulgar uma partida grande.

## Publicar manualmente

1. Mantenha `server.js`, `render.yaml`, `package.json`, `package-lock.json`, `src/` e `public/` juntos no projeto.
2. Para hospedar tudo no Render, crie um Web Service com o repositório e use o `render.yaml`. Se configurar à mão: Build `npm install && npm run build`; Start `node server.js`.
3. Abra a URL HTTPS do serviço. O caminho `/health` informa se o servidor está respondendo.
4. Para Netlify + Render, configure `VITE_MULTIPLAYER_URL` com a URL do serviço Render antes de compilar o site; no Render, configure `ALLOWED_ORIGINS` com a origem exata do site. Faça os uploads e a publicação manualmente na sua conta.

Se o campo **Endereço do servidor** ficar vazio, o jogo tenta conectar ao mesmo endereço aberto no navegador. Isso funciona quando o Render serve site e servidor juntos. Num site estático Netlify, preencha a URL do Render no campo ou configure a variável antes da build.

## Capacidade e sincronização

- `MAX_PLAYERS` define o limite da instância (1 a 100; padrão 100).
- `PLAYER_SYNC_RADIUS` define a distância para sincronizar avatares (80 a 240 metros; padrão 170).
- O jogo envia movimento a cada 100 ms e desenha no máximo 24 jogadores próximos ao dispositivo.
- O chat de voz faz conexões com até oito jogadores próximos, no mesmo modo e área. As conexões se ajustam conforme o grupo se aproxima ou se afasta.
- Cidade, Battle Royale e cada interior são áreas separadas para que jogadores em espaços diferentes não apareçam sobrepostos.

Todos os jogadores desta versão compartilham uma instância e uma sala pública. Ainda não há partidas separadas com matchmaking, contas, proteção completa contra trapaças ou um sistema de servidor distribuído. Para suportar picos de 100 jogadores com estabilidade, use hospedagem dimensionada e valide com teste de carga. O plano grátis pode suspender o serviço quando fica sem uso.

## Rede local

No PC que será o anfitrião, instale Node.js, abra a pasta do projeto e rode `npm install` e `npm start`. Libere o Node.js para redes privadas no Firewall do Windows, se solicitado. Os outros dispositivos conectados à mesma rede abrem `http://IP-DO-ANFITRIÃO:3001`; o anfitrião usa esse mesmo endereço. Não é preciso descobrir o IP automaticamente pelo navegador: ele é o endereço local do PC anfitrião.

## Voz e chat

- O microfone só é solicitado quando o jogador ativa **VOZ**. O navegador exige HTTPS ou `localhost`.
- A voz usa WebRTC e STUN. Algumas redes e operadoras bloqueiam conexões diretas e podem exigir TURN.
- Texto: tecla T. Controle: direcional para baixo e A para enviar.
- O indicador do lobby confirma a conexão com o servidor antes de liberar a entrada na partida.
