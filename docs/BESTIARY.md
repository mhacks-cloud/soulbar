# Bestiário do Mundo do Caos

Gerado por `npm run bestiary` a partir de `monsters.json`, `stages.json` e `materials.json`. Não edite à mão.

- **40 espécies** (30 comuns e 10 chefes), 4 da v0.0.1 e 36 da Fase 4.
- **Sprites:** os da v0.0.1 ficam no atlas protegido (`atlas.png`); os 36 novos ficam em `public/assets/bestiary.png`, gerado por `tools/bestiary/`.
- **Elites:** toda espécie comum tem duas variantes de elite (uma por onda a cada quatro, ou quando a onda força), com mais vida, mais ataque, atributos próprios e, em geral, uma habilidade extra.
- **Resistentes:** as ondas também usam a variante resistente (mais vida e defesa, mais lenta).
- **Lacaios invocados** não dão XP, ouro, maestria nem loot, e cada invocador mantém no máximo três vivos.

Folha de conferência com todas as poses: [bestiary/galeria-bestiario.png](bestiary/galeria-bestiario.png).

## Estágios

| Estágio | Nível | Monstros | Chefe | Materiais |
|---|---|---|---|---|
| 1.0 Entrada do Caos | 1 | Carniçal Faminto, Lobo Corrompido, Espectro Carmesim | Cavaleiro Profano | Cinza Profana, Osso Rachado |
| 1.1 Floresta Corrompida | 4 | Lobo Corrompido, Rebento Espinhoso, Aranha Pútrida | Colosso de Raízes | Seiva Negra, Casca Retorcida |
| 1.2 Caminho dos Perdidos | 7 | Peregrino Perdido, Corvo Carniceiro, Salteador Desalmado, Carniçal Faminto | Guardião da Lanterna | Pano Fúnebre, Pena Agourenta |
| 1.3 Cemitério das Almas | 10 | Esqueleto Desenterrado, Arqueiro Ossudo, Carpideira, Espectro Carmesim | Necromante Sepulcral | Osso Rachado, Pó de Tumba |
| 1.4 Vilarejo Abandonado | 13 | Rato da Peste, Aldeão Pestilento, Espantalho Possuído, Lobo Corrompido | Açougueiro do Vilarejo | Trapo Pestilento, Palha Maldita |
| 1.5 Ruínas Carmesins | 16 | Golem Carmesim, Diabrete Sanguíneo, Morcego Sanguíneo, Lobo Corrompido, Espectro Carmesim | Rainha Escarlate | Cristal Carmesim, Sangue Coagulado |
| 1.6 Cripta dos Condenados | 19 | Condenado Enfaixado, Rastejante da Cripta, Gárgula da Cripta, Carniçal Faminto | Carcereiro dos Condenados | Cera Funerária, Elo Partido |
| 1.7 Fortaleza Profana | 22 | Soldado Profano, Besteiro Profano, Sacerdote do Culto, Cão Infernal | Senhor da Guerra Profano | Aço Profano, Insígnia Profana |
| 1.8 Portal do Abismo | 25 | Rastejador Abissal, Olho do Abismo, Espectro do Vazio, Lobo Corrompido, Espectro Carmesim | Guardião do Portal | Fragmento Abissal, Essência Vazia |
| 1.9 Trono do Caos | 28 | Demônio do Caos, Cria do Caos, Arauto do Caos, Soldado Profano, Cão Infernal, Olho do Abismo, Sacerdote do Culto | Soberano do Caos | Brasa do Trono, Estilhaço da Coroa |

## 1.0 Entrada do Caos

### Carniçal Faminto `ghoul` (v0.0.1)

- morto-vivo; ataque corpo a corpo, alcance 20
- Vida 60, ataque 9, defesa 4, resistência 2 (valores base, multiplicados pela dificuldade do estágio)
- Elite **Regenerador**
- Elite **Encouraçado**: **Carapaça** (11 s): Proteção temporária.

### Lobo Corrompido `wolf` (v0.0.1)

- fera; ataque corpo a corpo, alcance 22
- Vida 48, ataque 11, defesa 3, resistência 2 (valores base, multiplicados pela dificuldade do estágio)
- Elite **Veloz**
- Elite **Rasgador**: **Garras do Rasgador** (8 s): Aplica sangramento.

### Espectro Carmesim `wisp` (v0.0.1)

- morto-vivo, espírito, voa; ataque magia (arcane), alcance 90
- Vida 40, ataque 12, defesa 1, resistência 8 (valores base, multiplicados pela dificuldade do estágio)
- Elite **Ígneo**: **Labareda Espectral** (9 s): Projétil que queima.
- Elite **Velado**: **Véu Espectral** (11 s): Absorve dano por alguns segundos.

### Chefe: Cavaleiro Profano `knight` (v0.0.1)

- morto-vivo; ataque corpo a corpo, alcance 34
- Vida 380, ataque 14, defesa 8, resistência 6 (valores base, multiplicados pela dificuldade do estágio)
- **Talho Profano** (9 s): Prepara um golpe pesado em área que reduz a velocidade.
- **Selo Profano** (18 s): Invoca proteção temporária quando ferido.

## 1.1 Floresta Corrompida

- **Lobo Corrompido** (`wolf`): reaparece de 1.0 Entrada do Caos.
### Rebento Espinhoso `thornling`

_Broto de raiz negra que arranca as próprias farpas para lançá-las._

- planta; ataque corpo a corpo, alcance 20
- Vida 54, ataque 10, defesa 5, resistência 3 (valores base, multiplicados pela dificuldade do estágio)
- **Chuva de Espinhos** (9 s): Farpas em leque que causam sangramento.
- Elite **Florido**
- Elite **Lenhoso**: **Casca Grossa** (12 s): Proteção temporária quando ferido.

### Aranha Pútrida `blight_spider`

_Tece teias com a seiva podre das árvores e prende quem passa._

- fera; ataque corpo a corpo, alcance 22
- Vida 42, ataque 11, defesa 3, resistência 3 (valores base, multiplicados pela dificuldade do estágio)
- **Teia Pegajosa** (8 s): Projétil de teia que deixa o alvo lento.
- Elite **Venenosa**: **Picada Pútrida** (8 s): Aplica sangramento forte.
- Elite **Saltadora**

### Chefe: Colosso de Raízes `rotwood`

_O carvalho mais velho da floresta, apodrecido por dentro e acordado pelo Caos._

- planta; ataque corpo a corpo, alcance 34
- Vida 440, ataque 13, defesa 10, resistência 5 (valores base, multiplicados pela dificuldade do estágio)
- **Raízes Esmagadoras** (10 s): Raízes rompem o chão em área e deixam os heróis lentos.
- **Seiva Regeneradora** (16 s): Regenera vida quando ferido.

## 1.2 Caminho dos Perdidos

### Peregrino Perdido `lost_pilgrim`

_Viajante que nunca chegou ao destino; o lamento dele pesa nos passos de quem ouve._

- morto-vivo; ataque corpo a corpo, alcance 22
- Vida 64, ataque 9, defesa 4, resistência 4 (valores base, multiplicados pela dificuldade do estágio)
- **Lamento do Peregrino** (11 s): Lamento em área que deixa os heróis lentos.
- Elite **Lanterneiro**: **Lanterna Votiva** (9 s): Chama que queima.
- Elite **Penitente**

### Corvo Carniceiro `carrion_crow`

_Segue os perdidos pela estrada esperando que caiam._

- fera, voa; ataque corpo a corpo, alcance 20
- Vida 30, ataque 10, defesa 1, resistência 2 (valores base, multiplicados pela dificuldade do estágio)
- **Bicada Rasgante** (7 s): Bicada que causa sangramento.
- Elite **Agourento**: **Olho Agourento** (10 s): Marca o alvo: ele recebe mais dano.
- Elite **Voraz**

### Salteador Desalmado `road_bandit`

_Rouba quem se perde na estrada; já não lembra por que precisa de ouro._

- humanoid; ataque corpo a corpo, alcance 18
- Vida 44, ataque 10, defesa 3, resistência 2 (valores base, multiplicados pela dificuldade do estágio)
- **Corte Traiçoeiro** (8 s): Corte curvo que causa sangramento.
- Elite **Chefe de Bando**
- Elite **Ágil**

- **Carniçal Faminto** (`ghoul`): reaparece de 1.0 Entrada do Caos.
### Chefe: Guardião da Lanterna `lantern_warden`

_Guia os perdidos para longe da estrada com a luz de uma lanterna que nunca apaga._

- morto-vivo; ataque magia (fire), alcance 72
- Vida 400, ataque 14, defesa 7, resistência 9 (valores base, multiplicados pela dificuldade do estágio)
- **Chama Errante** (9 s): Bola de fogo pesada que explode em área e queima.
- **Chamado dos Perdidos** (20 s): Chama dois peregrinos perdidos para a luta.

## 1.3 Cemitério das Almas

### Esqueleto Desenterrado `skeleton`

_Ossos que se juntam de novo enquanto houver ódio para sustentá-los._

- morto-vivo; ataque corpo a corpo, alcance 22
- Vida 50, ataque 11, defesa 6, resistência 1 (valores base, multiplicados pela dificuldade do estágio)
- **Remontar** (15 s): Recolhe os ossos e regenera quando ferido.
- Elite **Armadurado**
- Elite **Profanado**: **Lâmina Profana** (8 s): Golpe arcano que marca o alvo.

### Arqueiro Ossudo `bone_archer`

_Ainda mira com o arco do túmulo; as flechas abrem feridas que não fecham._

- morto-vivo; ataque projétil, alcance 112
- Vida 38, ataque 11, defesa 3, resistência 1 (valores base, multiplicados pela dificuldade do estágio)
- **Flecha Perfurante** (10 s): Flecha que marca o alvo.
- Elite **Atirador**
- Elite **Gélido**: **Flecha Gélida** (9 s): Deixa o alvo lento.

### Carpideira `mourner`

_Chora por todos os enterrados; quem a escuta fica vulnerável._

- morto-vivo, espírito, voa; ataque magia (arcane), alcance 82
- Vida 44, ataque 10, defesa 1, resistência 9 (valores base, multiplicados pela dificuldade do estágio)
- **Lamento Fúnebre** (12 s): Marca os heróis próximos: eles recebem mais dano.
- Elite **Velada**: **Véu de Luto** (14 s): Escudo que absorve dano por alguns segundos.
- Elite **Uivante**

- **Espectro Carmesim** (`wisp`): reaparece de 1.0 Entrada do Caos.
### Chefe: Necromante Sepulcral `necromancer`

_Senhor do cemitério; cada túmulo aberto é mais um soldado._

- morto-vivo; ataque magia (arcane), alcance 90
- Vida 380, ataque 15, defesa 5, resistência 10 (valores base, multiplicados pela dificuldade do estágio)
- **Erguer os Mortos** (18 s): Ergue dois esqueletos da terra.
- **Dreno de Alma** (10 s): Raio sombrio em área que marca os heróis.
- **Barreira de Ossos** (20 s): Escudo que absorve dano por alguns segundos.

## 1.4 Vilarejo Abandonado

### Rato da Peste `plague_rat`

_Roedor do tamanho de um cão, nascido nos porões do vilarejo._

- fera; ataque corpo a corpo, alcance 16
- Vida 26, ataque 8, defesa 1, resistência 1 (valores base, multiplicados pela dificuldade do estágio)
- **Mordida Infecta** (6 s): Mordida que causa sangramento.
- Elite **Gigante**
- Elite **Raivoso**

### Aldeão Pestilento `plague_villager`

_Morador que a peste não deixou descansar; ainda carrega o forcado da colheita._

- morto-vivo; ataque corpo a corpo, alcance 26
- Vida 58, ataque 10, defesa 4, resistência 3 (valores base, multiplicados pela dificuldade do estágio)
- **Tosse da Peste** (10 s): Nuvem de peste que causa sangramento em área.
- Elite **Inchado**
- Elite **Furioso**

### Espantalho Possuído `scarecrow`

_Palha, trapos e uma foice: o campo inteiro ganhou vontade própria._

- constructo; ataque corpo a corpo, alcance 30
- Vida 70, ataque 11, defesa 5, resistência 4 (valores base, multiplicados pela dificuldade do estágio)
- **Ceifa** (9 s): Giro da foice que acerta vários heróis.
- Elite **Em Brasa**: **Palha em Brasa** (10 s): Chamas que queimam.
- Elite **Recheado**

- **Lobo Corrompido** (`wolf`): reaparece de 1.0 Entrada do Caos.
### Chefe: Açougueiro do Vilarejo `butcher`

_Antes cortava carne para o vilarejo; agora corta o vilarejo._

- morto-vivo; ataque corpo a corpo, alcance 32
- Vida 460, ataque 16, defesa 8, resistência 4 (valores base, multiplicados pela dificuldade do estágio)
- **Gancho de Carne** (8 s): Arremessa o gancho: deixa o alvo lento e sangrando.
- **Cutelada** (11 s): Golpe pesado em área que causa sangramento.
- **Frenesi** (18 s): Aumenta o próprio ataque.

## 1.5 Ruínas Carmesins

### Golem Carmesim `crimson_golem`

_Pedra das ruínas atravessada por veios de cristal vermelho._

- constructo; ataque corpo a corpo, alcance 22
- Vida 92, ataque 9, defesa 10, resistência 4 (valores base, multiplicados pela dificuldade do estágio)
- **Pele Cristalina** (12 s): Endurece e devolve parte do dano.
- Elite **Pulsante**: **Estilhaços** (10 s): Explosão de cristais.
- Elite **Maciço**

### Diabrete Sanguíneo `blood_imp`

_Diabrete que ferve o próprio sangue e o cospe nos invasores._

- demônio, voa; ataque magia (fire), alcance 86
- Vida 36, ataque 10, defesa 1, resistência 5 (valores base, multiplicados pela dificuldade do estágio)
- **Sangue Fervente** (8 s): Projétil que queima.
- Elite **Ígneo**
- Elite **Ladino**: **Piscar** (12 s): Esquiva por alguns segundos.

### Morcego Sanguíneo `blood_bat`

_Nasce nos cristais carmesins e voa em bandos atrás de sangue quente._

- fera, voa; ataque corpo a corpo, alcance 18
- Vida 34, ataque 10, defesa 1, resistência 4 (valores base, multiplicados pela dificuldade do estágio)
- **Mordida Vampírica** (8 s): Mordida que abre uma ferida sangrenta.
- Elite **Ancião**
- Elite **Sedento**

- **Lobo Corrompido** (`wolf`): reaparece de 1.0 Entrada do Caos.
- **Espectro Carmesim** (`wisp`): reaparece de 1.0 Entrada do Caos.
### Chefe: Rainha Escarlate `blood_queen`

_Senhora das ruínas carmesins; bebe da cor que dá nome ao lugar._

- morto-vivo; ataque corpo a corpo, alcance 30
- Vida 400, ataque 15, defesa 6, resistência 9 (valores base, multiplicados pela dificuldade do estágio)
- **Sangria** (10 s): Onda de sangue em área que causa sangramento.
- **Névoa Carmesim** (16 s): Vira névoa e se esquiva por alguns segundos.
- **Corte Real** (7 s): Golpe rápido e forte.

## 1.6 Cripta dos Condenados

### Condenado Enfaixado `mummy`

_Enterrado vivo e enfaixado; as faixas apertam quem chega perto._

- morto-vivo; ataque corpo a corpo, alcance 22
- Vida 84, ataque 10, defesa 6, resistência 5 (valores base, multiplicados pela dificuldade do estágio)
- **Faixas Sufocantes** (10 s): Faixas que prendem e deixam o alvo lento.
- Elite **Embalsamado**
- Elite **Amaldiçoado**: **Maldição** (10 s): Marca o alvo.

### Rastejante da Cripta `crypt_crawler`

_Centopeia do tamanho de um homem que vive entre os ossos._

- fera; ataque corpo a corpo, alcance 22
- Vida 46, ataque 11, defesa 5, resistência 2 (valores base, multiplicados pela dificuldade do estágio)
- **Ferrão Necrótico** (7 s): Ferroada que causa sangramento.
- Elite **Couraçado**
- Elite **Veloz**

### Gárgula da Cripta `gargoyle`

_Estátua de vigia que desce do teto da cripta num mergulho de pedra._

- constructo, voa; ataque corpo a corpo, alcance 22
- Vida 60, ataque 12, defesa 9, resistência 3 (valores base, multiplicados pela dificuldade do estágio)
- **Mergulho de Pedra** (9 s): Investe sobre o alvo e o atordoa por um instante.
- Elite **Granítica**
- Elite **Sombria**

- **Carniçal Faminto** (`ghoul`): reaparece de 1.0 Entrada do Caos.
### Chefe: Carcereiro dos Condenados `jailer`

_Guarda as celas da cripta com correntes que nunca enferrujam._

- morto-vivo; ataque corpo a corpo, alcance 36
- Vida 470, ataque 15, defesa 11, resistência 5 (valores base, multiplicados pela dificuldade do estágio)
- **Correntes** (12 s): Varre a área com correntes e atordoa.
- **Grilhões** (8 s): Prende o alvo: lentidão forte.

## 1.7 Fortaleza Profana

### Soldado Profano `profane_soldier`

_Guarnição eterna da fortaleza; lança, escudo e nenhuma lembrança de quem foi._

- morto-vivo; ataque corpo a corpo, alcance 30
- Vida 70, ataque 11, defesa 9, resistência 4 (valores base, multiplicados pela dificuldade do estágio)
- **Muralha de Escudos** (11 s): Ergue o escudo quando ferido.
- Elite **Veterano**
- Elite **Porta-Estandarte**: **Estandarte Profano** (16 s): Aumenta o ataque dos aliados próximos.

### Besteiro Profano `profane_crossbowman`

_Guarda as muralhas da fortaleza; os virotes são forjados com aço profano._

- humanoid; ataque projétil, alcance 115
- Vida 48, ataque 11, defesa 6, resistência 4 (valores base, multiplicados pela dificuldade do estágio)
- **Virote Pesado** (10 s): Virote que deixa o alvo lento.
- Elite **Atirador**
- Elite **Blindado**

### Sacerdote do Culto `cultist`

_Reza ao Trono do Caos e fecha as feridas dos defensores da fortaleza._

- humano; ataque magia (arcane), alcance 92
- Vida 46, ataque 9, defesa 2, resistência 10 (valores base, multiplicados pela dificuldade do estágio)
- **Bênção Profana** (9 s): Cura o aliado mais ferido.
- Elite **Fanático**
- Elite **Sumo Sacerdote**: **Égide Sombria** (18 s): Escudo nos aliados próximos.

### Cão Infernal `hellhound`

_Criado nos canis da fortaleza com brasas no lugar dos olhos._

- demônio, fera; ataque corpo a corpo (fire), alcance 22
- Vida 52, ataque 12, defesa 4, resistência 6 (valores base, multiplicados pela dificuldade do estágio)
- **Sopro Ígneo** (9 s): Labareda em cone que queima.
- Elite **Brasa Viva**
- Elite **Alfa**

### Chefe: Senhor da Guerra Profano `warlord`

_Comandante da Fortaleza Profana; o grito dele ainda dá ordens aos mortos._

- morto-vivo; ataque corpo a corpo, alcance 36
- Vida 480, ataque 16, defesa 12, resistência 6 (valores base, multiplicados pela dificuldade do estágio)
- **Grito de Guerra** (16 s): Aumenta o ataque dele e dos aliados.
- **Execução** (11 s): Golpe de machado devastador em área.
- **Investida Profana** (9 s): Avança até o alvo e o atordoa por um instante.

## 1.8 Portal do Abismo

### Rastejador Abissal `abyss_crawler`

_Massa de tentáculos que atravessa a fenda e arrasta tudo para baixo._

- aberração; ataque corpo a corpo, alcance 24
- Vida 56, ataque 11, defesa 5, resistência 6 (valores base, multiplicados pela dificuldade do estágio)
- **Tentáculos** (9 s): Agarra os heróis próximos e os deixa lentos.
- Elite **Faminto**
- Elite **Blindado**

### Olho do Abismo `abyss_eye`

_Um olho sem dono que flutua perto do portal e nunca pisca._

- aberração, voa; ataque magia (arcane), alcance 100
- Vida 40, ataque 11, defesa 2, resistência 8 (valores base, multiplicados pela dificuldade do estágio)
- **Olhar Fixo** (9 s): Raio do vazio que marca o alvo.
- Elite **Injetado**
- Elite **Vítreo**: **Lente do Vazio** (14 s): Escudo que absorve dano por alguns segundos.

### Espectro do Vazio `void_wraith`

_O que sobra de quem atravessou o portal sem voltar._

- morto-vivo, voa; ataque corpo a corpo (arcane), alcance 22
- Vida 44, ataque 11, defesa 2, resistência 9 (valores base, multiplicados pela dificuldade do estágio)
- **Toque do Vazio** (9 s): Garras que gelam a alma e deixam o alvo lento.
- Elite **Faminto**
- Elite **Etéreo**

- **Lobo Corrompido** (`wolf`): reaparece de 1.0 Entrada do Caos.
- **Espectro Carmesim** (`wisp`): reaparece de 1.0 Entrada do Caos.
### Chefe: Guardião do Portal `gatekeeper`

_Aquilo que mantém o Portal do Abismo aberto. Ou fechado, dependendo de quem pergunta._

- aberração; ataque magia (arcane), alcance 90
- Vida 460, ataque 16, defesa 8, resistência 12 (valores base, multiplicados pela dificuldade do estágio)
- **Fenda Abissal** (11 s): Abre uma fenda em área que deixa os heróis lentos.
- **Crias do Vazio** (20 s): Traz dois rastejadores abissais pela fenda.
- **Véu do Vazio** (20 s): Escudo que absorve dano por alguns segundos.

## 1.9 Trono do Caos

### Demônio do Caos `chaos_demon`

_Guarda pessoal do Soberano, com chifres de obsidiana e punhos em brasa._

- demônio; ataque corpo a corpo, alcance 26
- Vida 86, ataque 13, defesa 8, resistência 6 (valores base, multiplicados pela dificuldade do estágio)
- **Golpe Devastador** (10 s): Golpe em área que atordoa por um instante.
- Elite **Obsidiano**
- Elite **Enfurecido**

### Cria do Caos `chaos_spawn`

_Pedaço instável do Caos que se divide e cresce sozinho._

- aberração; ataque corpo a corpo, alcance 18
- Vida 34, ataque 10, defesa 3, resistência 3 (valores base, multiplicados pela dificuldade do estágio)
- **Pulso Instável** (11 s): Pulso em área ao redor.
- Elite **Inchada**
- Elite **Voraz**

### Arauto do Caos `herald`

_Anuncia a chegada do Soberano; o hino dele inflama os demônios._

- demônio, voa; ataque magia (arcane), alcance 96
- Vida 50, ataque 12, defesa 2, resistência 10 (valores base, multiplicados pela dificuldade do estágio)
- **Hino do Caos** (14 s): Aumenta o ataque dos aliados próximos.
- Elite **Coroado**: **Asas Sombrias** (14 s): Escudo que absorve dano por alguns segundos.
- Elite **Estridente**

- **Soldado Profano** (`profane_soldier`): reaparece de 1.7 Fortaleza Profana.
- **Cão Infernal** (`hellhound`): reaparece de 1.7 Fortaleza Profana.
- **Olho do Abismo** (`abyss_eye`): reaparece de 1.8 Portal do Abismo.
- **Sacerdote do Culto** (`cultist`): reaparece de 1.7 Fortaleza Profana.
### Chefe: Soberano do Caos `chaos_lord`

_Senta-se no Trono do Caos desde antes de o mundo ter nome._

- demônio; ataque corpo a corpo, alcance 38
- Vida 520, ataque 17, defesa 12, resistência 12 (valores base, multiplicados pela dificuldade do estágio)
- **Ruína do Trono** (11 s): Golpe do Caos em grande área que deixa os heróis lentos.
- **Coroa Sombria** (20 s): Escudo que absorve dano por alguns segundos.
- **Legião do Caos** (22 s): Divide o Caos em três crias.
