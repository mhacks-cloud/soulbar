# SOULBAR — v0.0.4 (Fase 4)

RPG idle para desktop que vive numa faixa transparente de pixel art sobre a área de trabalho do Windows, acima da barra de tarefas. O personagem descansa num santuário japonês, caça no Mundo do Caos e evolui enquanto você usa o computador normalmente.

![Área de Descanso sobre a área de trabalho](docs/screenshots/01-area-de-descanso.png)

## O que está nesta versão

- **Janela nativa de verdade transparente**: sem borda, sem imagem de papel de parede falsa. Cliques nas áreas vazias passam para o que está atrás, por pixel; sprites e botões recebem os cliques.
- **Proporção 3:1 fixa** (570×190 lógicos, cerca de 15 cm em 100% de DPI). Escala ajustável de 0,75× a 3×. A janela abre no canto inferior direito, acima da barra de tarefas, respeitando DPI e área de trabalho de cada monitor.
- **Janela**: arrastar pelo cenário, escolher monitor, ligar ou desligar "sempre no topo", minimizar para a bandeja, ocultar por 5/15/30 min e reposicionar no canto. Ícone na bandeja com menu.
- **Área de Descanso japonesa** com cerejeiras, pétalas caindo, torii, lanternas acesas, fonte termal com vapor, flores e aventureiros andando e descansando.
- **4 classes** (Guerreiro, Mago, Arqueiro, Healer). Cada uma tem 9 animações: idle, walk, run, attack, cast, defend, hurt, death e rest. Toda a arte é original, gerada por código.
- **Seleção de classe** (permanente) com prévia das animações.
- **Menus que expandem para cima**: Personagem (atributos, especialização e Núcleo de Alma), Inventário, Talentos, Habilidades (aprimoramentos, árvore da classe, maestrias e combate automático), Builds, Party (prévia), Mundos e Configurações.
- **Fase 3 — progressão**: árvore geral de **240 talentos** em PixiJS (zoom, arraste, busca, filtros, modo expandido), **árvores de classe** com 6 especializações reconhecidas pelo investimento (builds híbridas), **3 caminhos de aprimoramento** para cada uma das 39 habilidades, **maestrias** de arma e de habilidade com efeito e o **Núcleo de Alma** permanente.
- **Combate lateral em tempo real** no Mundo do Caos completo, do 1.0 "Entrada do Caos" ao 1.9 "Trono do Caos": ondas, chefe, números de dano, avanço automático ou modo coleta, e recuo automático após mortes seguidas, com retomada do avanço ao subir de nível.
- **Fase 4 — Mundo do Caos**: 40 monstros (30 espécies comuns e 10 chefes), cada espécie com habilidade própria e duas elites, chefes que invocam lacaios, 20 famílias novas de equipamento para as quatro classes e 19 materiais. Veja [docs/BESTIARY.md](docs/BESTIARY.md).
- **Combate vivo**: o herói caminha entre as ondas com parallax discreto em camadas (o chão fica fixo e as brechas continuam transparentes), os inimigos entram pela borda, o chefe é anunciado por uma faixa de aviso e há efeitos de golpe, impacto, área, cura e alma, sem trocar os sprites originais.
- **Combate configurável** com 39 habilidades de classe, barra manual, reserva de mana, seleção de alvos e regras para monstros comuns e chefes. Elites usam o sprite da própria espécie.
- **Equipamentos e builds**: itens de sete raridades, afixos, comparações de atributos, favoritos protegidos e presets para alternar equipamento e regras de combate.
- **Save local em SQLite** com checksum, 10 versões por slot e uma cópia independente do original na migração dos saves v0.0.1.
- **Editor de cenas** (`?editor`) mostrando o limite 570×190.

## Requisitos

| Ferramenta | Versão |
|---|---|
| Windows | 10 ou 11, x64 |
| [Node.js](https://nodejs.org) | 22.12+, 24 ou 26 |
| [Rust](https://rustup.rs) | stable, toolchain `x86_64-pc-windows-msvc` |
| Visual Studio Build Tools 2022 | carga "Desenvolvimento para desktop com C++" |
| WebView2 Runtime | já vem no Windows 11 e na maioria dos Windows 10 |

## Instalar

```powershell
git clone https://github.com/mhacks-cloud/soulbar.git
```

```powershell
cd soulbar
```

```powershell
.\scripts\install.ps1
```

O script confere os pré-requisitos, baixa as dependências npm e valida a presença do atlas aprovado que acompanha o repositório.

Se o PowerShell bloquear os scripts, libere só para a sessão atual:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

## Executar

```powershell
.\scripts\dev.ps1
```

Abre a janela nativa transparente com recarga automática. A primeira execução compila o lado Rust e demora alguns minutos. Outras opções:

- `.\scripts\dev.ps1 -Web`: só o navegador, em http://localhost:1420. Serve para mexer em interface e cenário; transparência e passagem de cliques só existem na janela nativa.
- `.\scripts\dev.ps1 -Editor`: editor de cenas, em http://localhost:1420/?editor.

## Testar

```powershell
.\scripts\test.ps1
```

Roda a checagem de tipos, o Vitest e o `cargo test`. Para testar também a passagem de cliques na janela real, deixe o SOULBAR aberto com uma classe já escolhida (o cursor se move sozinho por cerca de 5 s):

```powershell
.\scripts\test.ps1 -Native -WithHud
```

## Compilar

```powershell
.\scripts\build.ps1
```

Roda os testes e gera:

- `src-tauri/target/release/soulbar.exe`
- `src-tauri/target/release/bundle/nsis/SOULBAR_0.0.2_x64-setup.exe` (instalador, sem assinatura digital)

## Comandos npm

| Comando | O que faz |
|---|---|
| `npm run dev` | Vite no navegador |
| `npm run dev:desktop` | Janela nativa (Tauri) |
| `npm run typecheck` | Checagem de tipos |
| `npm test` | Vitest |
| `npm run test:rust` | Testes do lado Rust |
| `npm run build` | Executável e instalador |
| `npm run talents` | Regenera talentos, árvores de classe, aprimoramentos, maestrias, Alma e a documentação deles |
| `npm run icons` | Regenera o atlas de ícones da Fase 3 |
| `npm run journey` | Regenera o atlas do cenário da jornada e dos efeitos (`journey.png`) |
| `npm run ui` | Regenera o atlas e as imagens das interfaces (`ui.png`, `ui-map.png` e molduras), a biblioteca de itens, o catálogo e a galeria |
| `npm run balance` | Simulação de balanceamento dos 8 arquétipos |

## Usando

- **Arrastar** a janela: segure em qualquer parte desenhada do cenário (chão, árvores, personagens).
- **Menus**: ícones no canto superior direito da faixa. Cada menu abre acima da faixa e fecha com o × ou clicando no mesmo ícone.
- **Caçar**: Mundos → 1.0. Escolha avançar, repetir a etapa para coletar recursos ou voltar ao descanso depois do chefe. A casinha permite parar a qualquer momento.
- **Habilidades**: use a barra manual durante a caçada. No menu Habilidades, escolha as habilidades ativas, a reserva de mana e as regras automáticas. Configure cada regra com uma condição de vida, número de inimigos ou contexto de chefe.
- **Equipar**: filtre o inventário, confira os atributos que mudam e equipe a peça escolhida. Use Favorito para impedir descarte, substituição e desequipagem acidentais. O menu Builds permite gravar e aplicar presets com as peças que você já possui.
- **Loot automático**: em Inventário, use o botão **Loot** ao lado de "Mochila". Escolha as raridades que podem ser vendidas e se itens inferiores podem ser substituídos. As regras só agem com a mochila cheia, e o relatório mostra o que foi vendido, descartado ou perdido.
- **Talentos**: clique investe 1 ponto, Shift+clique investe o caminho todo até o nó, botão direito devolve (só na Área de Descanso). Role para aproximar, arraste para mover, "Núcleo" recentraliza e "Expandir" usa a janela toda. A busca aceita nome ou atributo (ex.: "crítico", "mana").
- **Aprimoramentos e especializações**: no menu Habilidades, cada habilidade mostra três caminhos; passe o mouse para comparar original, atual e após. A aba "Classe" tem as seis especializações; a especialização predominante aparece em Personagem → Especialização.
- **Redistribuir**: na Área de Descanso, os botões "Redistribuir" de Talentos e Habilidades devolvem tudo por ouro, com confirmação. Builds salvas também trocam talentos e habilidades ali.
- **Bandeja**: um clique no ícone mostra a janela. O menu (botão direito) tem "Mostrar / Ocultar", "Reposicionar no canto", "Sempre no topo" e "Sair do SOULBAR".
- **Save**: automático a cada 30 s, ao trocar de área e ao sair. Fica em `%APPDATA%\com.soulbar.desktop\soulbar.db`.

## Capturas da v0.0.1 (Windows 10, 125% de DPI)

`docs/screenshots/`:

| Arquivo | Conteúdo |
|---|---|
| `00-selecao-de-classe.png` | Seleção de classe |
| `01-area-de-descanso.png` | Área de Descanso |
| `02`–`06` | Menus Personagem, Talentos, Habilidades, Mundos e Configurações |
| `07`–`09` | Combate e chefe do 1.0 |

## Capturas da v0.0.3 (Windows 10, 125% de DPI)

`docs/screenshots/v0.0.3/`, janela nativa sobre a área de trabalho, perfil de teste:

| Arquivo | Conteúdo |
|---|---|
| `v003-01-descanso.png` | Área de Descanso |
| `v003-02-talentos.png` | Árvore de talentos com dica e caminho destacado |
| `v003-03-talentos-expandido.png` | Árvore expandida (o chão não muda de lugar) |
| `v003-04-talentos-busca.png` | Busca por "mana" |
| `v003-05-aprimoramentos.png` | Aprimoramentos com comparação original, atual e após |
| `v003-06-arvore-da-classe.png` | Árvore do Guerreiro com as 6 especializações |
| `v003-07-maestrias.png` | Maestria de armas e de habilidades |
| `v003-08-especializacao.png` | Especialização reconhecida |
| `v003-09-nucleo-de-alma.png` | Núcleo de Alma |
| `v003-10-builds.png` | Builds com talentos e árvore |
| `v003-11-caca.png` | Caçada no 1.0 |

## Capturas do combate vivo (Windows 10, 125% de DPI)

`docs/screenshots/combate-vivo/`, janela nativa real no perfil de laboratório. Atrás da janela transparente há uma janela de fundo neutra (degradê) para não expor o conteúdo da tela; o que aparece entre os elementos é esse fundo, visto pela transparência real.

| Arquivo | Conteúdo |
|---|---|
| `cv-01-inicio-estagio.png` | Título do estágio e primeiro encontro |
| `cv-02-impacto.png` | Golpe com rastro, impacto e número de dano |
| `cv-03-aviso-chefe.png` | Aviso de chefe |
| `cv-04-chefe.png` | Luta com o chefe |
| `cv-05-mago.png`, `cv-06-arqueiro.png`, `cv-07-healer.png` | Comportamento das outras classes |
| `cv-08-estagio-1.5.png`, `cv-09-mundo-2.0.png` | Variação por estágio e troca de mundo (forçados no laboratório; 1.1+ seguem bloqueados) |
| `cv-10-menu-em-combate.png` | Árvore de talentos aberta com o combate continuando |

Folhas de sprites geradas: `docs/sprites/`.

## Estrutura

```
src/
  desktop/      integração com a janela (ponte Tauri, layout 3:1, click-through)
  render/       PixiJS: atlas, cenas, atores, combate, partículas
  app/          React: HUD, menus, seleção de classe
  game/         simulação pura (sem DOM): combate, caçada, progressão, estado, dados JSON
  persistence/  SaveManager + armazenamentos (SQLite, localStorage, memória)
  net/          contrato do multiplayer futuro (não usado ainda)
  editor/       editor de cenas
src-tauri/      Rust: janela, sonda de cursor, bandeja, SQLite
tools/sprites/  gerador procedural de toda a pixel art -> public/assets/atlas.png
tests/          Vitest (combate, layout, click-through, save, progressão, conteúdo)
scripts/        PowerShell: instalar, dev, build, testes nativos, captura de tela
docs/           arquitetura, relatório de testes, capturas
```

## Documentação

- [AGENTS.md](AGENTS.md): guia para IAs e pessoas que vão mexer no código
- [docs/VISUAL_REQUIREMENTS.md](docs/VISUAL_REQUIREMENTS.md): requisitos visuais obrigatórios (transparência, 3:1, arte)
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): camadas, janela nativa e laço de jogo
- [docs/TEST_REPORT.md](docs/TEST_REPORT.md): o que foi validado e o que está pendente
- [docs/TEST_REPORT_PHASE2.md](docs/TEST_REPORT_PHASE2.md): evidências da v0.0.2
- [docs/TEST_REPORT_PHASE3.md](docs/TEST_REPORT_PHASE3.md): evidências da v0.0.3
- [docs/TEST_REPORT_PHASE4.md](docs/TEST_REPORT_PHASE4.md): evidências da v0.0.4 (Mundo do Caos 1.0–1.9)
- [docs/BALANCE_REPORT_PHASE4.md](docs/BALANCE_REPORT_PHASE4.md): simulação por estágio
- [docs/BESTIARY.md](docs/BESTIARY.md): monstros, chefes, habilidades e materiais
- [docs/COMBAT.md](docs/COMBAT.md): fórmulas de combate, incluindo as da Fase 3
- [docs/TALENTS.md](docs/TALENTS.md) · [docs/SPECIALIZATIONS.md](docs/SPECIALIZATIONS.md) · [docs/SKILL_UPGRADES.md](docs/SKILL_UPGRADES.md) · [docs/MASTERY_AND_SOUL.md](docs/MASTERY_AND_SOUL.md): referência gerada dos dados
- [docs/BALANCE_REPORT_PHASE3.md](docs/BALANCE_REPORT_PHASE3.md): balanceamento medido
- [CHANGELOG.md](CHANGELOG.md): mudanças por versão
- [GAME_DESIGN.md](GAME_DESIGN.md) · [ROADMAP.md](ROADMAP.md) · [ASSET_LICENSES.md](ASSET_LICENSES.md)

## Licença

Copyright (c) 2026 mhacks-cloud. **Todos os direitos reservados.** O código está visível para consulta, sem permissão de cópia, modificação ou distribuição. Veja [LICENSE](LICENSE). Bibliotecas e fontes de terceiros seguem as próprias licenças, em [ASSET_LICENSES.md](ASSET_LICENSES.md).
