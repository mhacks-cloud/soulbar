# Relatório de testes — interfaces e HUDs (revisão da v0.0.3)

Branch `claude/interfaces`, criada a partir de `claude/combate-vivo` (`8edf0c1`). Windows 10 Pro 19045, 125% de DPI, tela 1920×1200. Todos os testes nativos usaram o perfil de laboratório `com.soulbar.lab`, com um save semeado a partir de uma cópia de inspeção. Os saves `com.soulbar.desktop` (progresso real) e `com.soulbar.teste002c` não foram abertos. Antes de começar, os três perfis foram copiados para uma pasta de backup fora do repositório.

**Versão:** continua **0.0.3**. A v0.0.3 ainda está em revisão e não foi publicada, então esta atualização entra como mais um item da Fase 3 no [ROADMAP](../ROADMAP.md), como já foi feito com o combate vivo. Nenhuma fase nova foi iniciada.

## O que não mudou

| Verificação | Resultado |
|---|---|
| 49 hashes visuais da v0.0.1 (`sha256sum -c docs/ASSET_INTEGRITY_V0.0.1.sha256`) | **49/49 OK** |
| Sprites, animações, monstros, cenários, Área de Descanso, atlas da jornada e dos ícones da Fase 3 | sem mudança (arquivos não tocados) |
| Árvore de talentos (240 talentos, ligações, ícones, custos e regras) | sem mudança; só passou a abrir como painel |
| Fórmulas e balanceamento: `npm run balance` | 144 execuções, tabela **idêntica** a `docs/balance/phase3-table.md` (56 de 56 linhas) |
| Formato do save | sem migração: `world.bestTimes` é opcional e começa vazio |
| Janela 570×440 lógicos (faixa 570×190, 3:1), transparência e click-through | iguais; a janela mediu 713×550 px físicos a 125% antes e depois de abrir e fechar painéis |

## Automáticos

| Verificação | Resultado |
|---|---|
| `.\scripts\test.ps1 -Native -WithHud` | **APROVADO** |
| `npx tsc --noEmit` | sem erros |
| Vitest | **195/195** (14 arquivos; 32 testes novos em `tests/interfaces.test.ts`) |
| `cargo test` | 9/9 |
| Click-through oficial (10 pontos fixos, janela real) | 10/10 |
| `npm run ui` duas vezes | saída idêntica (8 de 8 arquivos; gerador determinístico) |

`tests/interfaces.test.ts` cobre:
- **Gerenciador de painéis:** limites da janela, todos os painéis cabem em 570×440 e abrem acima da faixa, ordem da barra (Mundo, Personagem, Inventário, Habilidades, Talentos, Configurações), Inventário e Personagem lado a lado sem sobreposição, painéis sempre inteiros mesmo sem espaço, posição lembrada de painel movido, trazer para a frente, dicas sempre dentro da janela, nenhuma animação CSS infinita e nenhum canto arredondado no estilo dos painéis.
- **Mochila cheia (60 itens, todas as bases e raridades):** os filtros somam a mochila inteira e só usam categorias existentes, busca sem acento, as 5 ordenações sem perder itens, ícone no atlas para toda base, slot, material, habilidade, categoria e nó do mapa.
- **Venda e proteção:** venda em massa recusa protegidos e peças de build e soma o ouro exato; venda individual de item protegido é recusada até tirar a proteção; equipados nunca entram.
- **Equipamento e presets:** trocar o equipamento não duplica nem perde itens; preset de equipamento restaura exatamente os mesmos itens; preset de automação muda só prioridades, habilidades e política; reordenação só muda a ordem.
- **Ficha de atributos:** para as 4 classes, com equipamento, a soma da origem de **todos** os atributos fecha com o valor real do combate (`heroBuild`); a origem dos bônus soma o total aplicado; as 5 categorias pedidas.
- **Mundo:** estado de cada estágio vindo do save (aberto, bloqueado, concluído, atual), monstros reais das ondas e registro do melhor tempo ao vencer o chefe.
- **Habilidades:** filtros sem passivas inventadas; cada habilidade cai em exatamente um tipo.
- **Renderização (sem navegador):** para as 4 classes, com a mochila cheia, Inventário, Personagem (os 11 slots), Habilidades, Mundo (os 4 botões) e Combate automático renderizam.

## Nativos (janela real, perfil de laboratório)

Roteiros em `D:\Soubar-teste\auditoria\nativo\` (fora do repositório): `interfaces.ps1`, `cliques-paineis.ps1`, `cpu-ui.ps1`, `cpu-ab.ps1` e `cpu-versoes.ps1`. O teste de cliques move o cursor real e confere, ponto a ponto, se a janela sob o cursor é o SOULBAR quando deve ser e se deixa passar quando não deve.

| Teste | Resultado |
|---|---|
| Abrir cada painel (Mundo, Personagem, Inventário, Habilidades, Talentos, Configurações, Builds, Party) | todos abrem acima da faixa, encostados nela, dentro da janela |
| Personagem + Inventário juntos | lado a lado (x 2 e 299), sem sobreposição; clicar no de trás o traz para a frente |
| Dica do item com o mouse real | aparece completa (200×161) e dentro da janela |
| Arrastar com o mouse real, da mochila para o slot | equipou a peça certa no slot certo; a peça antiga voltou para a mochila; sem duplicação |
| Vistas internas (venda em massa, coleta automática, ficha por categoria, especialização, Núcleo de Alma, melhorias, automação, classe, maestrias) | todas abrem |
| Dica da barra principal | "Mundo — Mapa da campanha e estágios" |
| Combate automático com 2 painéis abertos | a caçada continuou (8,2 s de simulação em 8 s, com abates) |
| Esc | fecha o painel do topo |
| Fechar todos | nenhum `.sb-win` fica no DOM; só o canvas do jogo continua |
| Cliques com painéis abertos, cena parada (caçada congelada): Personagem + Inventário, Mundo, Habilidades, Talentos e fechados | **260/260, 186/186, 186/186, 184/184, 169/169** |
| Cliques com painéis abertos na Área de Descanso: Personagem + Inventário, Builds e fechados | **260/260, 163/163, 160/160** |
| Cliques caçando, com tudo em movimento | 2 a 5 diferenças por rodada, todas na faixa (y 355 e 389, linha do chão e dos personagens), onde monstros e cenário se movem entre a leitura da grade e o teste do cursor. É o mesmo efeito do relatório do combate vivo; com a cena parada, 100% |

### CPU e memória

As medições desta máquina oscilaram muito durante a sessão: com painéis fechados, a mesma caçada deu de 34% a 60% de um núcleo em rodadas diferentes. Por isso os números absolutos **não** são comparáveis com os relatórios anteriores (no combate vivo, a caçada deu 20–23%). Para separar o efeito das interfaces da carga da máquina, fiz três comparações na mesma sessão:

| Comparação (% de um núcleo, média de rodadas alternadas) | Resultado |
|---|---|
| Build anterior (`8edf0c1`) × build atual, alternando 2 vezes cada, painéis fechados | descanso **42,6 e 44,7%** (anterior) × **42,7 e 43,9%** (atual); caçada **50,6 e 51,0%** × **49,3 e 52,1%**: sem diferença |
| Descanso com a camada nova de painéis × sem ela (4 voltas alternadas) | 43,9% × 45,9%: sem custo mensurável |
| Caçada com a árvore de talentos aberta (botão "Talentos" nas duas versões), anterior × atual, alternando 2 vezes cada | anterior **49,0 e 47,6%** × atual **45,7 e 52,3%**: sem diferença. Numa rodada isolada, a árvore chegou a medir 74–79%, mas a comparação alternada mostrou que era a oscilação da máquina |
| Mundo aberto com as primeiras animações de seleção (CSS infinitas) × sem elas | 103% e 96% × 54%. **Corrigido:** as animações infinitas viraram destaques estáticos; depois da correção, com o Mundo aberto, 47,7%, e com e sem animações 47,8% × 46,5% |

Memória privada do processo durante a caçada: 243–268 MB, com ou sem painéis (o combate vivo mediu 212–214 MB; a diferença não foi isolada e pode vir do save de teste, que tinha a mochila cheia). **A GPU não foi medida.**

## Capturas

Capturas reais da janela nativa a 125% de DPI, com uma janela de fundo neutra (degradê) atrás do SOULBAR, para não expor a área de trabalho. Ficam em [docs/screenshots/interfaces/](screenshots/interfaces/).

## Executável e instalador

`.\scripts\build.ps1` gerou, a partir desta branch:

| Arquivo | Tamanho | SHA-256 |
|---|---|---|
| `src-tauri/target/release/soulbar.exe` | 5,1 MB | `c7aec035f3b308e3a2ea538f4d74d3a1728cee89f0b3f309f30888278267f21f` |
| `src-tauri/target/release/bundle/nsis/SOULBAR_0.0.3_x64-setup.exe` | 2,5 MB | `45a5eb414779ae9e2bf5f6adbc39a3ef268d632a7ea763ecc058e89b1c18e6fd` |

Os testes nativos usaram o mesmo código compilado com o identificador de laboratório (`com.soulbar.lab`), para não tocar no save real.

## O que não foi testado

- Monitores com DPI diferente de 125% e mais de um monitor: o layout é o mesmo da faixa (escala por CSS e área útil calculada no Rust), mas não foi medido nesta rodada.
- O instalador gerado não foi instalado nem executado; o executável oficial foi compilado e não foi aberto no perfil real.
- GPU.
- Party e Builds só foram abertos e conferidos visualmente; as regras deles não mudaram.

## Limitações conhecidas

- Não há consumíveis no jogo, então o inventário não tem esse filtro; "Secundárias e escudos" é a categoria extra que existe.
- Habilidades passivas não existem; o filtro não as inventa.
- O melhor tempo de cada estágio é registrado a partir desta versão: estágios concluídos antes aparecem como "Ainda não registrado" até a próxima vitória.
- Os estágios 1.1 a 1.9 continuam bloqueados (Fase 4); o 2.0 só aparece no mapa como entrada do próximo mundo.
