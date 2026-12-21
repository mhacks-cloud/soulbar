# SOULBAR — Documento de Design (v0.0.2)

## Visão

Um RPG idle que mora na área de trabalho: uma faixa de pixel art de cerca de 15 cm × 5 cm sobre a barra de tarefas. É bonito de olhar e não atrapalha o uso do computador. O jogador monta a build, define prioridades e deixa o personagem caçar; abre os menus quando quer decidir algo.

**Identidade visual**: preto, carmesim, branco, prata e cinzas. Fantasia sombria no Mundo do Caos e serenidade japonesa na Área de Descanso. Pixel art nítida, sem desfoque.

## Áreas

- **Área de Descanso**: santuário japonês com duas cerejeiras, torii, lanternas de pedra, fonte termal, flores e pétalas ao vento. Outros aventureiros (NPCs das demais classes) andam e descansam ali. No futuro será o ponto social do multiplayer.
- **Mundo do Caos (1.0–1.9)**: dez estágios encadeados. Cada um tem ondas, uma meta de abates e um chefe. O **1.0 — Entrada do Caos** é a etapa jogável da v0.0.2, com carniçais, lobos corrompidos, espectros, variantes de elite e o Cavaleiro Profano.
- **Mundo 2 (2.0)**: aparece bloqueado; nova direção artística na Fase 4+.

**Avanço automático**: ao derrotar o chefe, o personagem segue para o próximo estágio *disponível*. Se não houver, passa a coletar no atual. Nunca fica preso repetindo. Depois de 3 mortes seguidas, recua um estágio em modo coleta.

## Classes (uma por personagem, permanente)

| Classe | Fileira | Papel | Habilidades na Fase 1 | Especializações (por investimento) |
|---|---|---|---|---|
| Guerreiro | frente | tanque e dano corpo a corpo | Talho Carmesim, Muralha de Prata, Grito da Alma, Investida | Cavaleiro, Berserker, Espadachim, Lanceiro, Colosso, Duelista |
| Mago | trás | dano em área e controle | Bola de Fogo, Nova Glacial, Dardo Arcano, Meteoro Carmesim | Piromante, Criomante, Geomante, Aeromante, Arcanista, Elementalista |
| Arqueiro | meio | dano à distância e mobilidade | Rajada Tripla, Flecha Perfurante, Salto Evasivo, Chuva de Flechas | Atirador, Caçador, Besteiro, Rastreador, Patrulheiro, Arqueiro Místico |
| Healer | trás | cura, proteção e dano sagrado em área | Luz Restauradora, Clarão Sagrado, Égide Divina, Julgamento | Sacerdote, Oráculo, Inquisidor, Guardião Divino, Druida, Exorcista |

- **Especialização não é escolha de menu**: ela surge do investimento em atributos, talentos, habilidades e armas. Híbridos são permitidos (por exemplo, um Guerreiro com INT investindo em talentos mágicos).
- **Healer solo**: Clarão Sagrado e Julgamento dão dano em área, com bônus contra mortos-vivos. Os testes confirmam que o Healer limpa o 1.0 sozinho.

## Progressões (independentes)

1. **Nível** (até 100): +3 pontos de atributo, +1 de talento (+1 extra a cada 10 níveis) e +2 de habilidade por nível. XP para o próximo nível = `40·L^1,6 + 20`.
2. **Atributos**: FOR, DES, INT, VIT e SAB, com escalonamento próprio de cada classe.
3. **Árvore de talentos geral** (compartilhada, v0.0.3): 240 talentos em 8 categorias — ofensiva física (30), ofensiva mágica (30), defesa (35), suporte e cura (25), experiência (30), economia (30), utilidade (30) e idle (30) — com 168 menores (3 níveis, custo 1), 48 intermediários (2 níveis, custo 2, exigem 3 pontos na categoria) e 24 principais (1 nível, custo 4, exigem 10 pontos). Tudo parte do núcleo e cada nó precisa estar ligado a outro investido. Alguns principais são exclusivos entre si. Lista: [docs/TALENTS.md](docs/TALENTS.md).
4. **Árvore de habilidades da classe**: seis ramificações por classe, uma por especialização, com cinco degraus (os três últimos exigem proficiência de classe 2, 4 e 7). Alguns nós só valem com a arma do estilo; o resto vale sempre, o que permite builds híbridas. Veja [docs/SPECIALIZATIONS.md](docs/SPECIALIZATIONS.md).
5. **Aprimoramentos por habilidade**: cada uma das 39 habilidades tem três caminhos de três degraus. Mudam números (dano, área, mana, recarga) ou o **comportamento** (queimadura, explosões, saltos, execução, roubo de vida, escudos, golpes extras). O ápice de um caminho bloqueia os ápices dos outros. Veja [docs/SKILL_UPGRADES.md](docs/SKILL_UPGRADES.md).
6. **Maestria de habilidade**, **maestria de arma** e **proficiência de classe** sobem com o uso válido e têm efeito: a de arma dá dano, precisão e marcos nos níveis 10, 25 e 50; a de habilidade reduz recarga e mana e aumenta a potência; a proficiência libera os degraus avançados da árvore da classe.
7. **Especializações** (6 por classe, 24 no total): não são escolhidas. O jogo reconhece a predominante pelo investimento (árvore, maestria das armas e das habilidades do estilo) e concede o selo dela. Duas ou mais fortes ao mesmo tempo formam uma build híbrida. A classe nunca muda.
8. **Núcleo de Alma** (*Soul Core*): progressão permanente por marcos únicos (primeiro chefe de cada estágio, regiões descobertas) e 39 conquistas. Os pontos evoluem cinco facetas (combate, sobrevivência, exploração, maestria e eficiência), com selos nos níveis 5 e 10. Não existe renascimento nem recompensa duplicada. Veja [docs/MASTERY_AND_SOUL.md](docs/MASTERY_AND_SOUL.md).

**Redistribuição**: investir pode ser feito em qualquer lugar; devolver pontos (de talentos, árvore ou aprimoramentos) só na Área de Descanso, pagando `ceil(pontos × (5 + 1,5 × nível))` de ouro, com confirmação. O custo é baixo o bastante para experimentar e nunca apaga progresso.

## Combate

- Lateral, em tempo real, automático. Heróis à esquerda, inimigos à direita.
- **Fileiras**: frente, meio e trás, sem sobreposição; quem ataca à distância mantém distância. A formação reserva vagas por fileira para até 4 jogadores reais (sem companheiros controlados por IA).
- **Jornada**: entre as ondas o grupo caminha e o cenário rola em parallax; os inimigos entram pela borda direita, fora da tela, e o grupo para ao avistá-los. Cada estágio define suas ondas (composição, intervalo de entrada, elite, variante resistente e crescimento por dificuldade). O chefe é anunciado antes de surgir.
- **Ritmo de cada ataque**: preparação (animação), execução, dano e recuperação, respeitando velocidade de ataque, recarga, mana, alcance e efeitos. A simulação roda em passo fixo e não depende da taxa de quadros.
- **Prioridades configuráveis**: lista ordenada de regras do tipo "use *habilidade* quando *condição*" (sempre, vida própria abaixo de X, aliado abaixo de X, pelo menos N inimigos, alvo é chefe, chefe preparando golpe, alvo abaixo de X). Cada classe tem um padrão sensato.
- **Builds salvas** (presets): combinam equipamento, prioridades, habilidades ativas, configurações de combate, modo de caçada, talentos, árvore da classe, aprimoramentos e especialização, com finalidade (solo, coleta, ouro, experiência, chefes, área, defesa, suporte). Na Área de Descanso a troca completa paga a redistribuição dos pontos removidos; durante a caçada só equipamento e prioridades mudam, sem troca completa em combate.
- **Status**: queimadura, sangramento, lentidão, atordoamento, escudo, guarda (com reflexo), esquiva, regeneração, aumento de ataque.

## Equipamentos (estrutura pronta, conteúdo mínimo)

- **11 slots**: arma principal, mão secundária, cabeça, peito, mãos, pernas, pés, colar, anel 1, anel 2, artefato.
- **7 raridades**: Comum, Incomum, Raro, Épico, Lendário, Profano, Ancestral.
- **Loot automático** (opcional): com a mochila cheia, vende as raridades escolhidas e pode substituir itens inferiores. Preserva os mais raros e nunca toca em itens equipados, protegidos ou de builds salvas.
- Drops raros: elites e chefes rolam com bônus de raridade. Materiais servem para o futuro crafting.

## Interface

- Faixa compacta com placa da área, nível/XP e 8 ícones: Personagem, Inventário, Talentos, Habilidades, Builds, Party, Mundos e Configurações.
- Os menus abrem **acima** da faixa e voltam ao modo compacto ao fechar.
- Toda a interface está em pt-BR, com a fonte pixel Pixelify Sans.

## Futuro (não implementado)

- **Multiplayer** (Fase 5): parties de até 4 jogadores com servidor autoritativo e progressão individual. O combate determinístico com seed é a base. O contrato está em `src/net/protocol.ts`.
- **Núcleo de Alma** com nós permanentes, **crafting**, **mais mundos**, **eventos sazonais** na Área de Descanso.
