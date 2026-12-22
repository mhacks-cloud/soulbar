# AGENTS.md — guia para IAs e pessoas que trabalham no SOULBAR

SOULBAR é um RPG idle de desktop para Windows: uma faixa transparente de pixel art, em 3:1, que fica sobre a área de trabalho. Stack: TypeScript, PixiJS 8, React 19, Vite, Tauri 2 (Rust), SQLite e Vitest. Não usar Godot, Unity nem Unreal.

Versão estável atual: **v0.0.2 (Fase 2, aprovada)**. Em revisão: **v0.0.3 (Fase 3)** na branch `claude/fase-3` e **v0.0.4 (Fase 4, Mundo do Caos 1.0–1.9)** na branch `claude/fase-4`.

## Antes de mexer

1. Leia [docs/VISUAL_REQUIREMENTS.md](docs/VISUAL_REQUIREMENTS.md). São requisitos obrigatórios.
2. Leia [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) para entender as camadas.
3. Veja a fase no [ROADMAP.md](ROADMAP.md). **Não comece uma fase nova sem pedido explícito do dono do projeto.**
4. Não altere jogabilidade, sprites ou interface como efeito colateral de outra tarefa.

## Regras que não podem ser quebradas

- **Transparência real.** Nada de fundo opaco, papel de parede falso ou céu pintado. Não remover `transparent: true`, `decorations: false` e `shadow: false` de `src-tauri/tauri.conf.json`, nem `backgroundAlpha: 0` do PixiJS.
- **Proporção 3:1.** A faixa do jogo tem 570×190 px lógicos em todos os cenários. As constantes vivem em `src/desktop/layout.ts`.
- **Cliques atravessam o que é transparente.** Todo controle clicável novo precisa de `data-solid`, senão o clique passa direto para a janela de trás.
- **O chão não se move.** Menus abrem na área reservada acima da faixa, sem redimensionar a janela.
- **Pixel art nítida e original.** Sem placeholders, emojis, formas geométricas ou suavização.

## Comandos

Rode a partir da raiz, no PowerShell:

| Objetivo | Comando |
|---|---|
| Preparar o ambiente | `.\scripts\install.ps1` |
| Janela nativa em desenvolvimento | `.\scripts\dev.ps1` |
| Só navegador / editor de cenas | `.\scripts\dev.ps1 -Web` / `.\scripts\dev.ps1 -Editor` |
| Todos os testes | `.\scripts\test.ps1` |
| Teste nativo de cliques (move o cursor) | `.\scripts\test.ps1 -Native -WithHud` |
| Regenerar sprites | `npm run assets` |
| Regenerar talentos, árvores, aprimoramentos e a documentação gerada | `npm run talents` |
| Regenerar ícones da Fase 3 | `npm run icons` |
| Regenerar o cenário da jornada e os efeitos | `npm run journey` |
| Regenerar ícones, molduras e o mapa das interfaces | `npm run ui` |
| Regenerar os monstros e chefes do Mundo do Caos 1.1–1.9 | `npm run bestiary` |
| Simular cada estágio do Mundo do Caos | `npx tsx tools/balance/simulate.ts --mundo --quick` |
| Simular balanceamento | `npm run balance` |
| Executável e instalador | `.\scripts\build.ps1` |

## Onde fica cada coisa

| Pasta | Conteúdo | Pode importar |
|---|---|---|
| `src/game/` | Simulação, combate, progressão e estado, em TypeScript puro | só `src/game/` (exceção: `session.ts` importa o **tipo** `SaveManager`) |
| `src/game/data/` | Conteúdo em JSON: classes, habilidades, monstros, estágios, talentos, itens e cenas | nada |
| `src/render/` | PixiJS; lê a simulação e nunca altera o estado | `game`, `desktop/layout` |
| `src/app/` | React: HUD e menus | todas as camadas do frontend |
| `src/desktop/` | Ponte com o Tauri, layout e passagem de cliques | `persistence/store` (escolha do armazenamento) |
| `src/persistence/` | Saves: SQLite, localStorage e memória | `game/state` |
| `src/net/` | Só o contrato do multiplayer futuro | tipos de `game` |
| `src/editor/` | Editor de cenas | `game`, `render` |
| `src-tauri/src/` | Rust: janela, sonda do cursor, bandeja e banco de saves | — |
| `tools/sprites/` | Gerador de toda a pixel art | — |
| `tools/icons/` | Gerador do atlas de ícones da Fase 3 (`icons-p3.png`), separado do atlas de sprites | `tools/sprites` (paleta e raster, sem alterá-los) |
| `tools/ui/` | Gerador do atlas das interfaces (`ui.png`/`ui.json`: biblioteca de itens em `item-art.ts` com quatro estágios por base, galeria e catálogo em `gallery.ts`, silhuetas de slots, materiais, habilidades, categorias, marcas e nós do mapa) e das imagens `ui-map.png`, `ui-frame.png`, `ui-tip.png`, `ui-btn*.png` e `ui-stone.png` | `tools/sprites` (paleta e raster, sem alterá-los) |
| `tools/journey/` | Gerador do atlas da jornada (`journey.png`: camadas de parallax, objetos, terreno, efeitos e fonte dos avisos), separado do atlas de sprites | `tools/sprites` (paleta e raster, sem alterá-los; só lê `atlas.png`) |
| `tools/bestiary/` | Gerador do atlas do bestiário (`bestiary.png`/`bestiary.json`: monstros, chefes e projéteis da Fase 4), da galeria `docs/bestiary/galeria-bestiario.png` e de `docs/BESTIARY.md`, separado do atlas protegido | `tools/sprites` (paleta e raster, sem alterá-los); `tools/ui/gallery.ts` (fonte da galeria) |
| `tools/content/` | Geradores dos JSON de talentos, árvores de classe, aprimoramentos, maestrias, Alma e da documentação deles | `game` (tipos e descrição) |
| `tools/balance/` | Simulação de balanceamento dos 8 arquétipos | `game` |
| `tests/` | Vitest | — |

## Convenções

- **Simulação:** `src/game/` não pode depender de DOM, React, PixiJS ou Tauri. O combate roda em passo fixo de 50 ms e é determinístico: no combate, use `Rng` com seed, nunca `Math.random()`. A renderização reage aos eventos.
- **Conteúdo:** novos monstros, habilidades, estágios e itens entram nos JSON, não no código. `tests/content.test.ts` valida as referências.
- **Progressão (Fase 3):** `talents.json`, `class-trees.json`, `skill-upgrades.json`, `masteries.json` e `soul.json` são **gerados** por `tools/content/` (`npm run talents`), junto com `docs/TALENTS.md`, `docs/SPECIALIZATIONS.md`, `docs/SKILL_UPGRADES.md` e `docs/MASTERY_AND_SOUL.md`. Edite o gerador, não o JSON. Todo bônus novo precisa de teto em `bonuses.ts` e de uso no código (`tests/phase3.test.ts` confere). Mudou números? Rode `npm run balance` e atualize `docs/BALANCE_REPORT_PHASE3.md`.
- **Painéis (interfaces):** `src/app/panels/PanelHost.tsx` gerencia os painéis (vários abertos, arrastáveis, ordem de sobreposição, sempre dentro da janela de 570×440). Cada painel novo entra em `src/app/ui/panelDefs.ts` e no mapa de conteúdo do `PanelHost`. Fechar desmonta o conteúdo. A lógica pura de posição fica em `src/app/ui/panels.ts`; dicas e arrastar-e-soltar em `src/app/ui/overlay.tsx`. Não use animações CSS infinitas: o Chrome as recalcula a cada quadro (`tests/interfaces.test.ts` confere). `ui.png` e as imagens `ui-*.png` são **geradas** (`npm run ui`).
- **Ícones de itens:** toda base nova em `items.json` precisa dos quatro estágios em `tools/ui/item-art.ts` (`t1`, `t2`, `t3`, `l`), cada um com silhueta própria, 14×14 no máximo. `npm run ui` regenera o atlas, `docs/ITEM_CATALOG.md` e `docs/items/galeria-itens.png`, e `tests/item-library.test.ts` confere cobertura, dimensões, transparência e IDs. Na interface, use sempre `itemIcon(item)` ou `baseIcon(base, nível, raridade)`, nunca o nome do quadro montado à mão.
- **Monstros (Fase 4):** espécies e chefes novos entram em `monsters.json` e ganham desenho em `tools/bestiary/` (`species.ts` ou `bosses.ts`), nunca no atlas protegido. O renderizador absorve `bestiary.png` no atlas principal (`Atlas.absorb`), então o prefixo `mon_<sprite>_<animação>` vale para os dois. Toda espécie comum nova tem habilidade própria e duas elites; `tests/world1.test.ts` confere isso, as animações, a cadeia 1.0–1.9 e que o 1.0 e os quatro monstros originais não mudaram. Invocações usam o efeito `summon`: os lacaios não dão recompensa nem contam abates, e o teto por invocador é `CombatSim.maxSummons`.
- **Árvore de talentos:** é uma `Application` PixiJS própria, criada ao abrir o menu e destruída ao fechar, que só redesenha quando algo muda. Não a transforme em centenas de componentes React.
- **Sprites:** `public/assets/atlas.png` e `atlas.json` são **gerados**. Edite `tools/sprites/` e rode `npm run assets`; nunca edite o atlas à mão. Faça o commit do gerador e do atlas juntos.
- **Jornada (combate vivo):** a simulação só conhece `Hunt.distance`; a renderização (`src/render/journey.ts`) desenha o parallax a partir dela. A plataforma original nunca se move; o padrão do terreno é um `TilingSprite` recortado dentro dela. Camadas por estágio em `src/game/data/journey.json`, ondas em `stages.json`. Nada de fundo opaco.
- **Troca de textura no PixiJS:** o `Sprite` mantém a âncora antiga. Use o helper `setTex` de `src/render/actor.ts`.
- **Saves:** se mudar o formato de `GameState`, atualize `migrate()` em `src/game/state/state.ts` para não quebrar saves existentes.
- **Scripts `.ps1`:** salve em UTF-8 **com BOM**. Sem ele, o Windows PowerShell 5.1 lê os acentos errado e o script pode nem abrir.
- **Idioma:** interface, documentação e comentários em pt-BR.

## Regras de design que o código precisa respeitar

- Um personagem por jogador, com uma classe permanente.
- Sem subclasses obrigatórias: a especialização vem do investimento, e builds híbridas são permitidas.
- O Healer precisa ser viável sozinho, com dano em área.
- As progressões (nível, atributos, talentos, habilidades, maestrias, proficiência e Alma) são independentes.
- O avanço automático nunca pode ficar preso repetindo a mesma caçada.
- O multiplayer futuro terá servidor autoritativo.

O detalhamento está em [GAME_DESIGN.md](GAME_DESIGN.md).

## Antes de entregar

1. `.\scripts\test.ps1` sem falhas.
2. Se tocou em janela, cliques, layout ou HUD: abrir a janela nativa e rodar o teste com `-Native -WithHud`. O navegador não valida transparência nem cliques.
3. Se tocou em algo visual: comparar com `docs/screenshots/` e mostrar uma captura real.
4. Atualizar a documentação afetada.
5. Dizer com clareza o que foi testado e o que não foi. Não declarar como validado algo que não foi executado.

## Licença

Todos os direitos reservados ([LICENSE](LICENSE)). Não troque a licença nem adicione código ou assets de terceiros sem licença compatível e registro em [ASSET_LICENSES.md](ASSET_LICENSES.md).

## Nunca enviar ao repositório

Credenciais, tokens, arquivos `.env`, saves (`*.db`), `node_modules/`, `dist/`, `src-tauri/target/`, `src-tauri/gen/` ou informações pessoais. Antes de publicar capturas de tela, confira o que aparece atrás da janela transparente. O repositório é **público**.
