# Relatório de balanceamento — Fase 3 (v0.0.3)

Todos os números abaixo foram **medidos** com o simulador [tools/balance/simulate.ts](../tools/balance/simulate.ts), que roda o mesmo combate do jogo (passo de 50 ms, `Rng` com semente) sem desenhar nada. Nada foi estimado à mão.

```powershell
npm run balance              # 30 min × 3 sementes por execução (~40 s no total)
npm run balance -- --quick   # 10 min por execução
npx tsx tools/balance/simulate.ts --estabilidade 8   # 8 h simuladas por arquétipo (ver TEST_REPORT_PHASE3.md)
npm run balance -- --detail 30           # atributos, bônus e habilidades de cada arquétipo
npm run balance -- --ablate mage_elem    # contribuição de talentos, árvore e aprimoramentos
```

A saída fica em [docs/balance/phase3-table.md](balance/phase3-table.md) e [docs/balance/phase3-results.json](balance/phase3-results.json) (cada execução, com o dano por habilidade).

> Desde a v0.0.4 os estágios 1.4 e 1.9 têm monstros próprios, então a tabela atual mede o conteúdo da Fase 4. A comparação e a simulação por estágio estão em [BALANCE_REPORT_PHASE4.md](BALANCE_REPORT_PHASE4.md).

## Método

- Cada arquétipo é um personagem montado do zero até o nível alvo, com **o mesmo** equipamento comum do nível em todos os espaços, maestria de arma `nível ÷ 2`, proficiência de classe e maestria das habilidades `nível ÷ 3` (iguais para todos). Muda só a arma do estilo, os atributos, os talentos, a árvore da classe e os aprimoramentos.
- Pontos de talento: caminho até três talentos-alvo, depois os menores mais baratos das duas categorias do arquétipo. Pontos de habilidade: metade na árvore da classe (ramificações em ordem), metade nos aprimoramentos de quatro habilidades.
- As linhas **base** são a mesma classe sem talentos, árvore ou aprimoramentos, para medir o que a Fase 3 acrescenta.
- Caçada no modo **farm** (repete o estágio, com chefe a cada N abates). Os estágios 1.1–2.0 ainda não têm cenário; a simulação usa apenas os dados de combate deles. `sim.pressao` é uma cópia do 2.0 com dificuldade 10, só para medir sobrevivência.
- Métricas: **DPS efetivo** = dano do herói sem contar o excesso sobre a vida restante do alvo, dividido pelo tempo com inimigos vivos; **DPS no chefe** = dano no chefe ÷ tempo com chefe vivo; **Sem mana** = fração do tempo em combate com mana abaixo do custo da habilidade de dano ou cura mais barata; **Chefe (s)** = tempo médio entre o surgimento e a derrota do chefe.

| Arquétipo | Classe e arma | Talentos-alvo | Árvore | Aprimoramentos |
|---|---|---|---|---|
| Guerreiro defensivo | espada e escudo | Muralha Inabalável, Última Resistência, Vigor Incessante | Cavaleiro, Colosso | Muralha de Prata, Talho, Desafio, Revide |
| Guerreiro ofensivo | martelo | Carrasco do Caos, Frenesi Rubro, Juramento de Aço | Colosso, Berserker | Esmagamento, Talho, Golpe Pesado, Grito |
| Mago elemental | foco de fogo | Convergência Elemental, Tempestade Interior, Fluxo Eterno | Piromante, Elementalista, Criomante | Bola de Fogo, Meteoro, Nova Gélida, Tempestade |
| Mago arcano | foco arcano | Coração de Mana, Fluxo Eterno, Égide de Mana | Arcanista | Dardo Arcano, Escudo de Mana, Bola de Fogo, Tempestade |
| Arqueiro crítico | arco longo | Carrasco do Caos, Frenesi Rubro, Mente Acelerada | Atirador, Rastreador | Tiro Preciso, Perfurante, Marca, Rajada |
| Arqueiro de área | arco curto | Tempestade Interior, Mente Acelerada, Frenesi Rubro | Patrulheiro, Caçador | Rajada, Chuva, Armadilha, Flecha de Fogo |
| Healer ofensivo | cajado sagrado | Vínculo Sagrado, Convergência Elemental, Coração de Mana | Inquisidor, Exorcista | Castigo, Julgamento, Raio, Cura |
| Healer defensivo | cajado sagrado | Transbordar da Luz, Égide Radiante, Última Resistência | Sacerdote, Guardião Divino | Cura, Barreira, Renovação, Castigo |

## Resultados da v0.0.3 antes do combate vivo

Tabelas da rodada publicada no commit `3fb5461`, mantidas como referência. A tabela atual, já com a marcha e as ondas do combate vivo, fica em [docs/balance/phase3-table.md](balance/phase3-table.md); a diferença está na seção [Combate vivo](#combate-vivo-efeito-do-novo-ritmo).


### Nível 15 — estágio 1.4 (30 min × 3 sementes)

| Arquétipo | DPS efetivo | DPS no chefe | Dano recebido/s | Cura/s | Sem mana | Quedas/h | Chefe (s) | XP/h | Ouro/h | Abates/h |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro (base) | 47,6 | 49,3 | 3,5 | 0,0 | 51% | 0,0 | 20,0 | 47.262 | 15.334 | 840 |
| Guerreiro defensivo | 53,7 | 61,5 | 2,4 | 0,0 | 6% | 0,0 | 16,1 | 52.738 | 17.118 | 934 |
| Guerreiro ofensivo | 63,7 | 87,2 | 2,3 | 0,0 | 0% | 0,0 | 11,3 | 61.293 | 19.901 | 1.085 |
| Mago (base) | 58,1 | 74,6 | 0,3 | 0,0 | 4% | 0,0 | 13,1 | 56.439 | 18.323 | 998 |
| Mago elemental | 67,0 | 97,2 | 0,0 | 0,0 | 1% | 0,0 | 10,2 | 64.142 | 20.826 | 1.134 |
| Mago arcano | 67,5 | 81,9 | 0,0 | 0,0 | 0% | 0,0 | 11,9 | 64.468 | 20.927 | 1.143 |
| Arqueiro (base) | 54,9 | 67,1 | 0,7 | 0,0 | 43% | 0,0 | 14,7 | 53.793 | 17.479 | 949 |
| Arqueiro crítico | 59,7 | 89,5 | 0,2 | 0,0 | 39% | 0,0 | 11,0 | 57.989 | 18.833 | 1.023 |
| Arqueiro de área | 56,3 | 62,5 | 0,7 | 0,0 | 41% | 0,0 | 15,8 | 55.016 | 17.871 | 971 |
| Healer (base) | 51,0 | 56,0 | 0,6 | 0,0 | 0% | 0,0 | 17,5 | 50.286 | 16.313 | 893 |
| Healer ofensivo | 60,4 | 82,7 | 0,2 | 0,0 | 0% | 0,0 | 11,9 | 58.490 | 18.987 | 1.035 |
| Healer defensivo | 50,9 | 53,3 | 0,5 | 0,0 | 0% | 0,0 | 18,5 | 50.208 | 16.287 | 891 |

### Nível 30 — estágio 1.9 (30 min × 3 sementes)

| Arquétipo | DPS efetivo | DPS no chefe | Dano recebido/s | Cura/s | Sem mana | Quedas/h | Chefe (s) | XP/h | Ouro/h | Abates/h |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro (base) | 121,8 | 124,3 | 13,7 | 0,0 | 41% | 18,0 | 18,1 | 126.928 | 41.360 | 1.039 |
| Guerreiro defensivo | 153,1 | 154,9 | 10,6 | 0,0 | 55% | 0,0 | 14,7 | 162.348 | 52.956 | 1.333 |
| Guerreiro ofensivo | 215,6 | 405,9 | 14,7 | 0,0 | 68% | 3,3 | 5,6 | 219.428 | 71.564 | 1.802 |
| Mago (base) | 145,7 | 149,0 | 2,4 | 0,0 | 4% | 6,0 | 15,3 | 153.852 | 50.164 | 1.265 |
| Mago elemental | 188,6 | 218,8 | 0,2 | 0,0 | 0% | 0,0 | 10,4 | 196.296 | 64.064 | 1.607 |
| Mago arcano | 192,2 | 208,3 | 0,1 | 0,0 | 0% | 0,0 | 10,9 | 199.360 | 65.024 | 1.639 |
| Arqueiro (base) | 130,5 | 131,6 | 4,2 | 0,0 | 51% | 10,0 | 17,0 | 136.604 | 44.524 | 1.125 |
| Arqueiro crítico | 166,7 | 236,2 | 1,5 | 0,0 | 49% | 0,0 | 9,6 | 175.760 | 57.360 | 1.439 |
| Arqueiro de área | 153,9 | 155,3 | 1,9 | 0,0 | 45% | 1,3 | 14,7 | 162.860 | 53.156 | 1.331 |
| Healer (base) | 126,6 | 108,9 | 3,4 | 1,4 | 0% | 0,0 | 20,9 | 136.612 | 44.548 | 1.125 |
| Healer ofensivo | 165,9 | 196,7 | 1,5 | 0,0 | 0% | 0,0 | 11,5 | 175.048 | 57.096 | 1.438 |
| Healer defensivo | 133,6 | 109,8 | 2,2 | 0,0 | 0% | 0,0 | 20,8 | 143.712 | 46.896 | 1.180 |

### Nível 30 — estágio 2.0 (30 min × 3 sementes)

| Arquétipo | DPS efetivo | DPS no chefe | Dano recebido/s | Cura/s | Sem mana | Quedas/h | Chefe (s) | XP/h | Ouro/h | Abates/h |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro (base) | 87,9 | 85,1 | 7,8 | 0,0 | 71% | 0,7 | 31,2 | 98.117 | 33.483 | 665 |
| Guerreiro defensivo | 112,9 | 119,1 | 4,4 | 0,0 | 0% | 0,0 | 22,3 | 124.180 | 42.420 | 834 |
| Guerreiro ofensivo | 161,4 | 266,8 | 5,6 | 0,0 | 0% | 0,0 | 10,0 | 169.050 | 57.750 | 1.136 |
| Mago (base) | 150,3 | 156,9 | 1,6 | 0,0 | 2% | 0,7 | 16,9 | 158.970 | 54.297 | 1.070 |
| Mago elemental | 201,0 | 240,4 | 0,1 | 0,0 | 0% | 0,0 | 11,0 | 202.650 | 69.230 | 1.361 |
| Mago arcano | 181,4 | 230,4 | 0,0 | 0,0 | 0% | 0,0 | 11,5 | 186.317 | 63.630 | 1.255 |
| Arqueiro (base) | 137,2 | 136,9 | 2,3 | 0,0 | 51% | 2,0 | 19,3 | 145.320 | 49.653 | 975 |
| Arqueiro crítico | 171,0 | 258,3 | 0,2 | 0,0 | 41% | 0,0 | 10,3 | 177.520 | 60.667 | 1.189 |
| Arqueiro de área | 163,8 | 169,6 | 1,2 | 0,0 | 32% | 0,0 | 15,7 | 171.010 | 58.403 | 1.152 |
| Healer (base) | 106,2 | 114,3 | 5,2 | 3,0 | 0% | 0,0 | 23,3 | 117.320 | 40.040 | 796 |
| Healer ofensivo | 168,5 | 218,8 | 0,2 | 0,0 | 0% | 0,0 | 11,9 | 175.467 | 59.920 | 1.183 |
| Healer defensivo | 109,0 | 112,9 | 3,3 | 0,0 | 0% | 0,0 | 23,3 | 120.167 | 41.020 | 813 |

### Nível 30 — estágio sim.pressao (30 min × 3 sementes)

| Arquétipo | DPS efetivo | DPS no chefe | Dano recebido/s | Cura/s | Sem mana | Quedas/h | Chefe (s) | XP/h | Ouro/h | Abates/h |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Guerreiro (base) | 100,4 | 93,8 | 12,1 | 0,0 | 47% | 13,3 | 37,0 | 108.167 | 36.900 | 515 |
| Guerreiro defensivo | 128,6 | 104,4 | 7,1 | 0,0 | 21% | 0,0 | 36,4 | 144.600 | 49.400 | 681 |
| Guerreiro ofensivo | 208,4 | 273,0 | 8,8 | 0,0 | 0% | 0,0 | 13,9 | 221.033 | 75.500 | 1.041 |
| Mago (base) | 183,9 | 170,8 | 3,4 | 0,0 | 4% | 10,0 | 21,6 | 191.533 | 65.400 | 905 |
| Mago elemental | 285,5 | 310,0 | 0,0 | 0,0 | 0% | 0,0 | 12,2 | 288.100 | 98.433 | 1.354 |
| Mago arcano | 248,8 | 286,6 | 0,1 | 0,0 | 0% | 0,0 | 13,2 | 257.100 | 87.833 | 1.210 |
| Arqueiro (base) | 158,4 | 144,0 | 7,2 | 0,0 | 48% | 20,0 | 23,7 | 158.533 | 54.133 | 750 |
| Arqueiro crítico | 217,7 | 280,4 | 1,0 | 0,0 | 46% | 0,0 | 13,6 | 229.900 | 78.500 | 1.086 |
| Arqueiro de área | 197,2 | 175,8 | 3,2 | 0,0 | 43% | 4,7 | 21,1 | 206.900 | 70.700 | 972 |
| Healer (base) | 123,3 | 113,2 | 11,6 | 9,6 | 0% | 0,0 | 33,4 | 138.700 | 47.300 | 662 |
| Healer ofensivo | 226,5 | 257,3 | 0,7 | 0,0 | 0% | 0,0 | 14,7 | 238.400 | 81.467 | 1.118 |
| Healer defensivo | 132,3 | 118,2 | 6,7 | 2,8 | 0% | 0,0 | 32,2 | 148.400 | 50.667 | 702 |

### Limites observados (todas as execuções)

- Maior escudo acumulado: 60% da vida máxima (teto 60%).
- Menor recarga de habilidade: 1,33 s; menor custo de mana: 3,88.
- Maior crítico: 41%; maior redução de recarga: 14%; maior esquiva: 20%; maior bloqueio: 26%.

## Leitura

- **Todos os oito arquétipos jogam sozinhos.** No estágio 1.9 só caíram o Guerreiro ofensivo (3,3 por hora) e o Arqueiro de área (1,3), contra 18 e 10 por hora das bases de Guerreiro e Arqueiro. No cenário de pressão só o Arqueiro de área caiu (4,7 por hora), contra 10–20 por hora das bases de Guerreiro, Mago e Arqueiro.
- **Ganho da Fase 3 sobre a base** (nível 30, estágio 1.9): XP por hora de +5% (Healer defensivo) a +73% (Guerreiro ofensivo); tempo de chefe 14% a 69% menor nas builds ofensivas. As defensivas trocam dano por sobrevivência: no cenário de pressão o Guerreiro defensivo recebe 41% menos dano por segundo que a base e não cai (a base cai 13 vezes por hora); o Healer defensivo recebe 42% menos dano que a base.
- **Healer.** O Healer ofensivo mata chefes no mesmo ritmo dos Magos e do Arqueiro crítico e tem um dos maiores XP por hora; o defensivo é o mais lento contra chefes, mas é o que menos depende de equipamento para sobreviver. Os dois continuam viáveis sozinhos, com dano em área.
- **Especialização vs. alvo.** O Mago elemental limpa ondas melhor (maior XP/h no cenário de pressão); o arcano fica perto dele contra chefes. O Arqueiro de área limpa ondas melhor que o crítico só quando há muitos inimigos juntos; contra chefes, o crítico é bem mais rápido.

## Combate vivo: efeito do novo ritmo

A atualização de combate vivo mudou o **ritmo** da caçada, não as fórmulas:
- o grupo caminha entre as ondas, sem parar;
- a câmera recentraliza o herói quando ninguém está lutando;
- os inimigos entram pela borda direita, um a um (intervalo definido em `stages.json`);
- o chefe é anunciado antes de surgir;
- as ondas ganharam variantes resistentes e crescimento por dificuldade;
- a próxima onda surge depois de `lead + pause` = 1,2 + 1,4 s de caminhada.

Mesmo método e mesmas sementes da rodada anterior (`npm run balance`, 144 execuções). Variação de XP por hora em relação à tabela acima:

| Cenário | Faixa (mediana) | Observação |
|---|---|---|
| Nível 15, estágio 1.4 | +3% a +21% (+14%) | ritmo um pouco mais rápido para todos; nenhuma queda |
| Nível 30, estágio 1.9 | −19% a +26% (+12%) | as ondas novas do 1.9 chegam em grupos e favorecem dano em área à distância (Healer ofensivo +26%, Magos +16% a +18%); guerreiros investidos −17% a −19%, mas o Guerreiro ofensivo deixou de cair (3,3 → 0 por hora); Arqueiro de área cai 5,3 vezes por hora (antes 1,3) |
| Nível 30, estágio 2.0 | −13% a +2% (−6%) | sem novas quedas |
| Nível 30, pressão | −13% a 0% (−4%) | sem novas quedas |

Nenhum teto foi ultrapassado (limites iguais aos da rodada anterior) e os oito arquétipos continuam jogando sozinhos. O desvio no 1.9 fica registrado para o ajuste dos estágios 1.1–1.9 na Fase 4, que é quando eles ganham monstros, chefes e cenários próprios; hoje eles seguem bloqueados no jogo.

`npx tsx tools/balance/simulate.ts --rastro warrior_off 1.9 60` imprime a linha do tempo de uma caçada (marcha, encontros, ondas e posições) para depurar o ritmo.

## Ajustes feitos a partir da simulação

A primeira rodada contava o dano total, inclusive o excesso sobre a vida restante, e mostrava o Mago elemental com 4× o dano da base. Ao separar o dano efetivo, ficou claro que a maior parte era excesso em área sobre monstros quase mortos. Mesmo assim, a soma de bônus aditivos crescia rápido demais, e foram feitas estas mudanças:

| Mudança | Antes | Depois | Por quê |
|---|---|---|---|
| Retorno decrescente do bônus de dano | soma direta | até +80% inteiro, depois metade, teto +200% | impedir multiplicador sem fim |
| Teto dos bônus situacionais (chefe, elite, morto-vivo, primeiro golpe, execução) | sem teto conjunto | +50% somados | builds de chefe não podem empilhar tudo |
| Teto de reação elemental | 100% | 50% | reações dobravam o dano do Elementalista |
| Teto de dano em área / contínuo / execução / contra chefes | 150% / 200% / 100% / 150% | 100% / 100% / 60% / 100% | coerência com o retorno decrescente |
| Frenesi (teto por carga; Frenesi Rubro) | 8%; 4% | 4%; 2% | velocidade de ataque acumulada no chefe |
| Carrasco do Caos | +40% execução, +12% chefes | +30%, +8% | Guerreiro ofensivo muito à frente |
| Golpe Titânico (Colosso) | +15% chefes, +20% Golpe Pesado | +10%, +15% | idem |
| Ira Sem Fim (Berserker) | +10% ataque, +8% velocidade | +8%, +5% | idem |
| Arcanista | sem bônus de dano | Eficiência +3% dano mágico por nível; Domínio Arcano converte 5% da mana (era 4%) e +12% dano de habilidades; selo +8% dano de habilidades | o arcano ganhava só +36% sobre a base |

## Pontos de atenção (não resolvidos nesta fase)

- **Ondas do 1.9 no combate vivo.** Ver [Combate vivo](#combate-vivo-efeito-do-novo-ritmo): favorecem dano em área à distância; reajustar com o conteúdo da Fase 4.
- **Guerreiro ofensivo contra chefes.** Mesmo depois dos ajustes, ele derrota o chefe em ~5,6 s no estágio 1.9, contra 9,6–11,5 s das outras builds ofensivas. A medição por partes (`--ablate warrior_off`) mostra que o ganho vem da soma de muitos talentos menores físicos (ataque, velocidade e penetração), não de um talento principal; os ajustes nos principais quase não mudaram o resultado. A contrapartida já existe: é o único investido que cai no estágio 1.9 (3,3 por hora). Fica registrado para rever junto com os chefes do Mundo 2, sem iniciar a Fase 4 agora.
- **Mana do Arqueiro e do Guerreiro.** Os dois passam 40–70% do combate sem mana para habilidades e seguem no ataque básico. Isso já acontecia na v0.0.2 (o teste de equilíbrio do Guerreiro exige menos de 70% sem mana) e não foi alterado.
- **Cura medida.** Sozinho, o Healer quase não precisa se curar nos estágios do próprio nível (no máximo 3 de vida por segundo); a cura só cresce no cenário de pressão (2,8 a 9,6 por segundo).

## Limites verificados

Em todas as execuções investidas: escudo acumulado nunca passou de 60% da vida máxima (o teto); a menor recarga observada foi 1,33 s e o menor custo de mana 3,88 (nenhuma habilidade gratuita ou sem recarga); crítico máximo 41%, redução de recarga máxima 14%, esquiva máxima 20% e bloqueio máximo 26%, todos abaixo dos tetos. `tests/phase3.test.ts` cobre os tetos de bônus, o teto de escudo, o retorno decrescente e o teto dos bônus situacionais.
