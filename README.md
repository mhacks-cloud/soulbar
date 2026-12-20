# SOULBAR — v0.0.2 (Fase 2)

RPG idle para desktop que vive numa faixa transparente de pixel art sobre a área de trabalho do Windows, acima da barra de tarefas. O personagem descansa num santuário japonês, caça no Mundo do Caos e evolui enquanto você usa o computador normalmente.

![Área de Descanso sobre a área de trabalho](docs/screenshots/01-area-de-descanso.png)

## O que está nesta versão

- **Janela nativa de verdade transparente**: sem borda, sem imagem de papel de parede falsa. Cliques nas áreas vazias passam para o que está atrás, por pixel; sprites e botões recebem os cliques.
- **Proporção 3:1 fixa** (570×190 lógicos, cerca de 15 cm em 100% de DPI). Escala ajustável de 0,75× a 3×. A janela abre no canto inferior direito, acima da barra de tarefas, respeitando DPI e área de trabalho de cada monitor.
- **Janela**: arrastar pelo cenário, escolher monitor, ligar ou desligar "sempre no topo", minimizar para a bandeja, ocultar por 5/15/30 min e reposicionar no canto. Ícone na bandeja com menu.
- **Área de Descanso japonesa** com cerejeiras, pétalas caindo, torii, lanternas acesas, fonte termal com vapor, flores e aventureiros andando e descansando.
- **4 classes** (Guerreiro, Mago, Arqueiro, Healer). Cada uma tem 9 animações: idle, walk, run, attack, cast, defend, hurt, death e rest. Toda a arte é original, gerada por código.
- **Seleção de classe** (permanente) com prévia das animações.
- **Menus que expandem para cima**: Personagem, Inventário, Talentos (árvore com zoom e arraste), Habilidades (árvore de aprimoramentos e prioridades), Builds, Party (prévia), Mundos e Configurações.
- **Combate lateral em tempo real** no estágio 1.0 "Entrada do Caos": ondas, chefe, números de dano, avanço automático ou modo coleta, e recuo automático após mortes seguidas.
- **Combate configurável** com 39 habilidades de classe, barra manual, reserva de mana, seleção de alvos e regras para monstros comuns e chefes. Elites e o chefe usam os sprites existentes.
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

## Usando

- **Arrastar** a janela: segure em qualquer parte desenhada do cenário (chão, árvores, personagens).
- **Menus**: ícones no canto superior direito da faixa. Cada menu abre acima da faixa e fecha com o × ou clicando no mesmo ícone.
- **Caçar**: Mundos → 1.0. Escolha avançar, repetir a etapa para coletar recursos ou voltar ao descanso depois do chefe. A casinha permite parar a qualquer momento.
- **Habilidades**: use a barra manual durante a caçada. No menu Habilidades, escolha as habilidades ativas, a reserva de mana e as regras automáticas. Configure cada regra com uma condição de vida, número de inimigos ou contexto de chefe.
- **Equipar**: filtre o inventário, confira os atributos que mudam e equipe a peça escolhida. Use Favorito para impedir descarte, substituição e desequipagem acidentais. O menu Builds permite gravar e aplicar presets com as peças que você já possui.
- **Loot automático**: em Inventário, use o botão **Loot** ao lado de "Mochila". Escolha as raridades que podem ser vendidas e se itens inferiores podem ser substituídos. As regras só agem com a mochila cheia, e o relatório mostra o que foi vendido, descartado ou perdido.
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
- [CHANGELOG.md](CHANGELOG.md): mudanças por versão
- [GAME_DESIGN.md](GAME_DESIGN.md) · [ROADMAP.md](ROADMAP.md) · [ASSET_LICENSES.md](ASSET_LICENSES.md)

## Licença

Copyright (c) 2026 mhacks-cloud. **Todos os direitos reservados.** O código está visível para consulta, sem permissão de cópia, modificação ou distribuição. Veja [LICENSE](LICENSE). Bibliotecas e fontes de terceiros seguem as próprias licenças, em [ASSET_LICENSES.md](ASSET_LICENSES.md).
