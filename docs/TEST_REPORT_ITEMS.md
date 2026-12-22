# Relatório de testes: biblioteca visual de equipamentos (v0.0.3)

Branch `claude/itens`, a partir de `claude/interfaces` (PR #4). Testes executados em 22/12/2026, no Windows 10 com 125% de DPI (janela de 713×550 px físicos, 570×440 lógicos).

## 1. O que mudou

| Área | Mudança |
|---|---|
| Arte | 80 ícones de itens (20 bases × 4 estágios) e 3 materiais redesenhados, em pixel art 16×16 com contorno, gerados por `tools/ui/item-art.ts` |
| Atlas | `public/assets/ui.png` passou de 93 para 153 quadros; `ui.json` ganhou o manifesto `items` (cada base e material por ID) |
| Regra de estágio | `src/app/ui/itemTier.ts`: lendário pela raridade (Lendária, Profana, Ancestral), senão pelo nível (1–9, 10–19, 20+) |
| Interfaces | Ícone por estágio no inventário, slots, dica e arrastar. Ícones novos na comparação da dica, na dica dos presets e das builds, nos avisos de coleta e no relatório de loot. Recompensas do mapa no estágio do nível do estágio |
| Jogo | `Toast.item` (opcional) no aviso de coleta e `LootReportEntry.base` (opcional) no relatório. Campos novos e opcionais: saves antigos continuam válidos, sem migração |
| Documentos | [ITEM_CATALOG.md](ITEM_CATALOG.md) e [items/galeria-itens.png](items/galeria-itens.png) gerados; [PAPER_DOLL_STUDY.md](PAPER_DOLL_STUDY.md) |
| Correção | Fechar todos os painéis de uma vez também esconde a dica aberta (antes, a dica podia ficar na tela) |

Sem mudança em sprites, animações, monstros, cenários, Área de Descanso, combate, árvore de talentos, atributos, balanceamento, drops ou raridades.

## 2. Compatibilidade de tamanho (verificada antes de desenhar)

O pedido sugeria 32×32. Os slots aprovados têm **20×20 px lógicos** na mochila e **22×22** no equipamento, com borda de 1 px. Um ícone de 32×32 teria de ser reduzido à metade, o que descarta pixels e borra a arte. A outra saída seria aumentar as células, e a grade de 12 colunas passaria de 270 para mais de 400 px, refazendo as HUDs aprovadas. Por isso os ícones têm **16×16** (área útil 14×14 mais o contorno), na mesma densidade de pixels dos personagens. A galeria os mostra ampliados 4×.

## 3. Slots que pareciam vazios

Não era falha de carregamento nem sprite ausente:

- O atlas carrega (`256×193`), as 60 células cheias da mochila e os 11 slots equipados mostram ícone (conferido no aplicativo nativo).
- Na captura anterior, **Calças** e **Artefato** estavam realmente vazios naquele save e mostravam a silhueta escura do slot (`sil_<slot>`).
- Teste novo: todo item possível (20 bases × 7 raridades × níveis 1, 9, 10, 19, 20, 55 e 100) resolve um quadro existente, e todo nome de ícone fixo no código existe no atlas.

## 4. Testes automatizados

| Verificação | Resultado |
|---|---|
| `.\scripts\test.ps1 -Native -WithHud` (tsc, Vitest, cargo test e click-through) | **APROVADO** |
| Vitest | **212/212** (15 arquivos; 17 novos em `tests/item-library.test.ts`) |
| cargo test | 9/9 |
| Click-through oficial | 10/10 pontos |
| Hashes protegidos | 49/49 (`docs/ASSET_INTEGRITY_V0.0.1.sha256`) |
| `npm run ui` determinístico | duas execuções com `ui.png`, `ui.json`, galeria e catálogo idênticos |

O que `tests/item-library.test.ts` confere:

- **Cobertura:** cada base tem os quatro estágios, cada material tem ícone, e nada sobra (nenhuma arte sem item correspondente).
- **Manifesto:** cada ID aponta para quadros existentes, e o catálogo cita todos os IDs.
- **IDs únicos** no `ui.json`.
- **Dimensões:** 16×16, tudo dentro do atlas, sem sobreposição entre quadros.
- **Transparência:** alfa só 0 ou 255 (nada de suavização), fundo transparente, cantos vazios e nenhum ícone vazio.
- **Não é recoloração:** os quatro estágios de cada base têm máscaras de transparência diferentes. Esse teste achou o broquel inicial e o intermediário com a mesma silhueta, e o de aço ganhou cravos na borda. Duas bases também nunca repetem o mesmo desenho.
- **Limites de estágio:** níveis 9/10 e 19/20, e as três raridades lendárias.
- **Interfaces:** o aviso de coleta leva base, raridade e nível. O relatório de loot mostra o ícone também em entradas antigas sem base (busca pelo nome, que é único). A dica de preset mostra os itens existentes e avisa os que sumiram.

## 5. Teste nativo (perfil de laboratório `com.soulbar.lab`)

O executável de laboratório foi compilado deste código com o identificador `com.soulbar.lab`. O estado de teste tem:

- Guerreiro nível 24.
- Mochila com 60 itens: 20 iniciais, 20 intermediários, 13 avançados e 7 lendários, profanos ou ancestrais.
- 11 slots equipados.
- 2 presets.

Os saves dos três perfis foram copiados antes (`D:\Soubar-teste\backups\2026-12-21-itens`). **O save real (`com.soulbar.desktop`) não foi aberto.** O teste moveu o cursor de verdade.

| Teste | Resultado |
|---|---|
| Inventário cheio e equipamento | 60/60 células com ícone, 11/11 slots com ícone, nenhum ícone sem quadro |
| Filtros | Armas 24, Armaduras 15, Acessórios 12, Materiais 2 |
| Dica com comparação (mouse real) | 200×278 px, dentro da janela, ícone do item e do equipado comparado |
| Arrastar para equipar (mouse real) | Broquel avançado foi para a mão secundária; mochila continuou com 60 (a peça antiga voltou); sem duplicação |
| Venda com confirmação (mouse real) | clicar na célula, Vender, Confirmar: ouro +4, mochila 60 → 59, item removido |
| Preset | dica com 11 ícones; aplicar "Teste Defesa" trocou o peitoral |
| Builds | dica com 11 ícones |
| Coleta | aviso com ícone ("Item: Botas Errantes", estágio lendário); mochila cheia gerou 4 entradas no relatório, todas com base e ícone |
| Recompensas do mapa | 41 ícones no painel do Mundo |
| Combate com painéis abertos | tempo de simulação 5,2 → 13,5 s e abates 692 → 696 com Personagem e Inventário abertos |
| Cliques: descanso com Personagem e Inventário | 259/260 |
| Cliques: descanso com painéis fechados | 159/160 |
| Painéis fechados | 0 `.sb-win`, 1 canvas; janela com o mesmo tamanho (713×550) |

**Os dois cliques errados** (um por rodada, sempre em y = 389 lógico) caem na linha dos personagens da Área de Descanso, que andam pelo cenário: o sprite saiu do ponto entre o mapeamento da grade e o clique real. É o mesmo efeito registrado nos relatórios do combate vivo e das interfaces. Esta atualização não mexe na renderização. Nos pontos fixos do teste oficial, 10/10.

O campo "transparente" no fim do roteiro é o bit WS_EX_TRANSPARENT, que alterna conforme o cursor está sobre área sólida ou transparente. Não indica perda da transparência; a passagem de cliques foi conferida pelos testes acima.

**Defeito achado e corrigido durante o teste:** na primeira rodada, a dica da build ficou na tela depois que o roteiro fechou todos os painéis por código. O elemento sumiu sem `pointerleave`. Fechar um painel pelo X ou pelo Esc já escondia a dica; o "fechar todos" não escondia. Corrigido em `PanelHost.tsx`. As capturas finais são da segunda rodada, com o executável recompilado.

Capturas reais (só o jogo e um fundo neutro listrado atrás da janela): [docs/screenshots/itens/](screenshots/itens/).

## 6. Executável e instalador oficiais

| Arquivo | Tamanho | SHA-256 |
|---|---|---|
| `src-tauri/target/release/soulbar.exe` | 5,1 MB | `b66a5fe3a6bb60ff9fa2e066ac6f6ea8f6afac2a6ad1b3176b821e217969a67c` |
| `SOULBAR_0.0.3_x64-setup.exe` | 2,5 MB | `e43e0e42eecc508c7b904f099645f8700660e9ae9683528a388884ed7fd77501` |

Gerados por `.\scripts\build.ps1`. **Não foram abertos**, porque usariam o perfil real.

## 7. O que não foi testado

- Outros níveis de DPI e mais de um monitor.
- A instalação pelo instalador.
- O executável oficial em execução (só o de laboratório, do mesmo código).
- Os ícones de Mago, Arqueiro e Curandeiro equipados nos slots no aplicativo nativo. Os testes automatizados renderizam todas as bases, e o nativo usou um Guerreiro com itens de todas as classes na mochila.
- O paper doll é só estudo; nada foi implementado.

## 8. Limitações conhecidas

- O estágio visual muda com o **nível** e a **raridade**, não com o nome. Uma "Lâmina Enferrujada" de nível 25 aparece com metal sombrio, porque as 20 bases atuais caem todas no 1.0 e o nível é o único eixo de progressão que existe.
- Famílias pedidas que **não existem** no banco não ganharam ícone e nenhum item foi criado para elas: espada longa, espadão, adaga, machado, besta, armadura leve e pesada, veste mágica, capa, talismã e cristal. O colar existe como o slot do Amuleto Carmesim.
