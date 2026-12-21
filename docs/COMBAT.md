# Combate e atributos

O motor avança em passos de 50 ms. A mesma semente e sequência de comandos produzem os mesmos resultados. Guerreiro ocupa a frente, Arqueiro ocupa o meio e Mago e Healer ficam na retaguarda. A separação usa as larguras de colisão, com folga de 3 px dentro de cada time. As distâncias de ataque e suporte são medidas entre as bordas das unidades.

## Atributos

O valor base de cada atributo derivado vem de `base + perLevel × (nível − 1) + Σ(pontos × escala da classe)`. Nível e pontos de atributo são inteiros limitados, respectivamente, a 1–100 e 0–300 por atributo. Os dados das quatro classes ficam em [classes.json](../src/game/data/classes.json). Talentos e equipamentos entram pela fórmula `(base + Σ bônus aditivos) × max(0, 1 + Σ bônus multiplicativos)`. Valores não finitos são tratados pelo limite inferior ou pela base válida, conforme a origem. Modificadores inválidos são descartados.

| Valores | Limites |
|---|---|
| Vida máxima e mana máxima | 1–25.000 e 0–10.000 |
| Ataque físico e mágico | 0–5.000 |
| Defesa física e mágica | 0–3.000 |
| Regeneração por segundo | Vida 0–500 e mana 0–250 |
| Velocidade de movimento | 0–180 px/s |
| Precisão | 50%–100% |
| Crítico, esquiva e bloqueio | Até 75%, 60% e 60% |
| Multiplicador crítico | 1×–3× |
| Velocidade de ataque | 0–150% de bônus |
| Penetração, redução de recarga e resistência elemental | Até 80%, 50% e 75% |
| Bônus derivados de economia e progressão | Até 300% |

## Acerto e cura

1. O jogo sorteia o acerto com `limite(precisão − esquiva − bônus de esquiva, 5%, 100%)`.
2. O dano inicial é o atributo de escala da ação multiplicado pela potência, pelos modificadores de ataque e do alvo e por uma variação uniforme de 0,9× a 1,1×. Golpes físicos usam defesa física e magias usam defesa mágica. A ação pode usar a defesa do conjurador como escala.
3. A defesa efetiva é `defesa × (1 − penetração de atributo) × (1 − penetração da habilidade)`. A mitigação multiplica o dano por `60 / (60 + defesa efetiva)`. Se a ação for elemental, aplica-se também `1 − resistência do elemento`, inclusive em ataques físicos elementais.
4. Crítico e bloqueio são sorteados separadamente. O crítico usa o multiplicador do atacante e o bloqueio reduz o dano em metade. A guarda reduz uma fração do dano restante e pode devolver parte desse valor ao agressor. Escudos absorvem o dano restante até consumir o próprio valor.
5. A cura instantânea usa o atributo de escala vezes a potência, limitada à vida perdida. Regeneração, sangramento e queimadura são aplicados proporcionalmente a cada passo. A queimadura elemental considera resistência no momento em que é aplicada. Quando a onda acaba, as taxas passivas de vida e mana do herói dobram até o próximo combate.

As recargas de habilidade começam no início da conjuração e usam `max(0,25 s, recarga × (1 − redução de recarga))`. A velocidade de ataque acelera a recuperação do ataque básico. A mana é descontada na conjuração. O motor verifica novamente o alcance antes de acertar ou lançar um projétil. Projéteis já lançados acompanham o alvo. Ataques em área partem do alvo e, para golpes corpo a corpo, também respeitam o alcance da arma.

## Regras e habilidades

As habilidades das quatro classes ficam em [skills.json](../src/game/data/skills.json). O nível e a compatibilidade de arma filtram a lista ativa. O equipamento pode modificar potência, recarga, custo de mana e alcance. As árvores iniciais da v0.0.1 continuam disponíveis quando já existem. Desde a Fase 3, os aprimoramentos ficam em [skill-upgrades.json](../src/game/data/skill-upgrades.json) (veja abaixo).

O combate automático executa a primeira regra habilitada cujos alvos, contexto, condição, recarga e custo de mana permitem a ação. A contagem de área considera os alvos que a habilidade pode alcançar. A reserva é uma porcentagem da mana máxima aplicada só no modo automático. O modo manual usa as mesmas verificações de alcance, recarga, arma e mana. Provocação muda o alvo, marca aumenta o dano recebido, e congelamento ou atordoamento interrompem a ação de inimigos comuns. Chefes têm controle reduzido e continuam suas ações em andamento.

[monsters.json](../src/game/data/monsters.json) define as variantes de elite com os mesmos sprites das criaturas comuns, além das habilidades e recargas do Cavaleiro Profano. Espectros, lobos e carniçais podem receber especializações mecânicas próprias. O Cavaleiro anuncia o Talho Profano antes de executá-lo e conjura Selo Profano quando sua vida cai.

## Fase 3 (v0.0.3): progressões e fórmulas

### Montagem do personagem

`heroBuild()` ([build.ts](../src/game/progression/build.ts)) junta, nesta ordem, os modificadores de atributo de: talentos gerais, árvore da classe (nós com arma só valem com ela equipada), maestria da arma equipada, facetas do Núcleo de Alma, selo da especialização predominante e equipamento. Tudo entra na fórmula de atributos acima e respeita os mesmos limites. Depois vêm as **conversões** (ex.: Juramento de Aço): `destino += origem × razão`, calculadas sobre os valores já limitados e limitadas de novo. Por fim, os **bônus especiais** (chaves de [bonuses.ts](../src/game/progression/bonuses.ts)) são somados e cortados no teto de cada chave. A proficiência de classe soma `bônus de proficiência × mín(1, proficiência ÷ 30)` ao dano físico e mágico.

### Multiplicador de dano

Cada golpe do herói calcula um bônus aditivo:

- `add = dano físico ou mágico + (área ou alvo único) + (habilidade ou ataque básico) + dano elemental (se a ação tiver elemento) + reação elemental`
- **Reação elemental:** se o alvo foi atingido por **outro** elemento nos últimos 4 s, soma `0,2 + bônus de reação` (teto do bônus: 50%).
- **Situacionais**, com teto próprio de **+50%** somados: contra chefe, contra elite, contra morto-vivo, primeiro golpe em alvo com vida cheia, execução (alvo abaixo de 35% de vida), mais execução e dano contra chefes vindos de aprimoramentos da habilidade.
- **Retorno decrescente:** `bônus efetivo = add` até +80%; acima disso, `0,8 + (add − 0,8) × 0,5`, com teto de **+200%**. O multiplicador do golpe é `1 + bônus efetivo` (e a fórmula de dano ainda o limita a 0–8×).
- Do lado de quem apanha: `× (1 − mín(75%, redução + redução contra chefes (se o atacante for chefe) + resistência abaixo de 30% de vida))`.

### Efeitos ao acertar, ao apanhar e ao derrotar

| Efeito | Regra |
|---|---|
| Roubo de vida | cura `dano causado × (roubo + roubo da habilidade)`; teto 12% |
| Vínculo (roubo compartilhado) | cura o aliado mais ferido (sozinho, o próprio herói) em `dano × valor`; teto 8% |
| Frenesi | ataques básicos seguidos no mesmo alvo acumulam até 5 cargas; cada carga dá `valor` de velocidade de ataque (teto 4% por carga = 20%); trocar de alvo zera |
| Espinhos | devolve `dano recebido × valor` a atacantes corpo a corpo; teto 50%; não reflete reflexos |
| Bloqueio | cura `vida máxima × valor` (teto 5%) e tem `chance` (teto 50%) de contra-atacar com o ataque básico; contra-ataques não geram outro contra-ataque |
| Égide de Mana | `valor` do dano que sobra depois do escudo é pago com mana, 1 por 1, enquanto houver mana; teto 50% |
| Escudos | escudos se somam até **60% da vida máxima**; força dos escudos multiplica o valor |
| Escudo de onda | no início de cada onda e de cada chefe, escudo de `vida máxima × valor` (teto 50%, ainda sujeito ao teto de 60%) |
| Recuperação entre ondas | regeneração passiva × `2 + valor` entre ondas (era ×2) |
| Cura | `atributo × potência × (1 + poder de cura) × (1 + cura recebida do alvo)`; cura excedente pode virar escudo (teto 30%) |
| Ao derrotar | devolve `mana máxima × valor` (teto 15%), `vida máxima × valor` (teto 10%) e adianta todas as recargas em `valor` segundos (teto 1,5 s); vale para abates por dano contínuo |
| Habilidade que derrota | devolve `custo × reembolso` de mana e adianta a própria recarga |

### Habilidades efetivas

`effectiveSkill()` aplica, em ordem: aprimoramentos (caminhos e degraus), modificadores da árvore da classe, modificadores de equipamento e maestria da habilidade (por nível: −0,5% recarga, −0,5% mana, +0,5% potência, até o nível 50). Depois os bônus gerais: custo de mana × `(1 − redução)` (teto 40%), raio × `(1 + bônus de raio)` (teto 50%, raio máximo 570 px), `+ alvos extras` em habilidades de vários inimigos (teto +2, máximo 12) e alcance `+ bônus` (teto 40 px). Todos os campos são limitados: recarga da habilidade entre 0,5 s e 300 s antes da redução de recarga (teto 50%; o motor nunca usa menos de 0,25 s), custo de mana 0–500, potência 0–10, até 12 alvos, saltos até 4 (alvos a até 60 px, com 60% da força), golpe extra até 100%, execução até 100%, roubo de vida da habilidade até 25%, reembolso de mana até 100% do custo e crítico extra até 50%.

### Pontos e redistribuição

| Progressão | Regra |
|---|---|
| Pontos de talento | `nível + piso(nível ÷ 10)` no total |
| Pontos de habilidade | `1 + (nível − 1) × 2` no total, divididos entre aprimoramentos (1 por nível) e árvore da classe (1, 2 ou 3 por nível de nó) |
| Saldo | sempre `total ganho − total investido`; ao carregar um save, investimentos inválidos são descartados e devolvidos |
| Redistribuir | só na Área de Descanso, `ceil(pontos devolvidos × (5 + 1,5 × nível))` de ouro, com confirmação. Investir é permitido em qualquer lugar |
| Maestria de arma | por abate com a arma equipada: 1 (comum), 3 (elite) ou 5 (chefe), × (1 + ganho de maestria); nível pela mesma curva da proficiência; +0,5% dano e +0,05% precisão por nível; marcos nos níveis 10, 25 e 50 |
| Maestria de habilidade | `1 + ganho de maestria` por uso válido (acertou, curou ≥ 1, ou bônus/defesa com inimigos presentes), uma vez por conjuração |

### Economia, experiência e idle

- XP e ouro de elites e chefes: `× (1 + bônus de desafio)` (teto +200%).
- Ritmo de Caçada: a cada 10 min caçando sem cair, +1 carga (até 10); XP e ouro × `(1 + cargas × valor)` (teto 5% por carga). Cair zera.
- Raridade: a chance de subir de raridade nos drops soma o bônus (limitado a +30% efetivos no sorteio).
- Offline: limite de `8 + horas extras` (teto +8 h).
- Retorno Imediato: tempo para se reerguer × `(1 − valor)` (teto 60%).

### Proteções contra quebra de balanceamento

Nenhuma fonte cria mana infinita (reembolsos são frações do custo e a mana por abate tem teto), invulnerabilidade (escudos ≤ 60% da vida, redução total ≤ 75%), recarga negativa (mínimo de 0,25 s) ou multiplicadores sem fim (retorno decrescente, teto de +200% e tetos por chave). O relatório [BALANCE_REPORT_PHASE3.md](BALANCE_REPORT_PHASE3.md) mostra os valores medidos.
