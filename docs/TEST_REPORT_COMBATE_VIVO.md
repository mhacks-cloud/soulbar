# Relatório de testes — combate vivo (revisão da v0.0.3)

Branch `claude/combate-vivo`, criada a partir de `claude/fase-3`. Windows 10 Pro 19045, 125% de DPI, tela 1920×1200. Todos os testes nativos usaram o perfil de laboratório `com.soulbar.lab`. Os saves `com.soulbar.desktop` (progresso real) e `com.soulbar.teste002c` não foram abertos para escrita; uma cópia deles foi guardada antes de começar.

## Referência em vídeo

O vídeo enviado serviu só como referência funcional. Não havia ffmpeg na máquina e o navegador embutido não decodifica H.264, então **o vídeo não foi assistido em reprodução contínua**. Os quadros foram extraídos com o Edge headless já instalado (a cada poucos segundos, em trechos) e analisados como imagens; **o áudio não foi analisado**. O que se aproveitou foi a dinâmica (caminhada com cenário rolando, inimigos vindo da borda, aviso antes do chefe, título ao trocar de estágio). Nenhum sprite, interface ou cenário do vídeo foi copiado; toda a arte nova é original e usa a paleta do SOULBAR.

## Automáticos

| Verificação | Resultado |
|---|---|
| `npx tsc --noEmit` | sem erros |
| Vitest | **158/158** (13 arquivos; 13 testes novos em `tests/journey.test.ts`) |
| `cargo test` | 9/9 |
| 49 hashes visuais da v0.0.1 (`sha256sum -c docs/ASSET_INTEGRITY_V0.0.1.sha256`) | **49/49 OK** |
| `npm run journey` duas vezes | saída idêntica (gerador determinístico) |
| `npm run balance` | 144 execuções; diferença em [BALANCE_REPORT_PHASE3.md](BALANCE_REPORT_PHASE3.md#combate-vivo-efeito-do-novo-ritmo) |

`tests/journey.test.ts` cobre:
- marcha determinística (mesma semente, mesma distância e mesmos abates);
- o grupo nunca marcha com um inimigo a menos de 40 px;
- a distância nunca diminui;
- inimigos sempre nascem em x ≥ 570, a mais de 200 px do herói;
- quantidade, intervalo de entrada e variante resistente vindos dos dados;
- teto do crescimento por dificuldade;
- resistente nunca vale para chefe;
- todas as ondas de todos os estágios válidas;
- aviso de chefe antes do surgimento;
- **mesmo resultado a 30, 60 e 144 quadros por segundo**;
- formação de até 4 jogadores sem sobreposição;
- camadas definidas para todos os estágios.

## Janela nativa (executável de laboratório)

| Verificação | Resultado |
|---|---|
| Cliques no descanso | 158/158 corretos |
| Cliques caçando, com tudo em movimento | 164/167; as 3 diferenças estão na linha dos personagens (y 389), onde monstros e cenário se movem entre a leitura da grade e o teste do cursor (a Fase 3 tinha 1 caso igual) |
| Cliques caçando com a simulação congelada, depois de 525 px de caminhada | **164/164**: a máscara de clique acompanha o cenário rolado |
| Cliques com a árvore de talentos aberta durante a caçada | 169/172, os mesmos 3 pontos em movimento |
| Chão durante a caçada | posição do palco idêntica em todas as leituras (`0,250 570×190`); nos 1.112 quadros gravados de marcha e chefe, **nenhum pixel** da base da plataforma mudou |
| Proporção e escala | 3,0000 em 1×, 1,5×, 2×, 2,5× e 3×; 2,993–2,996 em 0,75× e 1,25× (arredondamento de pixel, como antes) |
| Menus durante o combate | árvore de talentos aberta: o tempo da caçada avançou 6,9 s em 6 s de espera e o palco não mudou de lugar; inventário aberto: caçada continuou (onda 10, 932 px) |
| Estabilidade | 3 min caçando: 45 abates, memória privada 237 → 217 MB, nenhum erro de script (`error`/`unhandledrejection`) |
| CPU (% de um núcleo, ticker a 30 quadros/s) | descanso 14,5% (Fase 3: 14,1%); caçada **20,4–22,7%** (Fase 3: 14,6%) |

A primeira versão do terreno usava máscara do PixiJS e a caçada chegou a 32% de CPU. Ela foi trocada por um `TilingSprite` com textura própria, uma única chamada de desenho sem máscara, e a CPU caiu para 20–23%. Os pontos restantes vêm do cenário em movimento e dos efeitos novos. **A GPU não foi medida.**

## Classes

Cada classe foi criada pela tela de seleção num perfil de laboratório vazio, evoluída por simulação até o nível 10–11 e gravada caçando no 1.0:

- **Guerreiro**: avança até o alcance corpo a corpo, para, golpeia com rastro de lâmina e impacto e volta a andar depois da onda (visto na gravação, inclusive contra o chefe).
- **Mago**: fica parado na fileira de trás, a distância, e os projéteis atravessam a faixa até os monstros (visto na gravação).
- **Arqueiro**: atira de longe e muda de posição entre as ondas (visto na gravação). O recuo quando um inimigo chega a 30 px é a regra do motor da Fase 2, que não mudou; não apareceu nos 20 s gravados.
- **Healer**: ataca a distância com dano sagrado e venceu as ondas sozinho (visto na gravação). Nos 20 s ele não precisou se curar, então o efeito de cura não aparece no vídeo e não foi conferido visualmente.

## Gravação

Arquivo `soulbar-combate-vivo.mp4` (H.264, 1426×674, 2 min 53 s, MP4 fragmentado gerado pelo MediaRecorder; tocado até o fim no Edge para conferir), entregue fora do repositório. Os quadros foram capturados da janela nativa real a 15 por segundo, com captura de tela do próprio Windows, e montados em vídeo pelo Edge já instalado. Nada foi baixado.

Atrás da janela transparente havia uma janela de fundo neutra (degradê com linhas diagonais), para a gravação não mostrar o conteúdo da tela. O fundo aparece entre os elementos do jogo, visto pela transparência real.

Trechos:
1. marcha, encontros, combate e aviso de chefe;
2. luta com o chefe e retomada da caminhada;
3. Mago, Arqueiro e Healer;
4. cenário do 1.5;
5. troca de mundo para o 2.0;
6. Área de Descanso.

Os trechos 4 e 5 foram forçados no laboratório (`hunt.enter`); no jogo, os estágios 1.1+ continuam bloqueados até a Fase 4.

## Executáveis

| Arquivo | SHA-256 |
|---|---|
| `src-tauri/target/release/soulbar.exe` (identificador `com.soulbar.desktop`) | `c7186c8e93eb4ffb1057159a1a869e3e8d48ac961cc52945a2775e399195af9b` |
| `src-tauri/target/release/bundle/nsis/SOULBAR_0.0.3_x64-setup.exe` | `a53bc40992b0cd49bb62187183740f1191fa774e523101c390028fb009b557e7` |

## Não testado

- GPU e consumo de bateria.
- Outros monitores ou DPI diferente de 125%.
- O instalador NSIS desta revisão foi gerado, mas não foi instalado numa máquina limpa.
- O executável oficial (perfil real) não foi aberto nesta revisão, para não tocar no progresso real; todos os testes nativos usaram o executável de laboratório compilado do mesmo código.
- Sessões com mais de 3 minutos de caçada contínua nesta revisão (a estabilidade de 8 h simuladas da Fase 3 vale para a simulação, que não mudou de forma; o renderizador novo só foi medido por 3 min).
