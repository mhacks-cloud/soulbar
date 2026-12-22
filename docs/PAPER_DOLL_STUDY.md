# Estudo: equipamentos visíveis nos personagens (paper doll)

> Estudo de viabilidade, **sem implementação**. Nada nos sprites dos personagens foi alterado. A atualização da biblioteca de itens não mudou nenhum hash protegido. O passo 4 precisa de aprovação do dono do projeto.

## 1. Como os heróis são desenhados hoje

Os quatro heróis saem de `tools/sprites/characters.ts`: um esqueleto procedural com poses, rasterizado num quadro de 64×64 px e recortado no atlas protegido `public/assets/atlas.png`.

- **Quadros:** 43 por classe, 172 no total. São 4 de parado, 6 de caminhada, 6 de corrida, 6 de ataque, 6 de magia, 3 de defesa, 2 de dano, 6 de morte e 4 de descanso.
- **Recorte e âncora:** cada quadro é recortado no atlas e traz a âncora dos pés (`ax`, `ay`). Por exemplo, `hero_warrior_idle_0` tem 30×51 px com âncora (13, 49).
- **Direção:** o herói olha para a direita. Para virar, a renderização espelha o sprite (`scale.x = -1`, em `src/render/actor.ts`). Uma camada filha do mesmo contêiner espelharia junto.

**A arma não é um sprite à parte no jogo, mas é uma camada à parte no gerador.** Cada pose informa a posição da mão (o braço é calculado por cinemática inversa), o ângulo da arma (`pose.weapon`, em graus), a tensão do arco (`bowDraw`) e se o escudo está erguido (`shieldUp`). O gerador desenha as camadas nesta ordem:

| Ordem | Camada | Classes |
|---|---|---|
| 1 | Capa, cabelo de trás e aljava nas costas | todas (aljava: Arqueiro) |
| 2 | Perna de trás | todas |
| 3 | Braço de trás | todas menos o Arqueiro |
| 4 | Perna da frente e tronco | todas |
| 5 | Cabeça | todas |
| 6 | Escudo-pipa (preso à mão de trás) | Guerreiro |
| 7 | **Arma principal** (espada, cajado ou arco) | todas |
| 8 | Braço da frente, por cima da arma | todas (no Arqueiro, também o braço de trás, que puxa a corda) |
| 9 | Efeitos no quadro (círculo rúnico, faíscas) | Mago e Curandeiro |
| 10 | Rotação do quadro inteiro (−45° a −90°) | só os quadros de morte |

Depois disso, tudo é **achatado num único quadro**. A arma faz parte do pixel art aprovado e protegido por hash.

## 2. O que isso significa para as armas e escudos

| Ponto | Situação | Consequência |
|---|---|---|
| Âncora da arma | Existe no gerador (mão da frente mais o ângulo, por quadro) | Dá para exportar uma tabela por quadro sem mudar nenhum pixel |
| Sincronia com a animação | O ângulo e a mão já variam quadro a quadro (o ataque do Guerreiro vai de 330° a 100°) | A camada da arma precisa ser **pré-desenhada por quadro**, não girada em tempo real (girar pixel art em ângulo livre borra e serrilha) |
| Direção | Espelhamento do contêiner | Funciona sem trabalho extra se a arma for filha do mesmo contêiner |
| Ordem das camadas | A arma fica **entre** o corpo e o braço da frente | Um quadro só não basta: são necessárias pelo menos três camadas por quadro (corpo sem o braço da frente, arma, braço da frente) |
| Escala | A espada do herói tem 17 px; o escudo, 10×12 px | Os ícones de 16×16 não servem direto (perspectiva e ângulo diferentes), mas a linguagem dos estágios (cores, guarda, runas, cristais) pode ser repetida nas armas na mão |
| Morte | O quadro inteiro gira | A arma tem de girar junto, então é pré-desenhada nesses 6 quadros |
| Classes | Guerreiro: espada fixa, mesmo com a lança ou o martelo equipados. Mago e Curandeiro: cajado. Arqueiro: arco e aljava nas costas | Faltam desenhos na mão para a lança, o martelo, a vara arcana, o arco longo e o grimório (hoje nenhum aparece) |

## 3. Proposta técnica (para aprovação)

**Não apagar nem redesenhar os sprites aprovados.** O atlas protegido continua igual e é a aparência padrão.

1. **Tabela de âncoras (sem mudança visual).** Um gerador novo, separado, roda as mesmas poses e grava `hero-anchors.json`. Para cada quadro: mão da frente, mão de trás, ângulo da arma, tensão do arco, escudo erguido, rotação e o deslocamento do recorte do atlas. O teste confere que os 49 hashes continuam iguais.
2. **Camadas separadas num atlas novo** (`hero-layers.png`). Para cada quadro: o corpo sem a arma e sem o braço da frente, e o braço da frente sozinho. Ele é gerado pelas mesmas funções, com um parâmetro opcional que, desligado, reproduz o atlas atual pixel a pixel (o teste de hash garante isso).
3. **Armas na mão por estágio** (`hero-weapons.png`). As armas existentes (8 principais e 3 secundárias) recebem um desenho na mão para cada estágio (inicial, intermediário, avançado e lendário), rasterizado em cada quadro com a âncora do passo 1. A estimativa é de cerca de 1.400 quadros pequenos num atlas de 1024 px.
4. **Renderização.** O `Actor` passa de um sprite para três (corpo, arma e braço) só quando a opção estiver ligada. A troca usa `setTex`, a simulação não muda, e o custo extra é de dois sprites por herói.

**Ordem sugerida:** começar pelo Guerreiro (espada, lança, martelo e escudo) nas animações de parado, caminhada, corrida e ataque. Mostrar uma captura comparando antes e depois e, com aprovação, estender às outras classes e animações.

## 4. Proposta visual

Antes de qualquer camada nova entrar no jogo, o passo 2 vai produzir uma folha de comparação: o quadro original e o quadro recomposto com a arma padrão. Os dois precisam ser **idênticos**, e a folha também mostra as variações por estágio. Essa folha e esta proposta precisam da aprovação do dono do projeto antes da implementação.

## 5. Riscos

- **Hashes:** qualquer mudança no gerador de personagens tem de manter o atlas atual idêntico. O teste dos 49 hashes bloqueia regressões.
- **Volume de arte:** são cerca de 11 armas × 4 estágios × 43 quadros × 4 classes compatíveis. A geração é procedural, mas cada arma precisa de uma função de desenho na mão.
- **Legibilidade:** com 17 px na mão, a diferença entre os estágios precisa vir da silhueta (guarda, tamanho e brilho), não só da cor.
