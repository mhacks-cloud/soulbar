# Relatório de testes — SOULBAR 0.0.1 (Fase 1)

**Data**: 19/12/2026
**Máquina**: Windows 10 Pro 22H2 (19045) · monitor único de 1920×1200 com **125% de DPI** · barra de tarefas embaixo (50 px) · WebView2 159 · Node 26 · Rust 1.100.1 (MSVC)

Legenda: ✅ testado e aprovado · ⚠️ testado, com ressalva · ⏳ não testado (pendente)

## 1. Testes automatizados

| Suíte | Resultado | Comando |
|---|---|---|
| Checagem de tipos (TypeScript estrito) | ✅ sem erros | `npx tsc --noEmit` |
| Vitest: 6 arquivos, **59 testes** | ✅ 59/59 | `npm test` |
| Rust: `geometry.rs` (6) e `save.rs` (3) | ✅ 9/9 | `npm run test:rust` |
| Cópia limpa dos arquivos publicados: `install.ps1` + `build.ps1` | ✅ instala, testa e compila; atlas regenerado idêntico | `.\scripts\install.ps1`, `.\scripts\build.ps1` |
| Build de produção | ✅ `soulbar.exe` 5,1 MB + `SOULBAR_0.0.1_x64-setup.exe` 2,3 MB | `npx tauri build` |

O que os testes do Vitest cobrem:

- **combat.test.ts (13)**:
  - determinismo com a mesma seed;
  - quem ataca à distância mantém distância;
  - fileiras sem sobreposição e linha de frente;
  - Healer solo usa dano em área;
  - recargas respeitadas;
  - Guerreiro usa Muralha no golpe pesado do chefe;
  - **cada uma das 4 classes conclui o 1.0**;
  - avanço automático percorre estágios sem repetir;
  - modo coleta fica no estágio;
  - recuo após mortes seguidas.
- **layout.test.ts (7)**: proporção 3:1 em todas as escalas, faixa colada na base, limites de escala, resolução inteira do canvas, conversão de coordenadas, cerca de 15 cm em 100%.
- **clickThrough.test.ts (6)**:
  - transparente passa e opaco ou interface captura;
  - fora da janela passa;
  - só chama o sistema quando o estado muda;
  - não solta o mouse no meio de um arraste;
  - captura forçada.
- **save.test.ts (11)**:
  - serialização de ida e volta;
  - checksum detecta truncamento e adulteração;
  - migração de saves antigos;
  - classe permanente;
  - recuperação pelo backup quando o save mais recente está corrompido;
  - limite de backups;
  - gravações serializadas com tolerância a falha;
  - sessão → save → reload;
  - bloqueio de gravação ao apagar.
- **progression.test.ts (12)**: curva de XP e pontos separados, maestria e Núcleo de Alma, árvore de talentos conexa e regras de alocação, aprimoramentos que mudam números **e comportamento** (queimadura, explosões secundárias), pré-requisitos, loot com bônus de raridade e limite de drops.
- **content.test.ts (10)**: as 4 classes × 9 animações existem no atlas, todos os quadros são válidos, monstros e projéteis têm gráfico, objetos das cenas existem e cabem em 570×190, a Área de Descanso tem 2 cerejeiras, torii, lanternas e pétalas, o Mundo do Caos vai de 1.0 a 1.9 e depois 2.0, e os dados são consistentes (11 slots, 7 raridades).

Os testes acharam e permitiram corrigir 2 bugs: o bônus de raridade de elites e chefes estava *favorecendo* itens comuns, e a alocação de talento ignorava o custo do nó.

## 2. Integração nativa com o Windows (janela real)

Tudo foi testado com o app aberto (debug e **release**), por scripts que movem o cursor e consultam a API do Windows (`WindowFromPoint`, `GetWindowRect`, `GetWindowLong`), mais capturas de tela reais.

| Item | Resultado | Evidência |
|---|---|---|
| Janela realmente transparente, sem borda e sem sombra (não é papel de parede falso) | ✅ | Capturas em `docs/screenshots/`: as janelas atrás aparecem entre as árvores e sob o céu |
| Abre no canto inferior direito, acima da barra de tarefas | ✅ | janela em (1207, 600) com 713×550, base em y=1150 (tela de 1200, barra de 50 px), borda direita em x=1920 |
| Proporção 3:1 e DPI | ✅ | Em 125%: faixa de 713×238 px físicos = 570×190 lógicos × 1,25 |
| Escala ajustável mantendo a âncora | ✅ | 1× → 713×550; 1,25× → 891×689; canto inferior direito fixo; volta para 1× |
| **Click-through por pixel** | ✅ **10/10 pontos** (debug e release) | `scripts/test-clickthrough.ps1 -WithHud` → `docs/clickthrough-report-release.json`. Céu, vão do torii, abaixo da borda do chão, área de menus vazia e vão entre o HUD e a árvore **passam** (`WS_EX_TRANSPARENT` ligado). Copa da árvore, chão, placa do HUD, botões Personagem e Configurações **capturam** |
| Interface recebe cliques (seleção de classe, menus, botões) | ✅ | Classe escolhida, menus abertos e estágio iniciado com cliques reais do mouse |
| Menus expandem acima da faixa sem mover o chão | ✅ | Capturas 02–06: chão no mesmo pixel com o menu aberto ou fechado |
| Arrastar a janela pelo cenário | ✅ | arraste de (−300, −200) px → janela em (729, 261), deslocamento exato |
| Posição e escala restauradas ao reabrir | ✅ | fechamento normal (WM_CLOSE) e reabertura → mesma posição, escala 1,25× e classe Mago |
| Reposicionar no canto | ✅ | voltou para (1207, 600) |
| Sempre no topo (ligar e desligar) | ✅ | `WS_EX_TOPMOST` desligou e religou pelo checkbox |
| Minimizar para a bandeja e restaurar pelo ícone | ✅ | janela invisível → clique no ícone da bandeja → visível |
| Save SQLite | ✅ | `%APPDATA%\com.soulbar.desktop\soulbar.db` (WAL) criado; progresso sobrevive ao reinício; "Apagar progresso" também persiste |
| Combate no app nativo | ✅ | Capturas 07–09: ondas, projéteis, números de dano, chefe; depois do chefe o jogo seguiu em coleta (1.1 bloqueado) sem travar |
| Ícone não aparece na barra de tarefas | ✅ | `skipTaskbar`; só a bandeja |

## 3. Desempenho (release, medido)

Na tela de seleção de classe, a 30 FPS, somando `soulbar.exe` e os 6 processos do WebView2, numa janela de 20 s:

- CPU: cerca de **41% de um núcleo** (3,4% da CPU total de 12 núcleos).
- RAM: 431 MB de working set (inclui memória compartilhada do WebView2), **211 MB privados**.

⚠️ Funciona, mas a CPU pode cair bastante. Para a Fase 2 estão previstos: 15 FPS no descanso, pausar as prévias animadas da seleção de classe e reduzir o trabalho do DOM por quadro. O FPS já pode ser ajustado em Configurações (15/24/30/60), e a renderização pausa quando a janela está oculta.

## 4. Pendentes e limitações (não validados)

| Item | Situação |
|---|---|
| **Vários monitores** e troca de monitor | ⏳ Só há um monitor nesta máquina. O código lista os monitores (área útil e escala) e a lógica de posicionamento tem teste unitário, mas a troca real não foi testada |
| Mudança de DPI com o app aberto (`ScaleFactorChanged`) e DPIs de 100%, 150% ou 200% | ⏳ Só 125% foi testado de verdade. 100% foi coberto por cálculo e teste unitário |
| Barra de tarefas no topo, na lateral ou ocultando automaticamente | ⏳ Não testado. O posicionamento usa a área útil do monitor, que deveria cobrir esses casos |
| "Ocultar por 5/15/30 min" voltando sozinho | ⏳ Ocultar funciona (mesmo comando de esconder). O retorno automático pelo temporizador não foi esperado em tempo real |
| Itens do menu da bandeja ("Reposicionar", "Sempre no topo", "Sair") | ⏳ O clique simples no ícone foi testado; os itens do menu não foram clicados |
| "Mostrar na barra de tarefas" | ⏳ Não testado |
| Instalador NSIS | ⏳ Gerado, mas **não foi executado** nesta máquina (evitei instalar algo no sistema) |
| Windows 11 | ⏳ Testado só no Windows 10 |
| Desfoque no texto pequeno da interface | ⚠️ Em DPIs fracionários (125%), textos de 8 px da fonte vetorial ficam suavizados pelo navegador. Os sprites ficam nítidos. Uma fonte bitmap própria está prevista para a Fase 2 |

## 5. Como repetir

```powershell
.\scripts\test.ps1
```

```powershell
.\scripts\test.ps1 -Native -WithHud
```

O teste nativo precisa do SOULBAR aberto com uma classe escolhida. Ele move o cursor por cerca de 5 s e restaura a posição no final.
