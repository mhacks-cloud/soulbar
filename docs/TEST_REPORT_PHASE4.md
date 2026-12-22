# Relatório de testes — Fase 4: Mundo do Caos 1.0–1.9 (v0.0.4)

Branch `claude/fase-4`, a partir de `claude/itens` (PR #5). Testes executados em 22/12/2026, no Windows 10 com 125% de DPI (janela de 713×550 px físicos, 570×440 lógicos).

## 1. O que mudou

| Área | Mudança |
|---|---|
| Estágios | 1.1 a 1.9 com `available: true`, ondas próprias (4 por estágio, com variante resistente), chefe exclusivo, 2 materiais e tabela de drops. Nomes, níveis recomendados, dificuldade, cenário e cadeia preservados. O 2.0 continua fechado |
| Monstros | 36 entradas novas em `monsters.json`: 27 espécies comuns, cada uma com habilidade e duas elites, e 9 chefes com 2 ou mais habilidades. Total de 40 monstros (30 comuns e 10 chefes) |
| Motor | Efeito `summon` (lacaios sem recompensa, limitados a 3 por invocador e cortados às vagas restantes). Inimigos só curam quem perdeu mais de 20% da vida. Espécies comuns somam as próprias habilidades às da elite |
| Caçada | Depois do recuo por três quedas, o avanço volta sozinho quando o herói chega a `max(nível do recuo + 2, nível do estágio bloqueado)` |
| Arte | `public/assets/bestiary.png` (1024×2048, 840 quadros e 184 animações), gerado por `tools/bestiary/`. O atlas protegido não muda: `Atlas.absorb()` incorpora o bestiário em tempo de carregamento |
| Itens | 20 bases novas (níveis 4 a 25) para as quatro classes, 80 ícones novos (`tools/ui/item-art-p4.ts`) e 16 materiais novos em `materials.json`. O estágio do ícone conta a partir do nível mínimo da base |
| Interface | Prévia do mapa desenha os monstros do bestiário. Barra de vida pela altura da espécie (`MonsterDef.height`). Nome dos materiais vem de `materials.json` |
| Versão | 0.0.4 em `package.json`, `tauri.conf.json`, `Cargo.toml` e nos lockfiles |
| Documentos | [BESTIARY.md](BESTIARY.md) e [bestiary/galeria-bestiario.png](bestiary/galeria-bestiario.png) (gerados), [BALANCE_REPORT_PHASE4.md](BALANCE_REPORT_PHASE4.md), [balance/world1-table.md](balance/world1-table.md), catálogo e galeria de itens regenerados, README, CHANGELOG, ROADMAP, AGENTS, ARCHITECTURE e ASSET_LICENSES |

O formato do save **não mudou** e não há migração.

## 2. Testes automatizados

| Verificação | Resultado |
|---|---|
| `tsc --noEmit` | sem erros |
| Vitest (`scripts\test.ps1`) | **226/226** em 16 arquivos (eram 212). Novo: `tests/world1.test.ts`, com 14 testes |
| `cargo test` | 9/9 |
| Hashes protegidos (`sha256sum -c docs/ASSET_INTEGRITY_V0.0.1.sha256`) | **49/49 OK** |
| Geradores (`npm run ui` e `npm run bestiary` duas vezes seguidas) | arquivos idênticos (determinísticos) |

`tests/world1.test.ts` confere:

- 1.0 a 1.9 liberados e encadeados, com o 2.0 e todo estágio fora do Caos fechados;
- nomes, níveis, dificuldade, cenário e cadeia iguais aos do commit `45a5f8e`;
- o 1.0, os quatro monstros originais e a tabela de drops do 1.0 idênticos ao conteúdo aprovado (`tests/fixtures/world1-before-phase4.json`);
- 10 chefes distintos; cada estágio com ao menos duas espécies próprias, sem repetir o anterior, com variante resistente e um material de origem própria;
- de 30 a 45 espécies comuns; habilidade, duas elites e descrição em toda espécie nova; chefes novos com duas ou mais habilidades;
- as cinco animações de todo monstro e todos os projéteis no atlas ou no bestiário; nenhum quadro do bestiário sobrescreve o atlas protegido;
- equipamentos novos para as quatro classes até o nível 19 ou mais; drops de cada estágio com bases do seu nível e soma de chances abaixo de 100%; nomes de materiais únicos;
- invocação real do Necromante numa caçada: lacaios aparecem, nunca passam de 3, valem 0 XP e 0 ouro, e o abate deles é marcado e ignorado pela sessão;
- recuo depois de três quedas, coleta enquanto o nível não sobe e volta ao avanço depois de dois níveis;
- save da v0.0.1 abre sem perder nível nem itens e sem liberar estágios de graça; quem já tinha o 1.1 liberado pode caçar nele.

Os testes de biblioteca de itens e de interfaces passaram a cobrir as 40 bases e os 19 materiais (silhueta própria por estágio, tamanho, transparência e IDs).

## 3. Testes na janela nativa (perfil de laboratório)

Executável de laboratório compilado desta branch (`com.soulbar.lab`, sha256 começando por `410e8e37021cf0d2`), com save de teste separado. Os perfis `com.soulbar.desktop` (save real) e `com.soulbar.teste002c` não foram abertos. Antes do teste, os três perfis foram copiados (somente leitura) para `D:\Soubar-teste\backups\2026-12-22-fase4\`.

Estado de teste: Guerreiro nível 30, todos os estágios do Caos liberados e 30 itens das bases novas na mochila. Para cada estágio de 1.1 a 1.9, o roteiro (`D:\Soubar-teste\auditoria\nativo\mundo.ps1`, fora do repositório):

1. iniciou a caçada e registrou os monstros em campo;
2. adiantou a contagem de abates para chamar o chefe;
3. fotografou a onda e o chefe;
4. consultou os erros de JavaScript da página.

| Estágio | Monstros vistos | Chefe | Invocações | Erros |
|---|---|---|---|---|
| 1.1 Floresta Corrompida | lobo, rebento espinhoso, aranha pútrida (e elite) | Colosso de Raízes | — | 0 |
| 1.2 Caminho dos Perdidos | peregrino, corvo, salteador | Guardião da Lanterna | peregrinos | 0 |
| 1.3 Cemitério das Almas | esqueleto, arqueiro ossudo, carpideira | Necromante Sepulcral | esqueletos | 0 |
| 1.4 Vilarejo Abandonado | rato da peste, aldeão pestilento, espantalho | Açougueiro do Vilarejo | — | 0 |
| 1.5 Ruínas Carmesins | golem carmesim, diabrete, morcego sanguíneo | Rainha Escarlate | — | 0 |
| 1.6 Cripta dos Condenados | condenado enfaixado, rastejante da cripta | Carcereiro dos Condenados | — | 0 |
| 1.7 Fortaleza Profana | soldado profano, besteiro profano, sacerdote | Senhor da Guerra Profano | — | 0 |
| 1.8 Portal do Abismo | rastejador abissal, olho do abismo | Guardião do Portal | rastejadores | 0 |
| 1.9 Trono do Caos | demônio, cria e arauto do caos | Soberano do Caos | crias do caos | 0 |

Depois disso:

- painel Mundo com o mapa e as prévias do 1.3 e do 1.9 (monstros reais do bestiário, chefe, ondas e recompensas);
- Personagem e Inventário com os 90 itens: 90 células, todas com ícone;
- filtro de materiais com 13 células.

Nenhum erro de JavaScript.

Durante o teste, uma chamada do meu roteiro abriu um painel com ID inexistente (`world` em vez de `worlds`) pela porta de depuração `soulbarUI`, que não valida o ID, e a interface caiu. Corrigido o ID no roteiro e recarregada a página, o mesmo percurso rodou sem erros. A porta só existe para os testes; os botões do jogo usam IDs fixos.

### Click-through e transparência

`scripts\test.ps1 -Native -WithHud` com o executável de laboratório aberto: **APROVADO**, 10/10 pontos (5 transparentes deixam o clique passar, 5 opacos ou interativos o recebem). A janela continua com `WS_EX_TRANSPARENT` e sem fundo opaco, e o chão fica alinhado nas capturas de todos os estágios.

### Capturas

Em `docs/screenshots/v0.0.4/`, só a janela do jogo, sobre um fundo neutro (degradê) aberto atrás dela pelo roteiro. A área de trabalho não aparece.

| Arquivo | Conteúdo |
|---|---|
| `01-chefes-1.1-a-1.9.png` | os nove chefes novos na caçada (faixa inferior de cada captura) |
| `02-ondas-1.1-a-1.9.png` | uma onda comum de cada estágio |
| `03-mapa-previa-1.9.png` | mapa do Mundo do Caos com a prévia do Trono do Caos |
| `04-inventario-itens-novos.png` | Personagem e Inventário com as bases novas nos três estágios e no lendário |
| `05-necromante-invocando.png` | o Necromante com dois esqueletos invocados |

## 4. Balanceamento

Ver [BALANCE_REPORT_PHASE4.md](BALANCE_REPORT_PHASE4.md). No nível recomendado, as builds investidas caem em média de 0 a 2,2 vezes por hora, conforme o estágio, e os chefes levam de 10 a 20 s. O Guerreiro sem investimento continua sendo o pior caso (até 19 quedas por hora em 1.8 e 1.9, contra 18 em 1.9 na Fase 3), e o recuo com retomada automática cobre esse caso.

## 5. Executável e instalador (build oficial, `scripts\build.ps1`)

| Arquivo | Tamanho | SHA-256 |
|---|---:|---|
| `src-tauri/target/release/soulbar.exe` | 6.237.696 bytes | `7884116303abc04d714e06e7ba9d5bb1209a7dd7b2c04625f13f09a148ecade3` |
| `src-tauri/target/release/bundle/nsis/SOULBAR_0.0.4_x64-setup.exe` | 3.547.324 bytes | `10bb16af939f808795fe63ad7cb4ea67879999a799d535fa66ba813265a94231` |

O build oficial usa o identificador `com.soulbar.desktop`, mas não foi aberto, para não tocar no save real. Ele é o mesmo código do executável de laboratório testado acima; só muda a configuração de identificador.

## 6. O que não foi testado

- O executável oficial e o instalador não foram executados (ver acima).
- O save real e o perfil `com.soulbar.teste002c` não foram abertos. A compatibilidade foi testada com o save de exemplo da v0.0.1 e com saves montados nos testes.
- A progressão real do 1.0 ao 1.9 com drops aleatórios, do começo ao fim, não foi jogada. A simulação mede cada estágio isoladamente, e na janela nativa o personagem de teste já estava no nível 30.
- Outras classes na janela nativa: o percurso usou o Guerreiro. As outras três classes foram cobertas pela simulação e pelos testes automatizados.
- Desempenho (CPU e memória) com o bestiário carregado não foi medido separadamente. O atlas novo tem 1,2 MB e é carregado uma vez.
