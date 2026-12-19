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

As habilidades das quatro classes ficam em [skills.json](../src/game/data/skills.json). O nível e a compatibilidade de arma filtram a lista ativa. O equipamento pode modificar potência, recarga, custo de mana e alcance. As árvores iniciais da v0.0.1 continuam disponíveis quando já existem. Os novos dados reservam o campo de aprimoramentos para a Fase 3.

O combate automático executa a primeira regra habilitada cujos alvos, contexto, condição, recarga e custo de mana permitem a ação. A contagem de área considera os alvos que a habilidade pode alcançar. A reserva é uma porcentagem da mana máxima aplicada só no modo automático. O modo manual usa as mesmas verificações de alcance, recarga, arma e mana. Provocação muda o alvo, marca aumenta o dano recebido, e congelamento ou atordoamento interrompem a ação de inimigos comuns. Chefes têm controle reduzido e continuam suas ações em andamento.

[monsters.json](../src/game/data/monsters.json) define as variantes de elite com os mesmos sprites das criaturas comuns, além das habilidades e recargas do Cavaleiro Profano. Espectros, lobos e carniçais podem receber especializações mecânicas próprias. O Cavaleiro anuncia o Talho Profano antes de executá-lo e conjura Selo Profano quando sua vida cai.
