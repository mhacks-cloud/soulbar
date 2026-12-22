# Licenças de assets e dependências

O SOULBAR em si (código, arte e textos) tem **todos os direitos reservados**: veja [LICENSE](LICENSE). Este arquivo lista a origem da arte e as licenças de terceiros.

## Arte (sprites, cenários, ícones, efeitos, ícone do app)

**Original, criada para o SOULBAR.** Não há nenhuma imagem de terceiros, banco de sprites ou asset baixado.

Toda a pixel art é **gerada por código** em `tools/sprites/` (TypeScript), pixel a pixel, com uma paleta própria (`palette.ts`): personagens (`characters.ts`), monstros (`monsters.ts`), cenários (`scenery.ts`), ícones, dígitos e efeitos (`ui.ts`) e o ícone do aplicativo (`icon.ts`). O atlas (`public/assets/atlas.png` e `atlas.json`) é reproduzível com `npm run assets`. Os ícones do aplicativo (`src-tauri/icons/*`) saem de `npx tsx tools/sprites/icon.ts` seguido de `npx tauri icon`.

Os atlas complementares seguem a mesma regra e também são gerados por código, com a mesma paleta: ícones da Fase 3 (`tools/icons/`, `public/assets/icons-p3.png`, `npm run icons`), cenário da jornada e efeitos (`tools/journey/`, `public/assets/journey.png`, `npm run journey`) e interfaces (`tools/ui/`, `public/assets/ui.png`, `ui-map.png`, `ui-frame.png`, `ui-tip.png`, `ui-btn.png`, `ui-btn-on.png` e `ui-stone.png`, `npm run ui`). O mapa do Mundo do Caos e as molduras são desenhos originais; nenhuma interface de outro jogo foi copiada. A biblioteca de equipamentos (80 ícones de itens, materiais e a folha `docs/items/galeria-itens.png`, com sua fonte bitmap 3×5) foi desenhada pixel a pixel em `tools/ui/item-art.ts` e `tools/ui/gallery.ts`, com autoria do projeto SOULBAR (feita com auxílio do Claude Code) e os mesmos direitos reservados; nenhuma arte de outro jogo serviu de base. O bestiário da Fase 4 (`public/assets/bestiary.png`: 27 espécies comuns, 9 chefes e 4 projéteis, e a folha `docs/bestiary/galeria-bestiario.png`) e os ícones das 20 bases e 16 materiais novos (`tools/ui/item-art-p4.ts`) também foram desenhados por código em `tools/bestiary/` e `tools/ui/`, com a mesma autoria e os mesmos direitos reservados, sem partir de arte de terceiros.

Os nomes de classes, monstros, habilidades e locais também são originais.

## Fonte

| Fonte | Autor | Licença | Uso |
|---|---|---|---|
| Pixelify Sans (via `@fontsource/pixelify-sans`) | The Pixelify Sans Project Authors ([repositório](https://github.com/eifetx/Pixelify-Sans)) | SIL Open Font License 1.1 | Toda a interface |

## Bibliotecas

| Pacote | Licença |
|---|---|
| Tauri 2 (`tauri`, `@tauri-apps/api`, `@tauri-apps/cli`) | Apache-2.0 OU MIT |
| PixiJS 8 | MIT |
| React 19 / React DOM | MIT |
| Vite, @vitejs/plugin-react | MIT |
| Vitest | MIT |
| TypeScript | Apache-2.0 |
| pngjs (só no gerador de sprites) | MIT |
| tsx (só em desenvolvimento) | MIT |
| rusqlite (com SQLite embutido) | MIT (SQLite: domínio público) |
| serde / serde_json | MIT OU Apache-2.0 |

Nenhum código de terceiros foi copiado para o projeto. As dependências são usadas como pacotes, sob as licenças acima, todas compatíveis com distribuição comercial.
