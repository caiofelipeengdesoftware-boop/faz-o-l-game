# Áudio do jogo: o que enviar e onde colocar

O jogo já tem **sons sintetizados** para tudo abaixo (tiros em camadas com eco, recarga, impactos, passos, motor de carro com efeito Doppler, latidos, pássaros, grilos, chuva, vento e sirene distante).
Se você colocar um arquivo com o nome certo na pasta **`public/audio/`**, ele substitui o som sintetizado automaticamente (formatos: `.mp3`, `.ogg` ou `.wav`). Não precisa mexer em código.

Dica: sons curtos e sem silêncio no começo. Para sons de ambiente em loop, use arquivos de 20 a 60 segundos que emendem bem.

## Armas (sem eco; o jogo adiciona a reverberação)
| Arquivo | O que é |
| --- | --- |
| `gun-pistol` | tiro de pistola (um tiro) |
| `gun-revolver` | tiro de revólver .357, mais grave e longo |
| `gun-rifle` | tiro de fuzil (um tiro; o automático repete) |
| `gun-enemy` | tiro de inimigo (ouvido à distância) |
| `reload-pistol`, `reload-revolver`, `reload-rifle` | recarga completa de cada arma |
| `empty-click` | clique de arma sem munição |
| `casing` | cápsula caindo no chão |
| `bullet-whiz-1`, `bullet-whiz-2` | bala passando perto |
| `impact-flesh`, `impact-concrete`, `impact-metal` | impacto no corpo, na parede e no metal |
| `punch` | soco |

## Passos
`step-asphalt-1` a `step-asphalt-3`, `step-grass-1`, `step-grass-2`, `step-wood-1`, `step-wood-2` (um passo cada).

## Carros e cidade
| Arquivo | O que é |
| --- | --- |
| `car-pass-1`, `car-pass-2`, `car-pass-3` | carro passando rápido (sai quando um carro cruza perto de você) |
| `moto-pass-1` | moto passando |
| `car-horn` | buzina |
| `car-engine-loop` | motor em loop (opcional) |
| `siren-distant` | sirene de polícia ao longe |
| `ambience-day` | ambiente de dia em loop: trânsito distante, vento, pássaros |
| `ambience-night` | ambiente de noite em loop: grilos, cidade baixa |
| `rain-loop` | chuva em loop |
| `stadium-crowd` | torcida do estádio em loop |

## Animais
`dog-bark-1` a `dog-bark-4` (latidos diferentes) e `cat-meow-1`.

## Como o som funciona
- Sons de carro, latido, tiro de inimigo e impacto são **espaciais**: vêm da direção certa e ficam mais baixos com a distância.
- O carro tem efeito Doppler (o tom muda quando passa por você).
- Tudo respeita os controles de volume em Pausa → Configurações.

## Vozes dos personagens
Veja `VOZES/VOZES.md`.
