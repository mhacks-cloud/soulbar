# Arquitetura — SOULBAR 0.0.2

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
| Multiplayer (futuro) | `src/net/` | tipos | Contrato reservado |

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

- A **simulação** roda em passo fixo de 50 ms (20 Hz, `FixedStepClock`, até 2 segundos de recuperação por atualização), independente do FPS.
- A **renderização** interpola posições e respeita `ticker.maxFPS` (padrão 30, configurável para 15/24/30/60). Para o PixiJS quando a janela ou a página está oculta e libera as visualizações ao trocar de área.
- A **interface** atualiza os dados contínuos do HUD visível em combate até 5 vezes por segundo, com valores quantizados. Notificações de estado atualizam menus, e o componente da janela observa apenas configurações de desktop e renderização.
- A **sonda nativa** mantém os intervalos e os eventos da Fase 1. O teste de máscara no frontend reutiliza as coordenadas, as amostras e as listas do cenário. Os efeitos passam pela camada visual sem participar da máscara de clique.
- **Autosave** a cada 30 s quando houver mudança, ao trocar de área e no `quit-requested` (o Rust espera até 2,5 s pelo flush).
- **Offline**: no carregamento, até 8 h ausente rendem 35% da eficiência estimada.

## Combate

- `CombatSim` controla unidades, projéteis, buffs e eventos.
- `think()` tenta as regras automáticas habilitadas em ordem, considerando contexto, mana restante, recarga, arma, alcance e alvos. Em seguida tenta ataque básico e movimento. A barra manual usa as mesmas validações de habilidade e ignora a reserva de mana automática.
- Posicionamento em fileiras: frente 210, meio 175 e trás 140 (px do jogo). `separate()` faz uma varredura determinística que impede sobreposição e mantém a linha de frente.
- As 39 habilidades de classe ficam em `skills.json`; as habilidades de chefes e as variações de elite ficam em `monsters.json`. Efeitos tipados descrevem dano periódico, controle, escudos, regeneração, marca, investida e purificação. Projéteis e efeitos visuais usam quadros do atlas aprovado.
- **Combate vivo.** `Hunt` alterna marcha e combate:
  - Entre as ondas, a marcha soma `distance` (px) e desloca o mundo da simulação (`CombatSim.shiftWorld`). O grupo para ao avistar inimigos (até x 520 na tela ou no alcance do herói).
  - A rolagem tem duas partes, ambas com aceleração: a caminhada (o chão corre sob os pés na velocidade do passo) e a câmera, que recentraliza na vaga o herói que avançou, sempre que ninguém está a menos de 140 px de um inimigo.
  - Sem inimigo perto, o herói nunca dá meia-volta: quem passou da vaga ou do limite de avanço espera ali e a câmera o traz. As ondas vêm de `stages.json` (`waves[].monsters` com variante `tough`/`elite`, `stagger`, `spacing`, `growth`) e nascem em x ≥ 596, fora da faixa. O chefe é anunciado (`bossIncoming`) antes de surgir. Tudo em passo fixo: a taxa de quadros não muda o resultado (`tests/journey.test.ts`). A formação para até 4 jogadores fica em `combat/formation.ts`.
- `Hunt` orquestra ondas, elites, chefe e a transição após a vitória. Avanço entra na etapa disponível seguinte ou troca para coleta. Coleta reinicia o ciclo do estágio. Voltar ao vencer encerra a caçada e reabre a Área de Descanso. Após três derrotas seguidas no avanço, a caçada cai para coleta e recua para a etapa anterior quando existe. Desde a v0.0.4 ela guarda o ponto de retomada: quando o herói chega a `max(nível do recuo + 2, nível recomendado do estágio bloqueado)`, o próximo chefe vencido volta a ligar o avanço, então a caçada nunca fica presa repetindo o mesmo estágio.
- **Invocações (v0.0.4).** O efeito `summon` chama `CombatSim.summoner`, que a `Hunt` liga a `summon()`: os lacaios surgem ao lado de quem invoca, marcados com `isSummon`, sem XP, ouro ou drop, e não contam abates (o evento `kill` leva `summon: true` e a sessão o ignora). O motor só invoca enquanto houver vaga abaixo de `maxSummons` (3 por invocador) e corta a quantidade às vagas restantes. Inimigos só usam cura quando alguém perdeu mais de 20% da vida.
- **Espécies comuns com habilidades (v0.0.4).** A fábrica junta as habilidades da espécie (`MonsterDef.skills`) às da elite sorteada. Os quatro monstros originais não têm habilidades próprias, então o 1.0 se comporta como antes.

### Progressão e recompensas

- Os atributos, as fórmulas e os limites ficam no [guia de combate](COMBAT.md).
- Cada nível exige `arredondar(40 × nível^1,6 + 20)` XP e rende 3 pontos de atributo, 1 de talento (+1 a cada 10 níveis) e 2 de habilidade.
- XP e ouro dos monstros escalam com dificuldade. Elites valem três vezes o monstro comum equivalente. Chefes têm valores próprios, materiais e um equipamento garantido na tabela disponível da etapa.
- A maestria de habilidade avança só com uso válido (evento `skillUse` do motor: acertou, curou ou protegeu com inimigos presentes). Maestria de arma e proficiência de classe avançam por abate, com peso maior para elites e chefes. A Alma avança por marcos únicos.

### Fase 3: talentos, árvores, maestrias e Alma

- `src/game/progression/` concentra as regras puras: `talents.ts` (alocação, remoção, caminho, validação e custo da redistribuição), `classTree.ts` (árvore da classe e pontos de habilidade), `skills.ts` (aprimoramentos e maestria da habilidade), `specs.ts` (pontuação e reconhecimento das especializações), `soul.ts` (facetas, custos e conquistas), `bonuses.ts` (chaves de bônus especiais com tetos) e `build.ts` (`heroBuild()`, que monta atributos, conversões e bônus de todas as fontes).
- O motor de combate recebe os bônus no `Combatant.bonus` e os aplica em pontos fixos (`bonusMultiplier`, `afterHit`, `onKill`, `heal`, `grantShield`, `waveStart`). `factory.ts` aplica os bônus gerais às habilidades efetivas; `hunt.ts` e `session.ts` cuidam de reerguer, ondas, recompensas, ritmo de caçada e offline. Fórmulas em [COMBAT.md](COMBAT.md).
- `GameSession` é o único ponto que altera a progressão (`allocateTalent`, `removeTalent`, `respecTalents`, `allocateClassNode`, `upgradeSkill`, `downgradeSkill`, `respecSkills`, `raiseFacet`, `loadBuild`). Redistribuir exige a Área de Descanso e paga ouro. `heroBuild()` fica em cache por versão da sessão.
- A árvore de talentos é desenhada por `src/render/talentTree.ts`: uma `Application` PixiJS própria, criada quando o menu abre e destruída quando fecha, sem ticker (redesenha sob demanda), com texturas do atlas `icons-p3` reaproveitadas. Os menus React só leem o estado. No modo expandido, o painel cobre a janela inteira e o palco principal pausa o desenho; a janela e o chão não mudam de lugar.

### Equipamento, inventário e builds

- `equipment.ts` valida nível, classe, mão principal/secundária e opções de anel. Oferece a arma efetiva ao combate e reúne afixos específicos de habilidade. `loot.ts` gera itens com a semente da sessão, escalando modificadores por `raridade × (1 + 0,035 × (nível − 1))`. O nível do drop considera a região e o tipo de encontro.
- O inventário tem 60 vagas. Itens favoritos ficam protegidos contra descarte, troca e retirada acidental.
- `autoLoot.ts` decide o que sai quando um achado encontra a mochila cheia, um item por achado: vende o mais fraco entre as raridades escolhidas (o achado também concorre); se não houver, e a substituição estiver ligada, descarta um item inferior; senão, o achado é perdido. A ordem de valor é raridade, servir para a classe e nível, e um item nunca sai para dar lugar a outro de menor valor. Favoritos e peças de builds salvas ficam de fora, e o equipamento vestido nem chega à função. Regras (`lootRules`) e relatório (`lootReport`) ficam no save; os dois vêm desligados e vazios em saves antigos.
- Presets referenciam os identificadores das peças que o jogador possui. A aplicação valida a movimentação inteira, atualiza as regras e preserva vida, mana e recargas existentes dentro dos novos limites. Desde a v0.0.3, a build também guarda talentos, árvore da classe, aprimoramentos e especialização: na Área de Descanso a aplicação troca tudo e cobra a redistribuição dos pontos removidos (`buildPlan`); durante a caçada só equipamento, prioridades e configurações mudam.

### Interfaces (painéis)

- `src/app/panels/PanelHost.tsx` mantém a lista de painéis abertos, na ordem de sobreposição. Abrir coloca o painel na base da área de menus; se os painéis abertos (e não movidos) cabem lado a lado, eles se reorganizam numa fileira centralizada; senão, o novo vai para o primeiro espaço livre ou em cascata. Arrastar pelo título marca o painel como movido e a posição é lembrada até fechar o jogo. Tudo fica preso à janela de 570×440 (`clampRect`), e a janela já fica dentro da área útil do monitor, com o DPI resolvido pela escala.
- Os painéis vivem numa camada própria (`.sb-top-layer`), em px do jogo, escalada junto com a faixa. Cada painel é um `<section data-solid>`: o click-through continua funcionando sem mudança no controlador. Fechar desmonta o conteúdo; nenhum painel fechado mantém timers, canvas ou animações. Esc fecha o painel do topo. `window.soulbarUI` (abrir, fechar, listar) existe para os testes nativos.
- Dicas e arrastar-e-soltar ficam em `src/app/ui/overlay.tsx`: a dica é medida e posicionada dentro da janela (`placeTooltip`); o arraste só começa após 4 px, e o destino é qualquer elemento com `data-drop`. A mochila aceita peças equipadas (desequipar) e os slots aceitam peças da mochila (equipar, com as mesmas validações de `session.equip`).
- Dados reais apenas: o mapa lê `STAGES`/`WORLDS` e o save (desbloqueado, concluído, atual, melhor tempo); a mochila usa as categorias dos slots existentes (não há consumíveis); a ficha de atributos lê `statBreakdown`/`bonusBreakdown` (`src/game/progression/breakdown.ts`), que usa as mesmas fontes de `heroBuild` (`heroSources`) sem fórmula nova; o teste confere que a origem fecha com o valor real para todos os atributos das 4 classes.
- Sessão: `sellQuote`/`sellItems` (venda individual e em massa, nunca protegidos, equipados ou reservados por builds), `applyEquipmentPreset` e `applyAutomationPreset` (partes de uma build salva), e `world.bestTimes` (melhor tempo por estágio, opcional no save, sem migração).
- Arte das interfaces: `tools/ui/` gera `public/assets/ui.png` + `ui.json` (93 quadros: ícone por base de item, silhueta por slot, materiais, ícone por habilidade, categorias, marcas e nós do mapa), o mapa ilustrado `ui-map.png` (300×170) e as molduras/texturas `ui-frame.png`, `ui-tip.png`, `ui-btn.png`, `ui-btn-on.png` e `ui-stone.png`, usadas por `border-image` com `image-rendering: pixelated`.

## Arte

Toda a arte vem de `tools/sprites/`, um gerador em TypeScript que desenha pixel a pixel com primitivas próprias (linhas, discos, contorno, sombreamento de borda) e uma paleta fixa. `npm run assets` gera `public/assets/atlas.png` (2048×512) e `atlas.json` com 405 quadros e 73 animações. Os personagens usam um esqueleto paramétrico em quadros de 64×64; o chefe usa 96×96. Os ícones da Fase 3 ficam num atlas separado, `public/assets/icons-p3.png` (256×82), gerado por `tools/icons/` com a mesma paleta; o atlas principal e o gerador de sprites não mudaram. O cenário da jornada e os efeitos do combate vivo ficam em `public/assets/journey.png` (512×183, 232 quadros), gerado por `tools/journey/`: silhuetas, objetos do caminho, um padrão de terreno copiado de um trecho do chão original (o gerador só lê o `atlas.png`), efeitos e uma fonte 5×7 com acentos para os avisos. A renderização monta 6 camadas (transparência, silhuetas a 0,16×, estruturas a 0,4×, chão e objetos a 1×, personagens, efeitos e avisos) em `src/render/journey.ts`, lendo `Hunt.distance` interpolada; o atlas da jornada é opcional (sem ele, o cenário original aparece parado). Os monstros, chefes e projéteis do Mundo do Caos 1.1–1.9 ficam em `public/assets/bestiary.png` (1024×2048), gerado por `tools/bestiary/` (`npm run bestiary`) num rig paramétrico próprio: 64×64 para espécies comuns e 96×96 para chefes, com idle, walk, attack, hurt e death. Ao carregar, `Atlas.absorb()` incorpora o bestiário ao atlas principal sem alterar o `atlas.png` protegido: as texturas, as animações e o teste de clique por pixel (`Atlas.frame()`/`alphaAt`) passam a enxergar os dois, e o prefixo `mon_<sprite>_` continua o mesmo. O render usa `scaleMode: nearest`, resolução inteira e `roundPixels`, então não há desfoque.

## Persistência

- **Tauri**: `rusqlite` (embutido) em `%APPDATA%\com.soulbar.desktop\soulbar.db` com WAL. Cada gravação é uma linha nova, e o banco guarda as 10 últimas por slot.
- **Envelope** `{v, sum, body}` com FNV-1a. Na leitura, `SaveManager.load()` tenta do mais recente para o mais antigo e informa `source: latest | backup | new`.
- `migrate()` preenche os campos novos e desbloqueia habilidades compatíveis com classe e nível do personagem. Conserva o progresso, os itens e as preferências antigos. Em saves anteriores à v2, também cria regras de combate automático para as habilidades que a v0.0.1 não tinha: quem usava as regras padrão recebe o padrão atual, e quem personalizou mantém as suas e ganha as novas no fim da lista.
- Save v3 (v0.0.3): `reconcileProgression()` recalcula os saldos como `total ganho − investido`, descarta talentos da amostra antiga, nós de outra classe e aprimoramentos inválidos (os pontos voltam ao saldo), valida as facetas da Alma e concede retroativamente as conquistas já alcançadas.
- Antes da primeira gravação num formato novo, `SaveManager` preserva o envelope antigo no slot `main:pre-migration-v{versão antiga}`, fora da rotação normal. Se a cópia falhar, a gravação aguarda nova tentativa. Se o histórico principal ficar ilegível, a leitura tenta também a cópia da migração.
