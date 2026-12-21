# Relatório de testes — SOULBAR v0.0.3 (Fase 3)

Testes feitos em 20/12/2026, na branch `claude/fase-3`. Windows 10 Pro 22H2, tela de 1920×1200 a 125% de DPI, 12 threads. Os testes nativos usaram um executável de laboratório (mesmo código, identificador `com.soulbar.lab`) e uma **cópia** do save real. O save real e o perfil oficial não foram usados em testes.

## Resumo

| Verificação | Resultado |
|---|---|
| TypeScript (`tsc --noEmit`) | Sem erros |
| Vitest | 145/145 em 12 arquivos (39 da Fase 3) |
| Rust (`cargo test`) | 9/9 |
| 49 hashes visuais | 49/49 iguais à v0.0.1 (`sha256sum -c docs/ASSET_INTEGRITY_V0.0.1.sha256`). Sprites, atlas e gerador de sprites não mudaram |
| Migração de save real (cópia) | Passou: v1 → v3 sem perder nada, cópia `main:pre-migration-v1` preservada |
| Transparência e passagem de cliques | 826 de 828 pontos em 5 situações (detalhes abaixo) |
| Proporção 3:1 e chão | 3:1 de 0,75× a 3×; o chão não se move ao abrir, expandir ou fechar a árvore |
| Árvore de talentos nativa | Dica, clique real, zoom, Núcleo, filtro, busca, expandir e recolher funcionaram |
| Persistência | Fechar e reabrir manteve talentos, árvore, pontos, ouro e Alma |
| Vazamento ao abrir/fechar a árvore | Não encontrado: 1 canvas depois de fechar; memória volta perto do inicial |
| Simulação de balanceamento | 8 arquétipos, 4 cenários × 3 sementes × 30 min ([relatório](BALANCE_REPORT_PHASE3.md)) |
| Estabilidade longa | 8 h simuladas por arquétipo sem valores inválidos (simulação, não janela nativa) |

## Testes automatizados

`tests/phase3.test.ts` cobre:

- **240 talentos**: distribuição pedida (físico 30, mágico 30, defesa 35, suporte 25, experiência 30, ouro 30, utilidade 30, idle 30; 168 menores, 48 intermediários, 24 principais), ids e nomes únicos, ícone, descrição, custo, posição, limite de nível e conexões válidas; todos alcançáveis a partir do Núcleo, sem nós sobrepostos; **cada talento muda o herói** e cada bônus especial é lido pelo combate, pela caçada ou pela economia; a árvore inteira não cabe nos pontos do nível 100.
- **Regras de distribuição**: nó desconectado, sem pontos, duplicado e acima do máximo são bloqueados; intermediários e principais exigem investimento na ramificação; não é possível remover um talento que sustenta outros; talentos exclusivos não coexistem; lixo no save é ignorado; redistribuir exige a Área de Descanso e cobra ouro.
- **Árvores de classe**: 6 especializações por classe com 5 degraus; degraus exigem o anterior e proficiência; nós de arma só valem com a arma equipada; reconhecimento da especialização predominante, do Elementalista e de builds híbridas; nada fica bloqueado pela especialização.
- **39 habilidades**: 3 caminhos de 3 degraus e ápices exclusivos; ids da v0.0.2 mantidos; **os 351 aprimoramentos mudam a habilidade efetiva**; requisitos de maestria e pontos; maestria reduz recarga e custo e aumenta potência sem passar dos limites.
- **Maestrias e combate**: tetos dos bônus; maestria de arma só com a arma equipada; maestria de habilidade só com uso válido; roubo de vida, mana por abate, espinhos, redução de dano, escudos e Égide de Mana com teto (sem invulnerabilidade); conversões; retorno decrescente do dano e teto dos bônus situacionais.
- **Núcleo de Alma**: conquistas concedidas uma única vez, inclusive retroativas; facetas com custo crescente, selos e efeitos permanentes.
- **Builds**: salvar e aplicar talentos, árvore e aprimoramentos sem duplicar pontos; em combate só prioridades e equipamento mudam.
- **Saves**: migração de um personagem como o do jogador sem perder nada, com devolução de pontos; save adulterado com pontos demais é corrigido; pontos por nível.
- **Ponta a ponta**: um Healer ofensivo com talentos e árvore derrota inimigos sozinho.

## Testes nativos no Windows

Roteiro: `fase3.ps1`, fora do repositório (contém caminhos locais). Ele copia o último registro do save real para o perfil de laboratório **sem reserializar** e só ajusta posição e local (Área de Descanso).

### Migração da cópia do save real

O save copiado é um envelope v1 (Guerreiro nível 16, 6.888 de ouro, 692 abates, talento `root`). Depois de abrir:

- Estado em memória na versão 3: classe, nível, ouro, abates e talento preservados.
- 17 pontos de talento (16 níveis + 1 pelo nível 10) e 31 de habilidade (1 + 15 × 2).
- Maestria da espada e escudo iniciada com os 692 abates; 12 pontos de Alma com as conquistas retroativas (nível 5/10/15, 100 abates, 10 chefes, todas as habilidades).
- Após as primeiras gravações: 7 registros v3 em `main` e o envelope v1 original intacto em `main:pre-migration-v1`.

### Janela, chão e passagem de cliques

Os pontos de grade são clicados com o cursor real; o roteiro compara o resultado com o que deveria ser sólido ou transparente.

| Situação | Corretos | Observação |
|---|---|---|
| Área de Descanso | 158/158 | — |
| Árvore de talentos aberta | 161/162 | O ponto divergente (286, 389) fica na altura dos personagens, que se movem entre o cálculo e o clique |
| Árvore expandida | 184/184 | O painel cobre a área toda, então tudo é sólido, como esperado |
| Caçada | 165/166 | Mesmo caso: (373, 389), altura dos personagens |
| Seleção de classe (rodada anterior) | 168/168 | — |

- Janela com 713×550 px físicos e chão em (0, 250, 570, 190) lógicos antes e depois de abrir e expandir a árvore. A posição só mudou quando o roteiro reposicionou a janela.
- Escalas de 0,75× a 3×: proporção da faixa entre 2,993 e 3,000 (arredondamento de pixel), base fixa na borda da área de trabalho e borda direita fixa. Arraste, âncora salva e "sempre no topo" funcionaram.

### Árvore de talentos

- **Dica**: apareceu com o cursor real sobre um nó (nome, categoria, efeito por nível, nível e custo).
- **Clique real**: investiu 1 nível (talentos 1 → 2, pontos 17 → 16).
- **Zoom** (100% → 200%), **Núcleo**, **filtro Defesa**, **Expandir** e **Recolher**: funcionaram. A busca foi conferida nas capturas.
- Canvas da árvore: 1080×300 px físicos. Depois de fechar, sobra **1** canvas no documento (o do palco principal).

### Memória e CPU

Medidos com `Get-Process` somando o processo do jogo e todos os processos filhos do WebView2: memória privada e tempo de CPU em 20 s, em % de um núcleo. São números de uma máquina e de uma rodada; servem para comparar situações, não como garantia.

| Medida | Valor |
|---|---|
| Memória antes de abrir a árvore | 229 MB |
| Abrir e fechar a árvore 15 vezes | pico de 295 MB durante as aberturas; 236 MB depois de fechar |
| CPU no descanso, árvore fechada | 14,1% |
| CPU no descanso, árvore aberta e parada | 11,2% |
| CPU caçando, menus fechados | 14,6% |
| CPU caçando com a árvore aberta | 21,8% |

A árvore aberta e parada não aumentou a CPU, porque ela não tem ticker e só redesenha quando algo muda. Na caçada, a árvore aberta custa mais porque o painel fica sobre o palco animado. **GPU não foi medida.**

### Persistência

O roteiro anotou o estado, encerrou o processo, reabriu e comparou: talentos (`root` e `uti_e`), árvore, pontos de talento e de habilidade, ouro, abates, maestria e Alma iguais.

### Maestria de habilidade em caçada real

Depois de 25 s caçando no 1.0, só as habilidades usadas ganharam maestria: Talho Carmesim 4, Investida 4, Golpe de Ruptura 6, Muralha de Prata 1, Grito da Alma 1; as demais ficaram em 0.

## Capturas

Capturas reais da janela nativa sobre a área de trabalho, em [docs/screenshots/v0.0.3/](screenshots/v0.0.3/). Foram conferidas antes de entrar no repositório: atrás da janela só aparece o papel de parede padrão. Elas também mostraram dois problemas que o navegador não mostrava, já corrigidos:

| Problema | Correção |
|---|---|
| Com a fonte do Windows, as abas do menu Habilidades quebravam linha | Abas sem quebra, aba "Árvore da classe" renomeada para "Classe" e contador de pontos mais curto (o detalhe fica na dica) |
| A árvore da classe passava um pouco da altura do painel | Espaçamento menor entre os nós |

## Estabilidade longa (simulação)

`npx tsx tools/balance/simulate.ts --estabilidade 8`: cada arquétipo, investido no nível 30, caça 8 horas simuladas no estágio 1.9 em modo farm, sem renderização.

| Arquétipo | Abates | Nível final | Quedas | Leituras inválidas | Unidades máx. |
|---|---:|---:|---:|---:|---:|
| Guerreiro defensivo | 14.318 | 90 | 0 | 0 | 9 |
| Guerreiro ofensivo | 19.637 | 100 | 2 | 0 | 9 |
| Mago elemental | 12.902 | 87 | 0 | 0 | 10 |
| Mago arcano | 13.233 | 87 | 0 | 0 | 10 |
| Arqueiro crítico | 12.443 | 86 | 0 | 0 | 9 |
| Arqueiro de área | 12.376 | 85 | 2 | 0 | 10 |
| Healer ofensivo | 11.836 | 84 | 0 | 0 | 10 |
| Healer defensivo | 9.878 | 79 | 0 | 0 | 10 |

"Leituras inválidas" conta vida, mana ou atributos fora dos limites ou não finitos, verificados a cada 5 s simulados. O número de unidades na cena ficou limitado. Os níveis passam do conteúdo atual porque o modo farm repete o 1.9 indefinidamente; isso mede estabilidade, não ritmo de progressão.

## O que não foi testado

- **Janela nativa por horas**: a janela nativa rodou alguns minutos por teste. A estabilidade de horas foi medida só na simulação, sem renderização.
- **GPU**: não medida.
- **Outros monitores e DPIs**: só 1920×1200 a 125%.
- **Instalador**: gerado pelo `build.ps1`, mas a instalação em outra máquina não foi testada.
- **Save da v0.0.2 (formato v2) real**: o save real disponível é da v0.0.1 (envelope v1). A migração v2 → v3 é coberta pelos testes automatizados.
