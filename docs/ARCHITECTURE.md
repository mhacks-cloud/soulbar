# Arquitetura — SOULBAR 0.0.1

## Camadas

| Camada | Pasta | Depende de | Observações |
|---|---|---|---|
| Integração desktop | `src-tauri/` (Rust), `src/desktop/` | — | Janela, sonda de cursor, bandeja, monitores, SQLite |
| Dados | `src/game/data/*.json` | — | Única fonte de verdade de classes, habilidades, monstros, estágios, talentos, itens e cenas |
| Simulação | `src/game/` | dados | TypeScript puro, sem DOM nem Pixi; roda em Node nos testes |
| Motor de combate | `src/game/combat/` | dados | `CombatSim` determinístico (seed + passo fixo) |
| Persistência | `src/persistence/` | simulação (tipos) | `SaveStore` plugável: SQLite (Tauri), localStorage, memória |
| Renderização | `src/render/` | simulação (leitura) | PixiJS v8; só observa o estado e os eventos |
| Interface | `src/app/` | simulação, renderização | React 19; menus e HUD em px do jogo, escalados por CSS |
| Multiplayer (futuro) | `src/net/` | tipos | Só o contrato; nada é usado na Fase 1 |

A simulação nunca importa render, app ou desktop, por isso o combate inteiro é testado em Node (`tests/combat.test.ts`). A renderização lê `session.hunt.sim` e consome eventos (`damage`, `heal`, `projectile`...) para efeitos visuais, sem alterar o estado.

## Janela transparente e click-through

```
┌───────────────────────── janela Tauri (sem borda, transparente) ─────────┐
│  área de menus — 250 px do jogo × escala, transparente, deixa passar     │
│  (os menus abrem aqui, então o chão nunca se move)                       │
├──────────────────────────────────────────────────────────────────────────┤
│  faixa do jogo 570×190 × escala (3:1) — canvas PixiJS + HUD              │
└──────────────────────────────────────────────────────────────────────────┘  ← colada na barra de tarefas
```

1. `tauri.conf.json` cria a janela com `transparent`, `decorations: false`, `shadow: false`, `skipTaskbar` e `alwaysOnTop`. A janela começa invisível e só aparece depois do primeiro quadro desenhado (sem piscar branco).
2. `place_window` (Rust) usa a **área de trabalho** do monitor (descontando a barra de tarefas) e o fator de escala de DPI. A janela fica no canto inferior direito, ou na posição salva se ela ainda couber em algum monitor (`geometry.rs`).
3. O Windows não tem transparência de clique por pixel para janelas WebView2, então o SOULBAR resolve assim:
   - Uma **thread de sonda** em Rust lê a posição do cursor (a cada 16 ms dentro da janela, 80 ms fora) e emite `soulbar://cursor`. Isso funciona mesmo quando a janela está ignorando o mouse.
   - O frontend decide se o ponto é **sólido**. É sólido se o pixel do sprite for opaco (máscara alfa do atlas na CPU, com 1 px de folga) ou se houver um elemento `[data-solid]` sob o cursor.
   - `ClickThroughController` chama `set_click_through`, que usa `set_ignore_cursor_events`, a flag `WS_EX_TRANSPARENT` do Windows. A chamada só acontece quando o estado muda, e nunca no meio de um clique ou arraste.
4. Arrastar: `pointerdown` num pixel opaco chama `start_drag`, que é o arraste nativo do sistema. Ao soltar, a nova âncora é salva.

## Laço de jogo

- A **simulação** roda em passo fixo de 50 ms (20 Hz, `FixedStepClock`, no máximo 2 passos de recuperação), independente do FPS.
- A **renderização** é limitada por `ticker.maxFPS` (padrão 30, configurável para 15/24/30/60). Ela pausa quando a janela está oculta e interpola posições entre passos.
- **Autosave** a cada 30 s quando houver mudança, ao trocar de área e no `quit-requested` (o Rust espera até 2,5 s pelo flush).
- **Offline**: no carregamento, até 8 h ausente rendem 35% da eficiência estimada.

## Combate

- `CombatSim` controla unidades, projéteis, buffs e eventos.
- `think()` de cada unidade segue a ordem: regras de prioridade configuráveis (`always`, `selfHpBelow`, `allyHpBelow`, `enemiesAtLeast`, `targetIsBoss`, `bossCasting`, `targetHpBelow`), depois ataque básico, depois movimento.
- Posicionamento em fileiras: frente 210, meio 175 e trás 140 (px do jogo). `separate()` faz uma varredura determinística que impede sobreposição e mantém a linha de frente.
- Mitigação: `dano × 60 / (60 + defesa)`. O chefe faz um golpe pesado a cada 3 ataques, com preparação maior; a IA do Guerreiro usa Muralha nesse momento.
- `Hunt` orquestra ondas, a contagem de abates até o chefe, a liberação do estágio e o avanço automático. O avanço só segue para um estágio disponível; se não houver, troca para coleta, e nunca fica preso repetindo o estágio. Depois de 3 mortes seguidas, recua para o estágio anterior em modo coleta.

## Arte

Toda a arte vem de `tools/sprites/`, um gerador em TypeScript que desenha pixel a pixel com primitivas próprias (linhas, discos, contorno, sombreamento de borda) e uma paleta fixa. `npm run assets` gera `public/assets/atlas.png` (2048×512) e `atlas.json` com 405 quadros e 73 animações. Os personagens usam um esqueleto paramétrico em quadros de 64×64; o chefe usa 96×96. O render usa `scaleMode: nearest`, resolução inteira e `roundPixels`, então não há desfoque.

## Persistência

- **Tauri**: `rusqlite` (embutido) em `%APPDATA%\com.soulbar.desktop\soulbar.db` com WAL. Cada gravação é uma linha nova, e o banco guarda as 10 últimas por slot.
- **Envelope** `{v, sum, body}` com FNV-1a. Na leitura, `SaveManager.load()` tenta do mais recente para o mais antigo e informa `source: latest | backup | new`.
- `migrate()` preenche campos novos em saves antigos.
