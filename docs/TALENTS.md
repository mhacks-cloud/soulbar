<!-- Gerado por tools/content/build-docs.ts (npm run talents). Não edite à mão. -->

# Os 240 talentos gerais

A árvore geral é compartilhada por todas as classes. 240 talentos em 8 categorias, ligados ao núcleo **Despertar da Alma** (custo 0, já investido).

| Tamanho | Quantidade | Níveis | Custo por nível | Requisito |
|---|---:|---:|---:|---|
| Menor | 168 | 3 | 1 | ligação com um nó investido |
| Intermediário | 48 | 2 | 2 | ligação + 3 pontos na categoria |
| Principal | 24 | 1 | 4 | ligação + 10 pontos na categoria |

Regras: só se investe num talento ligado a outro já investido; não se remove um talento que sustenta outro (nem um que deixaria a categoria abaixo do requisito de um nó investido); pares exclusivos não combinam; a redistribuição completa ou parcial só acontece na Área de Descanso e custa `ceil(pontos × (5 + 1,5 × nível))` de ouro. Pontos: 1 por nível e 1 extra a cada 10 níveis.

## Ofensiva física (30)

| Id | Nome | Tamanho | Níveis × custo | Efeito | Vem de | Exclusivo com |
|---|---|---|---|---|---|---|
| `phy_e` | Golpe Firme | menor | 3 × 1 | Por nível: +3% ataque físico. | Despertar da Alma |  |
| `phy_0_0` | Punho de Ferro | menor | 3 × 1 | Por nível: +3% ataque físico. | Golpe Firme |  |
| `phy_0_1` | Fio Rubro | menor | 3 × 1 | Por nível: +0,8% chance de crítico. | Punho de Ferro |  |
| `phy_0_2` | Lâmina Atenta | menor | 3 × 1 | Por nível: +5% dano crítico. | Fio Rubro |  |
| `phy_0_3` | Lâmina Faminta | intermediário | 2 × 2 | Por nível: +4% ataque físico; +1,5% do dano causado volta como vida. | Lâmina Atenta |  |
| `phy_0_4` | Corte Preciso | menor | 3 × 1 | Por nível: +3% dano físico. | Lâmina Faminta |  |
| `phy_0_5` | Aço Temperado | menor | 3 × 1 | Por nível: +3% ataque físico. | Corte Preciso |  |
| `phy_0_6` | Precisão Carmesim | intermediário | 2 × 2 | Por nível: +2% chance de crítico; +10% dano crítico. | Aço Temperado |  |
| `phy_0_7` | Mão Certeira | menor | 3 × 1 | Por nível: +0,8% chance de crítico. | Precisão Carmesim, Pedra Viva |  |
| `phy_0_8` | Gume Profano | menor | 3 × 1 | Por nível: +5% dano crítico. | Mão Certeira |  |
| `phy_0_9` | Juramento de Aço | principal | 1 × 4 | A armadura vira arma: parte da defesa física soma ao ataque, ao custo de vida máxima. Ganha 25% da defesa física como ataque físico; −8% vida máxima. | Gume Profano |  |
| `phy_1_0` | Ímpeto | menor | 3 × 1 | Por nível: +2% velocidade de ataque. | Golpe Firme |  |
| `phy_1_1` | Braço Incansável | menor | 3 × 1 | Por nível: +4% dano do ataque básico. | Ímpeto |  |
| `phy_1_2` | Golpe Ligeiro | menor | 3 × 1 | Por nível: +2% ataque físico; +1% velocidade de ataque. | Braço Incansável |  |
| `phy_1_3` | Ritmo de Batalha | intermediário | 2 × 2 | Por nível: +4% velocidade de ataque; +6% dano do ataque básico. | Golpe Ligeiro |  |
| `phy_1_4` | Fúria Contida | menor | 3 × 1 | Por nível: +2% velocidade de ataque. | Corte Preciso, Ritmo de Batalha |  |
| `phy_1_5` | Sangue Quente | menor | 3 × 1 | Por nível: +4% dano do ataque básico. | Fúria Contida |  |
| `phy_1_6` | Sede de Combate | intermediário | 2 × 2 | Por nível: +3% ataque físico; +0,6% velocidade de ataque por golpe seguido no mesmo alvo (até 5). | Sangue Quente |  |
| `phy_1_7` | Passo de Guerra | menor | 3 × 1 | Por nível: +2% ataque físico; +1% velocidade de ataque. | Sede de Combate |  |
| `phy_1_8` | Investida Firme | menor | 3 × 1 | Por nível: +2% velocidade de ataque. | Passo de Guerra |  |
| `phy_1_9` | Frenesi Rubro | principal | 1 × 4 | Cada golpe seguido no mesmo alvo acelera o próximo. Não combina com Muralha Inabalável. +5% velocidade de ataque; −12% defesa física; +2% velocidade de ataque por golpe seguido no mesmo alvo (até 5). | Investida Firme | Muralha Inabalável |
| `phy_2_0` | Olho do Carrasco | menor | 3 × 1 | Por nível: +1,5% penetração de defesa. | Golpe Firme |  |
| `phy_2_1` | Ponta Afiada | menor | 3 × 1 | Por nível: +4% dano contra alvos abaixo de 35% de vida. | Olho do Carrasco |  |
| `phy_2_2` | Quebra-Armaduras | intermediário | 2 × 2 | Por nível: +4% penetração de defesa; +6% dano contra elites. | Ponta Afiada |  |
| `phy_2_3` | Golpe Perfurante | menor | 3 × 1 | Por nível: +4% dano contra elites. | Fúria Contida, Quebra-Armaduras |  |
| `phy_2_4` | Marca do Ferro | menor | 3 × 1 | Por nível: +3% dano contra chefes. | Golpe Perfurante |  |
| `phy_2_5` | Golpe de Misericórdia | intermediário | 2 × 2 | Por nível: +10% dano contra alvos abaixo de 35% de vida; +5% dano contra chefes. | Marca do Ferro |  |
| `phy_2_6` | Golpe Pesado | menor | 3 × 1 | Por nível: +1,5% penetração de defesa. | Golpe de Misericórdia |  |
| `phy_2_7` | Ira Silenciosa | menor | 3 × 1 | Por nível: +4% dano contra alvos abaixo de 35% de vida. | Golpe Pesado |  |
| `phy_2_8` | Carrasco do Caos | principal | 1 × 4 | Termina o que começou. Não combina com Tempestade Interior. +30% dano contra alvos abaixo de 35% de vida; +8% dano contra chefes; −10% dano em área. | Ira Silenciosa | Tempestade Interior |

## Ofensiva mágica (30)

| Id | Nome | Tamanho | Níveis × custo | Efeito | Vem de | Exclusivo com |
|---|---|---|---|---|---|---|
| `mag_e` | Faísca Interior | menor | 3 × 1 | Por nível: +3% ataque mágico. | Despertar da Alma |  |
| `mag_0_0` | Brasa Viva | menor | 3 × 1 | Por nível: +3% ataque mágico. | Faísca Interior |  |
| `mag_0_1` | Mente Ardente | menor | 3 × 1 | Por nível: +5% dano de queimadura e sangramento. | Brasa Viva |  |
| `mag_0_2` | Chama Paciente | menor | 3 × 1 | Por nível: +3% dano elemental. | Mente Ardente |  |
| `mag_0_3` | Pacto Ígneo | intermediário | 2 × 2 | Por nível: +15% dano de queimadura e sangramento; +5% dano elemental. | Chama Paciente |  |
| `mag_0_4` | Sopro Gélido | menor | 3 × 1 | Por nível: +3% ataque mágico. | Pacto Ígneo |  |
| `mag_0_5` | Pedra Rúnica | menor | 3 × 1 | Por nível: +5% dano de queimadura e sangramento. | Sopro Gélido |  |
| `mag_0_6` | Fúria Elemental | intermediário | 2 × 2 | Por nível: +1,5% chance de crítico; +8% dano elemental. | Pedra Rúnica |  |
| `mag_0_7` | Sussurro Elemental | menor | 3 × 1 | Por nível: +3% dano elemental. | Golpe Pesado, Fúria Elemental |  |
| `mag_0_8` | Runa Gravada | menor | 3 × 1 | Por nível: +3% ataque mágico. | Sussurro Elemental |  |
| `mag_0_9` | Coração de Mana | principal | 1 × 4 | A reserva de mana alimenta os feitiços: parte dela soma ao ataque mágico. Ganha 8% da mana máxima como ataque mágico; −10% vida máxima. | Runa Gravada |  |
| `mag_1_0` | Pulso Arcano | menor | 3 × 1 | Por nível: +4% mana máxima. | Faísca Interior |  |
| `mag_1_1` | Fluxo Rúnico | menor | 3 × 1 | Por nível: +5% regeneração de mana. | Pulso Arcano |  |
| `mag_1_2` | Canalização | menor | 3 × 1 | Por nível: +0,8% redução de recarga. | Fluxo Rúnico |  |
| `mag_1_3` | Biblioteca Interior | intermediário | 2 × 2 | Por nível: +10% mana máxima; +10% regeneração de mana. | Canalização |  |
| `mag_1_4` | Selo Menor | menor | 3 × 1 | Por nível: +2% de custo de mana a menos. | Sopro Gélido, Biblioteca Interior |  |
| `mag_1_5` | Conjuração Ágil | menor | 3 × 1 | Por nível: +4% mana máxima. | Selo Menor |  |
| `mag_1_6` | Conjuração Fluida | intermediário | 2 × 2 | Por nível: +3% redução de recarga; +5% de custo de mana a menos. | Conjuração Ágil |  |
| `mag_1_7` | Foco Sereno | menor | 3 × 1 | Por nível: +5% regeneração de mana. | Conjuração Fluida |  |
| `mag_1_8` | Tinta de Mana | menor | 3 × 1 | Por nível: +0,8% redução de recarga. | Foco Sereno |  |
| `mag_1_9` | Convergência Elemental | principal | 1 × 4 | Elementos diferentes no mesmo alvo reagem com mais força. +35% dano das reações elementais; +8% dano elemental. | Tinta de Mana |  |
| `mag_2_0` | Eco Arcano | menor | 3 × 1 | Por nível: +3% dano em área. | Faísca Interior |  |
| `mag_2_1` | Vento Cortante | menor | 3 × 1 | Por nível: +3% dano mágico. | Eco Arcano |  |
| `mag_2_2` | Olho da Tempestade | intermediário | 2 × 2 | Por nível: +8% dano em área; +6% raio das áreas. | Vento Cortante |  |
| `mag_2_3` | Trovão Distante | menor | 3 × 1 | Por nível: +2% raio das áreas. | Selo Menor, Olho da Tempestade |  |
| `mag_2_4` | Corrente Mística | menor | 3 × 1 | Por nível: +4% dano das reações elementais. | Trovão Distante |  |
| `mag_2_5` | Ressonância | intermediário | 2 × 2 | Por nível: +15% dano das reações elementais; +4% dano mágico. | Corrente Mística |  |
| `mag_2_6` | Véu Estelar | menor | 3 × 1 | Por nível: +3% dano em área. | Ressonância |  |
| `mag_2_7` | Gota de Éter | menor | 3 × 1 | Por nível: +3% dano mágico. | Véu Estelar |  |
| `mag_2_8` | Tempestade Interior | principal | 1 × 4 | Tudo explode, mas o foco se perde. Não combina com Carrasco do Caos. +32% dano em área; +15% raio das áreas; −15% dano em alvo único. | Gota de Éter | Carrasco do Caos |

## Defesa (35)

| Id | Nome | Tamanho | Níveis × custo | Efeito | Vem de | Exclusivo com |
|---|---|---|---|---|---|---|
| `def_e` | Pele de Ferro | menor | 3 × 1 | Por nível: +4% defesa física. | Despertar da Alma |  |
| `def_0_0` | Postura Firme | menor | 3 × 1 | Por nível: +4% defesa física. | Pele de Ferro |  |
| `def_0_1` | Escudo Erguido | menor | 3 × 1 | Por nível: +0,8% bloqueio. | Postura Firme |  |
| `def_0_2` | Couraça | menor | 3 × 1 | Por nível: +3% do dano corpo a corpo recebido é devolvido. | Escudo Erguido |  |
| `def_0_3` | Bastião | intermediário | 2 × 2 | Por nível: +3,5% bloqueio; +0,8% da vida máxima ao bloquear. | Couraça |  |
| `def_0_4` | Placas Seladas | menor | 3 × 1 | Por nível: +0,6% de redução do dano recebido. | Bastião |  |
| `def_0_5` | Guarda Alta | menor | 3 × 1 | Por nível: +4% defesa física. | Placas Seladas |  |
| `def_0_6` | Espinhos de Ferro | menor | 3 × 1 | Por nível: +0,8% bloqueio. | Guarda Alta |  |
| `def_0_7` | Contragolpe | intermediário | 2 × 2 | Por nível: +12% de chance de contra-atacar ao bloquear; +6% do dano corpo a corpo recebido é devolvido. | Espinhos de Ferro |  |
| `def_0_8` | Raízes Fundas | menor | 3 × 1 | Por nível: +3% do dano corpo a corpo recebido é devolvido. | Voto Sereno, Contragolpe |  |
| `def_0_9` | Muro Vivo | menor | 3 × 1 | Por nível: +0,6% de redução do dano recebido. | Raízes Fundas |  |
| `def_0_10` | Elmo Selado | menor | 3 × 1 | Por nível: +4% defesa física. | Muro Vivo |  |
| `def_0_11` | Égide de Mana | principal | 1 × 4 | A mana vira proteção: parte do dano recebido é paga com mana. +15% mana máxima; −10% regeneração de mana; +30% do dano recebido é pago com mana. | Elmo Selado |  |
| `def_1_0` | Vigor | menor | 3 × 1 | Por nível: +3% vida máxima. | Pele de Ferro |  |
| `def_1_1` | Sangue Firme | menor | 3 × 1 | Por nível: +0,6 regeneração de vida/s. | Vigor |  |
| `def_1_2` | Fôlego Longo | menor | 3 × 1 | Por nível: +3% de redução do dano abaixo de 30% de vida. | Sangue Firme |  |
| `def_1_3` | Coração Resistente | intermediário | 2 × 2 | Por nível: +7% vida máxima; +1,5 regeneração de vida/s. | Fôlego Longo |  |
| `def_1_4` | Corpo Curtido | menor | 3 × 1 | Por nível: +2% cura recebida. | Placas Seladas, Coração Resistente |  |
| `def_1_5` | Pulso Calmo | menor | 3 × 1 | Por nível: +3% vida máxima. | Corpo Curtido |  |
| `def_1_6` | Cicatrizes | menor | 3 × 1 | Por nível: +0,6 regeneração de vida/s. | Pulso Calmo |  |
| `def_1_7` | Instinto de Sobrevivência | intermediário | 2 × 2 | Por nível: +10% de redução do dano abaixo de 30% de vida; +6% cura recebida. | Cicatrizes |  |
| `def_1_8` | Sobrevivente | menor | 3 × 1 | Por nível: +3% de redução do dano abaixo de 30% de vida. | Instinto de Sobrevivência |  |
| `def_1_9` | Fé Inabalável | menor | 3 × 1 | Por nível: +2% cura recebida. | Sobrevivente |  |
| `def_1_10` | Muralha Inabalável | principal | 1 × 4 | Quase impossível de derrubar, mas lento. Não combina com Frenesi Rubro. +12% defesa física; −8% velocidade de ataque; −15% velocidade de movimento; +12% de redução do dano recebido. | Fé Inabalável | Frenesi Rubro |
| `def_2_0` | Reflexos | menor | 3 × 1 | Por nível: +4% defesa mágica. | Pele de Ferro |  |
| `def_2_1` | Passo Lateral | menor | 3 × 1 | Por nível: +0,6% esquiva. | Reflexos |  |
| `def_2_2` | Véu Protetor | menor | 3 × 1 | Por nível: +2% resistência a fogo; +2% resistência a gelo; +2% resistência sagrada. | Passo Lateral |  |
| `def_2_3` | Égide Elemental | intermediário | 2 × 2 | Por nível: +3,5% resistência a fogo; +3,5% resistência a gelo; +3,5% resistência a terra; +3,5% resistência a vento; +3,5% resistência a tempestade; +3,5% resistência arcana; +3,5% resistência sagrada. | Véu Protetor |  |
| `def_2_4` | Selo de Prata | menor | 3 × 1 | Por nível: +2% resistência a terra; +2% resistência a vento; +2% resistência a tempestade; +2% resistência arcana. | Corpo Curtido, Égide Elemental |  |
| `def_2_5` | Pele de Brasa | menor | 3 × 1 | Por nível: +2% de redução do dano recebido de chefes. | Selo de Prata |  |
| `def_2_6` | Manto de Neve | menor | 3 × 1 | Por nível: +4% defesa mágica. | Pele de Brasa |  |
| `def_2_7` | Proteção Rúnica | intermediário | 2 × 2 | Por nível: +8% defesa mágica; +1,5% de redução do dano recebido. | Manto de Neve |  |
| `def_2_8` | Pedra Viva | menor | 3 × 1 | Por nível: +0,6% esquiva. | Proteção Rúnica |  |
| `def_2_9` | Mente Blindada | menor | 3 × 1 | Por nível: +2% resistência a fogo; +2% resistência a gelo; +2% resistência sagrada. | Pedra Viva |  |
| `def_2_10` | Última Resistência | principal | 1 × 4 | Quanto mais perto da queda, mais difícil de abater. +32% de redução do dano abaixo de 30% de vida; +8% de redução do dano recebido de chefes. | Mente Blindada |  |

## Suporte e cura (25)

| Id | Nome | Tamanho | Níveis × custo | Efeito | Vem de | Exclusivo com |
|---|---|---|---|---|---|---|
| `sup_e` | Mãos Serenas | menor | 3 × 1 | Por nível: +4% cura realizada. | Despertar da Alma |  |
| `sup_0_0` | Toque Morno | menor | 3 × 1 | Por nível: +4% cura realizada. | Mãos Serenas |  |
| `sup_0_1` | Luz Gentil | menor | 3 × 1 | Por nível: +2% cura recebida. | Toque Morno |  |
| `sup_0_2` | Fonte de Vida | intermediário | 2 × 2 | Por nível: +12% cura realizada; +5% cura recebida. | Luz Gentil |  |
| `sup_0_3` | Prece Curta | menor | 3 × 1 | Por nível: +4% regeneração de vida. | Fonte de Vida |  |
| `sup_0_4` | Vigília | menor | 3 × 1 | Por nível: +4% cura realizada. | Prece Curta |  |
| `sup_0_5` | Graça Contínua | intermediário | 2 × 2 | Por nível: +6% cura realizada; +10% duração de bênçãos, guardas e escudos. | Vigília |  |
| `sup_0_6` | Lume Sagrado | menor | 3 × 1 | Por nível: +2% cura recebida. | Glória Menor, Graça Contínua |  |
| `sup_0_7` | Transbordar da Luz | principal | 1 × 4 | A cura além da vida máxima não se perde: vira escudo. +30% cura realizada; +20% da cura excedente vira escudo. | Lume Sagrado |  |
| `sup_1_0` | Escudo de Fé | menor | 3 × 1 | Por nível: +4% força dos escudos. | Mãos Serenas |  |
| `sup_1_1` | Véu Dourado | menor | 3 × 1 | Por nível: +0,8% da vida máxima como escudo no início de cada onda. | Escudo de Fé |  |
| `sup_1_2` | Escudo de Prata | intermediário | 2 × 2 | Por nível: +15% força dos escudos. | Véu Dourado |  |
| `sup_1_3` | Barreira Leve | menor | 3 × 1 | Por nível: +4% força dos escudos. | Prece Curta, Escudo de Prata |  |
| `sup_1_4` | Selo Protetor | menor | 3 × 1 | Por nível: +0,8% da vida máxima como escudo no início de cada onda. | Barreira Leve |  |
| `sup_1_5` | Muralha da Fé | intermediário | 2 × 2 | Por nível: +8% força dos escudos; +3% da vida máxima como escudo no início de cada onda. | Selo Protetor |  |
| `sup_1_6` | Incenso Puro | menor | 3 × 1 | Por nível: +4% força dos escudos. | Muralha da Fé |  |
| `sup_1_7` | Égide Radiante | principal | 1 × 4 | Escudos muito mais fortes e proteção a cada nova onda, com cura um pouco menor. +40% força dos escudos; +8% da vida máxima como escudo no início de cada onda; −10% cura realizada. | Incenso Puro |  |
| `sup_2_0` | Canto Breve | menor | 3 × 1 | Por nível: +4% duração de bênçãos, guardas e escudos. | Mãos Serenas |  |
| `sup_2_1` | Bênção Menor | menor | 3 × 1 | Por nível: +4% dano contra mortos-vivos. | Canto Breve |  |
| `sup_2_2` | Hino de Batalha | intermediário | 2 × 2 | Por nível: +3% ataque físico; +3% ataque mágico; +15% duração de bênçãos, guardas e escudos. | Bênção Menor |  |
| `sup_2_3` | Graça Duradoura | menor | 3 × 1 | Por nível: +2% ataque mágico. | Barreira Leve, Hino de Batalha |  |
| `sup_2_4` | Chama Votiva | menor | 3 × 1 | Por nível: +4% duração de bênçãos, guardas e escudos. | Graça Duradoura |  |
| `sup_2_5` | Juízo Sagrado | intermediário | 2 × 2 | Por nível: +12% dano contra mortos-vivos; +4% dano mágico. | Chama Votiva |  |
| `sup_2_6` | Voto Sereno | menor | 3 × 1 | Por nível: +4% dano contra mortos-vivos. | Juízo Sagrado |  |
| `sup_2_7` | Vínculo Sagrado | principal | 1 × 4 | Parte do dano causado cura o aliado mais ferido. Sozinho, cura o próprio personagem. +5% do dano causado cura o aliado mais ferido; +12% cura recebida; +15% duração de bênçãos, guardas e escudos. | Voto Sereno |  |

## Experiência (30)

| Id | Nome | Tamanho | Níveis × custo | Efeito | Vem de | Exclusivo com |
|---|---|---|---|---|---|---|
| `exp_e` | Aprendiz Atento | menor | 3 × 1 | Por nível: +2% XP. | Despertar da Alma |  |
| `exp_0_0` | Caderno de Campo | menor | 3 × 1 | Por nível: +2% XP. | Aprendiz Atento |  |
| `exp_0_1` | Memória Afiada | menor | 3 × 1 | Por nível: +2% XP. | Caderno de Campo |  |
| `exp_0_2` | Olhar Curioso | menor | 3 × 1 | Por nível: +2% XP. | Memória Afiada |  |
| `exp_0_3` | Mestre das Lições | intermediário | 2 × 2 | Por nível: +5% XP; +5% ganho de maestria. | Olhar Curioso |  |
| `exp_0_4` | Leitura Noturna | menor | 3 × 1 | Por nível: +2% XP. | Mestre das Lições |  |
| `exp_0_5` | Lição Aprendida | menor | 3 × 1 | Por nível: +2% XP. | Leitura Noturna |  |
| `exp_0_6` | Diário do Caçador | intermediário | 2 × 2 | Por nível: +8% XP. | Lição Aprendida |  |
| `exp_0_7` | Mente Aberta | menor | 3 × 1 | Por nível: +2% XP. | Lanterna de Busca, Diário do Caçador |  |
| `exp_0_8` | Relato Heroico | menor | 3 × 1 | Por nível: +2% XP. | Mente Aberta |  |
| `exp_0_9` | Erudito da Alma | principal | 1 × 4 | Aprende com cada luta, mas deixa ouro para trás. Não combina com Mão de Midas. +25% XP; −12% ouro. | Relato Heroico | Mão de Midas |
| `exp_1_0` | Prática Diária | menor | 3 × 1 | Por nível: +4% ganho de maestria. | Aprendiz Atento |  |
| `exp_1_1` | Repetição | menor | 3 × 1 | Por nível: +4% ganho de maestria. | Prática Diária |  |
| `exp_1_2` | Mão Treinada | menor | 3 × 1 | Por nível: +4% ganho de maestria. | Repetição |  |
| `exp_1_3` | Disciplina do Aço | intermediário | 2 × 2 | Por nível: +12% ganho de maestria. | Mão Treinada |  |
| `exp_1_4` | Foco do Mestre | menor | 3 × 1 | Por nível: +4% ganho de maestria. | Leitura Noturna, Disciplina do Aço |  |
| `exp_1_5` | Disciplina Férrea | menor | 3 × 1 | Por nível: +4% ganho de maestria. | Foco do Mestre |  |
| `exp_1_6` | Ensinamento Antigo | intermediário | 2 × 2 | Por nível: +6% ganho de maestria; +3% XP. | Disciplina Férrea |  |
| `exp_1_7` | Exercício Constante | menor | 3 × 1 | Por nível: +4% ganho de maestria. | Ensinamento Antigo |  |
| `exp_1_8` | Postura Correta | menor | 3 × 1 | Por nível: +4% ganho de maestria. | Exercício Constante |  |
| `exp_1_9` | Disciplina Perpétua | principal | 1 × 4 | Armas, habilidades e classe evoluem muito mais rápido. +40% ganho de maestria. | Postura Correta |  |
| `exp_2_0` | Desafio Aceito | menor | 3 × 1 | Por nível: +5% XP de elites e chefes. | Aprendiz Atento |  |
| `exp_2_1` | Troféu de Caça | menor | 3 × 1 | Por nível: +5% XP de elites e chefes. | Desafio Aceito |  |
| `exp_2_2` | Caçador de Elites | intermediário | 2 × 2 | Por nível: +15% XP de elites e chefes; +4% dano contra elites. | Troféu de Caça |  |
| `exp_2_3` | Coragem Testada | menor | 3 × 1 | Por nível: +5% XP de elites e chefes. | Foco do Mestre, Caçador de Elites |  |
| `exp_2_4` | Olho no Chefe | menor | 3 × 1 | Por nível: +5% XP de elites e chefes. | Coragem Testada |  |
| `exp_2_5` | Rival dos Chefes | intermediário | 2 × 2 | Por nível: +12% XP de elites e chefes; +4% dano contra chefes. | Olho no Chefe |  |
| `exp_2_6` | Glória Menor | menor | 3 × 1 | Por nível: +5% XP de elites e chefes. | Rival dos Chefes |  |
| `exp_2_7` | Cicatriz Instrutiva | menor | 3 × 1 | Por nível: +5% XP de elites e chefes. | Glória Menor |  |
| `exp_2_8` | Lições do Abismo | principal | 1 × 4 | Elites e chefes ensinam muito mais. +4% XP; +60% XP de elites e chefes. | Cicatriz Instrutiva |  |

## Economia (30)

| Id | Nome | Tamanho | Níveis × custo | Efeito | Vem de | Exclusivo com |
|---|---|---|---|---|---|---|
| `eco_e` | Bolsos Fundos | menor | 3 × 1 | Por nível: +2,5% ouro. | Despertar da Alma |  |
| `eco_0_0` | Moeda Achada | menor | 3 × 1 | Por nível: +2,5% ouro. | Bolsos Fundos |  |
| `eco_0_1` | Olho de Avaro | menor | 3 × 1 | Por nível: +2,5% ouro. | Moeda Achada |  |
| `eco_0_2` | Faro de Ouro | menor | 3 × 1 | Por nível: +2,5% ouro. | Olho de Avaro |  |
| `eco_0_3` | Cofre Carmesim | intermediário | 2 × 2 | Por nível: +8% ouro. | Faro de Ouro |  |
| `eco_0_4` | Bolsa Pesada | menor | 3 × 1 | Por nível: +2,5% ouro. | Cofre Carmesim |  |
| `eco_0_5` | Contagem Rápida | menor | 3 × 1 | Por nível: +2,5% ouro. | Bolsa Pesada |  |
| `eco_0_6` | Caçador de Recompensas | intermediário | 2 × 2 | Por nível: +15% ouro de elites e chefes. | Contagem Rápida |  |
| `eco_0_7` | Lucro Modesto | menor | 3 × 1 | Por nível: +2,5% ouro. | Constância, Caçador de Recompensas |  |
| `eco_0_8` | Sorte do Errante | menor | 3 × 1 | Por nível: +2,5% ouro. | Lucro Modesto |  |
| `eco_0_9` | Mão de Midas | principal | 1 × 4 | Ouro em tudo que toca, menos força em cada golpe. Não combina com Erudito da Alma. +30% ouro; −5% ataque físico; −5% ataque mágico. | Sorte do Errante | Erudito da Alma |
| `eco_1_0` | Balança Justa | menor | 3 × 1 | Por nível: +4% valor de venda. | Bolsos Fundos |  |
| `eco_1_1` | Pechincha | menor | 3 × 1 | Por nível: +4% valor de venda. | Balança Justa |  |
| `eco_1_2` | Rota Comercial | menor | 3 × 1 | Por nível: +4% valor de venda. | Pechincha |  |
| `eco_1_3` | Negociante Nato | intermediário | 2 × 2 | Por nível: +15% valor de venda. | Rota Comercial |  |
| `eco_1_4` | Selo de Guilda | menor | 3 × 1 | Por nível: +4% valor de venda. | Bolsa Pesada, Negociante Nato |  |
| `eco_1_5` | Preço Firme | menor | 3 × 1 | Por nível: +4% valor de venda. | Selo de Guilda |  |
| `eco_1_6` | Leilão Sombrio | intermediário | 2 × 2 | Por nível: +8% valor de venda; +4% ouro. | Preço Firme |  |
| `eco_1_7` | Negócio Fechado | menor | 3 × 1 | Por nível: +4% valor de venda. | Leilão Sombrio |  |
| `eco_1_8` | Mercador Astuto | menor | 3 × 1 | Por nível: +4% valor de venda. | Negócio Fechado |  |
| `eco_1_9` | Caçador de Tesouros | principal | 1 × 4 | Encontra itens mais raros e muito mais materiais. +20% chance de raridade maior nos drops; +40% chance de materiais. | Mercador Astuto |  |
| `eco_2_0` | Mapa Rasgado | menor | 3 × 1 | Por nível: +1,5% chance de raridade maior nos drops. | Bolsos Fundos |  |
| `eco_2_1` | Baú Escondido | menor | 3 × 1 | Por nível: +5% chance de materiais. | Mapa Rasgado |  |
| `eco_2_2` | Olho de Joalheiro | intermediário | 2 × 2 | Por nível: +6% chance de raridade maior nos drops. | Baú Escondido |  |
| `eco_2_3` | Pó de Relíquia | menor | 3 × 1 | Por nível: +1,5% chance de raridade maior nos drops. | Selo de Guilda, Olho de Joalheiro |  |
| `eco_2_4` | Garimpo | menor | 3 × 1 | Por nível: +5% chance de materiais. | Pó de Relíquia |  |
| `eco_2_5` | Pilhagem Fina | intermediário | 2 × 2 | Por nível: +15% chance de materiais; +3% chance de raridade maior nos drops. | Garimpo |  |
| `eco_2_6` | Lanterna de Busca | menor | 3 × 1 | Por nível: +1,5% chance de raridade maior nos drops. | Pilhagem Fina |  |
| `eco_2_7` | Relíquia Menor | menor | 3 × 1 | Por nível: +5% chance de materiais. | Lanterna de Busca |  |
| `eco_2_8` | Pilhagem de Chefe | principal | 1 × 4 | Elites e chefes pagam muito melhor. +80% ouro de elites e chefes; +5% dano contra chefes. | Relíquia Menor |  |

## Utilidade (30)

| Id | Nome | Tamanho | Níveis × custo | Efeito | Vem de | Exclusivo com |
|---|---|---|---|---|---|---|
| `uti_e` | Mente Clara | menor | 3 × 1 | Por nível: +5% regeneração de mana. | Despertar da Alma |  |
| `uti_0_0` | Respiração Lenta | menor | 3 × 1 | Por nível: +5% regeneração de mana. | Mente Clara |  |
| `uti_0_1` | Fonte Interior | menor | 3 × 1 | Por nível: +0,4% da mana máxima ao derrotar um inimigo. | Respiração Lenta |  |
| `uti_0_2` | Gota de Orvalho | menor | 3 × 1 | Por nível: +5% regeneração de mana. | Fonte Interior |  |
| `uti_0_3` | Fonte Eterna | intermediário | 2 × 2 | Por nível: +15% regeneração de mana; +0,8% da mana máxima ao derrotar um inimigo. | Gota de Orvalho |  |
| `uti_0_4` | Calma Profunda | menor | 3 × 1 | Por nível: +0,4% da mana máxima ao derrotar um inimigo. | Fonte Eterna |  |
| `uti_0_5` | Eco da Alma | menor | 3 × 1 | Por nível: +5% regeneração de mana. | Calma Profunda |  |
| `uti_0_6` | Mente Veloz | intermediário | 2 × 2 | Por nível: +3,5% redução de recarga. | Eco da Alma |  |
| `uti_0_7` | Brisa Fresca | menor | 3 × 1 | Por nível: +0,4% da mana máxima ao derrotar um inimigo. | Véu Estelar, Mente Veloz |  |
| `uti_0_8` | Sono Leve | menor | 3 × 1 | Por nível: +5% regeneração de mana. | Brisa Fresca |  |
| `uti_0_9` | Fluxo Eterno | principal | 1 × 4 | Cada inimigo derrotado devolve mana. +10% regeneração de mana; +6% da mana máxima ao derrotar um inimigo. | Sono Leve |  |
| `uti_1_0` | Fluxo Arcano | menor | 3 × 1 | Por nível: +0,6% redução de recarga. | Mente Clara |  |
| `uti_1_1` | Pensamento Rápido | menor | 3 × 1 | Por nível: +0,04s de recarga a menos ao derrotar um inimigo. | Fluxo Arcano |  |
| `uti_1_2` | Recarga Breve | menor | 3 × 1 | Por nível: +0,6% redução de recarga. | Pensamento Rápido |  |
| `uti_1_3` | Colheita de Almas | intermediário | 2 × 2 | Por nível: +0,8% da vida máxima ao derrotar um inimigo; +0,8% da mana máxima ao derrotar um inimigo. | Recarga Breve |  |
| `uti_1_4` | Ritmo Constante | menor | 3 × 1 | Por nível: +0,04s de recarga a menos ao derrotar um inimigo. | Calma Profunda, Colheita de Almas |  |
| `uti_1_5` | Engrenagem Mental | menor | 3 × 1 | Por nível: +0,6% redução de recarga. | Ritmo Constante |  |
| `uti_1_6` | Relógio de Areia | intermediário | 2 × 2 | Por nível: +1,5% redução de recarga; +0,15s de recarga a menos ao derrotar um inimigo. | Engrenagem Mental |  |
| `uti_1_7` | Pulso Ágil | menor | 3 × 1 | Por nível: +0,04s de recarga a menos ao derrotar um inimigo. | Relógio de Areia |  |
| `uti_1_8` | Sangria Lenta | menor | 3 × 1 | Por nível: +0,6% redução de recarga. | Pulso Ágil |  |
| `uti_1_9` | Mente Acelerada | principal | 1 × 4 | Derrotar inimigos adianta todas as recargas, mas a reserva de mana encolhe. −10% mana máxima; +0,8s de recarga a menos ao derrotar um inimigo. | Sangria Lenta |  |
| `uti_2_0` | Passo Leve | menor | 3 × 1 | Por nível: +2 velocidade de movimento. | Mente Clara |  |
| `uti_2_1` | Botas Gastas | menor | 3 × 1 | Por nível: +1,5 px de alcance. | Passo Leve |  |
| `uti_2_2` | Alcance Ampliado | intermediário | 2 × 2 | Por nível: +6 px de alcance. | Botas Gastas |  |
| `uti_2_3` | Caminho Curto | menor | 3 × 1 | Por nível: +0,4 regeneração de vida/s. | Ritmo Constante, Alcance Ampliado |  |
| `uti_2_4` | Olhar Distante | menor | 3 × 1 | Por nível: +6% regeneração entre ondas. | Caminho Curto |  |
| `uti_2_5` | Segundo Fôlego | intermediário | 2 × 2 | Por nível: +1,5 regeneração de vida/s; +30% regeneração entre ondas. | Olhar Distante |  |
| `uti_2_6` | Braço Longo | menor | 3 × 1 | Por nível: +2 velocidade de movimento. | Segundo Fôlego |  |
| `uti_2_7` | Fôlego Renovado | menor | 3 × 1 | Por nível: +1,5 px de alcance. | Braço Longo |  |
| `uti_2_8` | Vigor Incessante | principal | 1 × 4 | Entre uma onda e outra o corpo se recompõe muito mais rápido. +25% regeneração de vida; +100% regeneração entre ondas. | Fôlego Renovado |  |

## Idle e offline (30)

| Id | Nome | Tamanho | Níveis × custo | Efeito | Vem de | Exclusivo com |
|---|---|---|---|---|---|---|
| `idl_e` | Descanso Profundo | menor | 3 × 1 | Por nível: +3% eficiência offline. | Despertar da Alma |  |
| `idl_0_0` | Sonho Vigilante | menor | 3 × 1 | Por nível: +3% eficiência offline. | Descanso Profundo |  |
| `idl_0_1` | Relógio Interno | menor | 3 × 1 | Por nível: +0,2 h no limite de progresso offline. | Sonho Vigilante |  |
| `idl_0_2` | Lanterna Acesa | menor | 3 × 1 | Por nível: +3% eficiência offline. | Relógio Interno |  |
| `idl_0_3` | Sentinela do Sono | intermediário | 2 × 2 | Por nível: +10% eficiência offline. | Lanterna Acesa |  |
| `idl_0_4` | Guarda Noturna | menor | 3 × 1 | Por nível: +0,2 h no limite de progresso offline. | Sentinela do Sono |  |
| `idl_0_5` | Paciência | menor | 3 × 1 | Por nível: +3% eficiência offline. | Guarda Noturna |  |
| `idl_0_6` | Noite Longa | intermediário | 2 × 2 | Por nível: +1 h no limite de progresso offline. | Paciência |  |
| `idl_0_7` | Tempo Bem Gasto | menor | 3 × 1 | Por nível: +0,2 h no limite de progresso offline. | Braço Longo, Noite Longa |  |
| `idl_0_8` | Vigia do Caos | menor | 3 × 1 | Por nível: +3% eficiência offline. | Tempo Bem Gasto |  |
| `idl_0_9` | Sentinela Incansável | principal | 1 × 4 | O personagem continua caçando com mais eficiência enquanto você está longe. +40% eficiência offline; +2 h no limite de progresso offline. | Vigia do Caos |  |
| `idl_1_0` | Levantar-se | menor | 3 × 1 | Por nível: +4% do tempo para se reerguer a menos. | Descanso Profundo |  |
| `idl_1_1` | Cicatrização | menor | 3 × 1 | Por nível: +0,8% da vida máxima como escudo no início de cada onda. | Levantar-se |  |
| `idl_1_2` | Fôlego de Volta | menor | 3 × 1 | Por nível: +4% do tempo para se reerguer a menos. | Cicatrização |  |
| `idl_1_3` | Reerguer Imediato | intermediário | 2 × 2 | Por nível: +12% do tempo para se reerguer a menos. | Fôlego de Volta |  |
| `idl_1_4` | Teimosia | menor | 3 × 1 | Por nível: +0,8% da vida máxima como escudo no início de cada onda. | Guarda Noturna, Reerguer Imediato |  |
| `idl_1_5` | Pele Calejada | menor | 3 × 1 | Por nível: +4% do tempo para se reerguer a menos. | Teimosia |  |
| `idl_1_6` | Pele de Vigília | intermediário | 2 × 2 | Por nível: +3% da vida máxima como escudo no início de cada onda. | Pele Calejada |  |
| `idl_1_7` | Retorno Firme | menor | 3 × 1 | Por nível: +0,8% da vida máxima como escudo no início de cada onda. | Pele de Vigília |  |
| `idl_1_8` | Marcha Lenta | menor | 3 × 1 | Por nível: +4% do tempo para se reerguer a menos. | Retorno Firme |  |
| `idl_1_9` | Ritmo de Caçada | principal | 1 × 4 | Quanto mais tempo caçando sem cair, maiores as recompensas. +2,5% XP e ouro a cada 10 min de caçada sem cair (até 10 vezes). | Marcha Lenta |  |
| `idl_2_0` | Caçada Longa | menor | 3 × 1 | Por nível: +0,2% XP e ouro a cada 10 min de caçada sem cair (até 10 vezes). | Descanso Profundo |  |
| `idl_2_1` | Ritmo Firme | menor | 3 × 1 | Por nível: +1% XP; +1% ouro. | Caçada Longa |  |
| `idl_2_2` | Marcha Constante | intermediário | 2 × 2 | Por nível: +0,5% XP e ouro a cada 10 min de caçada sem cair (até 10 vezes). | Ritmo Firme |  |
| `idl_2_3` | Trilha Conhecida | menor | 3 × 1 | Por nível: +0,2% XP e ouro a cada 10 min de caçada sem cair (até 10 vezes). | Teimosia, Marcha Constante |  |
| `idl_2_4` | Rotina | menor | 3 × 1 | Por nível: +1% XP; +1% ouro. | Trilha Conhecida |  |
| `idl_2_5` | Trilha Dominada | intermediário | 2 × 2 | Por nível: +3% XP; +3% ouro; +10% regeneração entre ondas. | Rotina |  |
| `idl_2_6` | Constância | menor | 3 × 1 | Por nível: +0,2% XP e ouro a cada 10 min de caçada sem cair (até 10 vezes). | Trilha Dominada |  |
| `idl_2_7` | Hábito | menor | 3 × 1 | Por nível: +1% XP; +1% ouro. | Constância |  |
| `idl_2_8` | Retorno Imediato | principal | 1 × 4 | Cai e levanta quase de imediato, já protegido. +45% do tempo para se reerguer a menos; +8% da vida máxima como escudo no início de cada onda. | Hábito |  |

