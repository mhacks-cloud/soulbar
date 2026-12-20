# AGENTS.md — guia para IAs e pessoas que trabalham no SOULBAR

SOULBAR é um RPG idle de desktop para Windows: uma faixa transparente de pixel art, em 3:1, que fica sobre a área de trabalho. Stack: TypeScript, PixiJS 8, React 19, Vite, Tauri 2 (Rust), SQLite e Vitest. Não usar Godot, Unity nem Unreal.

Versão estável atual: **v0.0.2 (Fase 2, aprovada)**.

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
| `tests/` | Vitest | — |

## Convenções

- **Simulação:** `src/game/` não pode depender de DOM, React, PixiJS ou Tauri. O combate roda em passo fixo de 50 ms e é determinístico: no combate, use `Rng` com seed, nunca `Math.random()`. A renderização reage aos eventos.
- **Conteúdo:** novos monstros, habilidades, estágios e itens entram nos JSON, não no código. `tests/content.test.ts` valida as referências.
- **Sprites:** `public/assets/atlas.png` e `atlas.json` são **gerados**. Edite `tools/sprites/` e rode `npm run assets`; nunca edite o atlas à mão. Faça o commit do gerador e do atlas juntos.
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
