<!-- Gerado por tools/content/build-docs.ts (npm run talents). Não edite à mão. -->

# Especializações e árvores de classe

Cada classe tem uma árvore própria com seis ramificações, uma por especialização, de cinco degraus. Não existe subclasse: a especialização é **reconhecida** a partir do investimento e muda sozinha quando o investimento muda. A classe nunca muda.

- Degraus 1 e 2: 3 níveis de 1 ponto. Degraus 3 e 4: 2 níveis de 2 pontos. Degrau 5 (ápice): 1 nível de 3 pontos.
- Cada degrau exige o anterior; os degraus 3, 4 e 5 exigem proficiência de classe 2, 4 e 7.
- Usa os mesmos pontos de habilidade dos aprimoramentos (2 por nível; total `1 + (nível − 1) × 2`).
- Nós marcados com arma só valem com aquela arma equipada; o resto vale sempre (builds híbridas).
- Pontuação da especialização = `3 × pontos na ramificação + maior nível de maestria entre as armas dela + mín(30, maestria das habilidades dela ÷ 2 + níveis de aprimoramento ÷ 2)`. O Elementalista soma ainda `0,4 × soma` quando as quatro escolas elementais estão equilibradas (a menor ≥ 50% da maior).
- Reconhecida a partir de 12 pontos; completa com 90. A predominante concede o selo. Duas ou mais reconhecidas com ≥ 60% da maior formam uma build híbrida.

## Guerreiro

### Cavaleiro — Espada e escudo

Bloqueio, defesa, proteção do grupo e contra-ataques.

- Armas: sword_shield · Habilidades do estilo: w_guard, w_reprisal, w_taunt, w_stance
- Selo: *Bloquear cura e pode devolver o golpe.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Guarda Alta | 3 × 1 | Por nível: +4% defesa física. | — |
| 2 | Escudo Erguido | 3 × 1 | Por nível: +2% bloqueio. Só com espada e escudo. | sword_shield |
| 3 | Muralha Disciplinada | 2 × 2 | Por nível: Muralha de Prata: +0,5 s duração; Postura de Bastião: +10% força dos efeitos. | — |
| 4 | Revide do Paladino | 2 × 2 | Por nível: +10% de chance de contra-atacar ao bloquear; +0,6% da vida máxima ao bloquear. Só com espada e escudo. | sword_shield |
| 5 | Juramento do Cavaleiro | 1 × 3 | +6% de redução do dano recebido; +10% do dano corpo a corpo recebido é devolvido; Desafio de Ferro: −2 s recarga. | — |

### Berserker — Duas espadas

Velocidade de ataque, golpes seguidos e dano físico em troca de defesa.

- Armas: dual_swords · Habilidades do estilo: w_cleave, w_warcry, w_heavy
- Selo: *A fúria alimenta o corpo.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Sangue Fervente | 3 × 1 | Por nível: +2% velocidade de ataque. | — |
| 2 | Golpes Gêmeos | 3 × 1 | Por nível: +5% dano do ataque básico. Só com duas espadas. | dual_swords |
| 3 | Fúria Crescente | 2 × 2 | Por nível: +0,7% velocidade de ataque por golpe seguido no mesmo alvo (até 5). | — |
| 4 | Talho Voraz | 2 × 2 | Por nível: +0,8% do dano causado volta como vida; Talho Carmesim: +12% potência. | — |
| 5 | Ira Sem Fim | 1 × 3 | +8% ataque físico; +5% velocidade de ataque; −10% defesa física. | — |

### Espadachim — Espada longa

Crítico, cortes amplos e golpes que terminam lutas.

- Armas: longsword · Habilidades do estilo: w_cleave, w_crush, w_heavy
- Selo: *Cada corte encontra uma brecha.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Postura Longa | 3 × 1 | Por nível: +1% chance de crítico. | — |
| 2 | Gume Preciso | 3 × 1 | Por nível: +8% dano crítico. Só com espada longa. | longsword |
| 3 | Corte Amplo | 2 × 2 | Por nível: Talho Carmesim: +6 área; Impacto de Aço: +10% potência. | — |
| 4 | Lâmina Veloz | 2 × 2 | Por nível: +3% velocidade de ataque; +1% chance de crítico. Só com espada longa. | longsword |
| 5 | Corte Definitivo | 1 × 3 | +4% chance de crítico; +20% dano contra alvos abaixo de 35% de vida. | — |

### Lanceiro — Lança e alabarda

Alcance aumentado, perfuração e controle de inimigos.

- Armas: spear, halberd · Habilidades do estilo: w_spear, w_charge
- Selo: *A ponta chega antes do inimigo.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Haste Firme | 3 × 1 | Por nível: +1,5% penetração de defesa. | — |
| 2 | Alcance de Lança | 3 × 1 | Por nível: +3 px de alcance. Só com lança e alabarda. | spear, halberd |
| 3 | Estocada Profunda | 2 × 2 | Por nível: Estocada Longa: +12% potência; Estocada Longa: −0,5 s recarga. | — |
| 4 | Muralha de Pontas | 2 × 2 | Por nível: +10% duração de atordoar, congelar, lentidão e provocação; Investida: −1,5 s recarga. | — |
| 5 | Perfuração Total | 1 × 3 | +8% penetração de defesa; +10% dano em alvo único; +6 px de alcance. Só com lança e alabarda. | spear, halberd |

### Colosso — Machado e martelo

Vida, golpes pesados, atordoamento e dano contra chefes.

- Armas: axe, hammer · Habilidades do estilo: w_crush, w_heavy, w_stance
- Selo: *Inabalável como uma montanha.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Corpo de Pedra | 3 × 1 | Por nível: +3% vida máxima. | — |
| 2 | Peso do Aço | 3 × 1 | Por nível: +5% dano físico. Só com machado e martelo. | axe, hammer |
| 3 | Terremoto | 2 × 2 | Por nível: +10% duração de atordoar, congelar, lentidão e provocação; Impacto de Aço: +8 área. | — |
| 4 | Inabalável | 2 × 2 | Por nível: +1 regeneração de vida/s; +2% de redução do dano recebido. | — |
| 5 | Golpe Titânico | 1 × 3 | −5% velocidade de ataque; +10% dano contra chefes; Golpe de Ruptura: +15% potência. | — |

### Duelista — Espada de uma mão

Esquiva, contra-ataque e golpes iniciais decisivos.

- Armas: one_hand_sword · Habilidades do estilo: w_reprisal, w_heavy, w_charge
- Selo: *Lê o golpe antes dele acontecer.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Pés Leves | 3 × 1 | Por nível: +1% esquiva. | — |
| 2 | Esgrima | 3 × 1 | Por nível: +1% precisão; +0,8% chance de crítico. Só com espada de uma mão. | one_hand_sword |
| 3 | Riposte | 2 × 2 | Por nível: +10% de chance de contra-atacar ao bloquear. | — |
| 4 | Finta | 2 × 2 | Por nível: +1% esquiva; Contra-ataque: +15% reflexo. | — |
| 5 | Duelo Mortal | 1 × 3 | +3% esquiva; +30% dano do primeiro golpe em alvo com vida cheia; +10% dano em alvo único. | — |

## Mago

### Piromante — Fogo

Queimaduras, explosões, dano contínuo e em área.

- Armas: fire · Habilidades do estilo: m_fireball, m_meteor
- Selo: *O fogo não se apaga.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Chama Interior | 3 × 1 | Por nível: +3% ataque mágico. | — |
| 2 | Combustível | 3 × 1 | Por nível: +6% dano de queimadura e sangramento. | — |
| 3 | Bola Incandescente | 2 × 2 | Por nível: Bola de Fogo: +12% potência; Bola de Fogo: +4 área. | — |
| 4 | Inferno | 2 × 2 | Por nível: Meteoro Carmesim: −2 s recarga; Meteoro Carmesim: +10% potência. | — |
| 5 | Coração Vulcânico | 1 × 3 | +25% dano de queimadura e sangramento; +10% dano em área; +5% dano elemental. | — |

### Criomante — Água e gelo

Lentidão, congelamento, controle e proteção.

- Armas: water_ice · Habilidades do estilo: m_frostnova, m_ice
- Selo: *O frio protege quem o domina.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Pele Fria | 3 × 1 | Por nível: +4% defesa mágica. | — |
| 2 | Toque Glacial | 3 × 1 | Por nível: +6% duração de atordoar, congelar, lentidão e provocação. | — |
| 3 | Lança Cortante | 2 × 2 | Por nível: Lança de Gelo: +12% potência; Lança de Gelo: −0,5 s recarga. | — |
| 4 | Nevasca | 2 × 2 | Por nível: Nova Glacial: +8 área; Nova Glacial: −1 s recarga. | — |
| 5 | Inverno Eterno | 1 × 3 | +25% duração de atordoar, congelar, lentidão e provocação; +5% de redução do dano recebido; +10% dano contra alvos abaixo de 35% de vida. | — |

### Geomante — Terra

Defesa, impactos, controle do terreno e proteção de pedra.

- Armas: earth · Habilidades do estilo: m_earth, m_stoneguard
- Selo: *A pedra sustenta o conjurador.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Raiz de Pedra | 3 × 1 | Por nível: +5% defesa física. | — |
| 2 | Pele de Rocha | 3 × 1 | Por nível: +6% força dos escudos. | — |
| 3 | Abalo | 2 × 2 | Por nível: Erupção de Terra: +12% potência; Erupção de Terra: +6 área. | — |
| 4 | Fortaleza | 2 × 2 | Por nível: Proteção de Pedra: +15% força dos efeitos; Proteção de Pedra: −1,5 s recarga. | — |
| 5 | Coração da Montanha | 1 × 3 | +10% vida máxima; +5% de redução do dano recebido; +10% duração de atordoar, congelar, lentidão e provocação. | — |

### Aeromante — Ar e tempestades

Velocidade, tempestades, ataques seguidos e controle.

- Armas: air_storm · Habilidades do estilo: m_wind, m_storm
- Selo: *O vento empurra cada feitiço.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Brisa | 3 × 1 | Por nível: +0,8% redução de recarga. | — |
| 2 | Corrente Ascendente | 3 × 1 | Por nível: +3 velocidade de movimento; +0,4% redução de recarga. | — |
| 3 | Lâmina Dupla | 2 × 2 | Por nível: Lâmina de Vento: +1 alvos; Lâmina de Vento: +8% potência. | — |
| 4 | Olho do Furacão | 2 × 2 | Por nível: Tempestade: +10 área; Tempestade: −2 s recarga. | — |
| 5 | Tempestade Viva | 1 × 3 | +5% redução de recarga; +10% dano de habilidades; +1 alvo extra em habilidades de vários alvos. | — |

### Arcanista — Arcano

Manipulação de mana, projéteis arcanos, escudos mágicos e conjuração eficiente.

- Armas: arcane · Habilidades do estilo: m_arcanebolt, m_manashield
- Selo: *A mana nunca falta a quem a entende.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Mente Arcana | 3 × 1 | Por nível: +5% mana máxima. | — |
| 2 | Eficiência | 3 × 1 | Por nível: +3% de custo de mana a menos; +3% dano mágico. | — |
| 3 | Dardo Duplo | 2 × 2 | Por nível: Dardo Arcano: +15% potência; Dardo Arcano: −0,3 s recarga. | — |
| 4 | Escudo Vivo | 2 × 2 | Por nível: +5% força dos escudos; Escudo de Mana: +15% força dos efeitos. | — |
| 5 | Domínio Arcano | 1 × 3 | Ganha 5% da mana máxima como ataque mágico; +2% da mana máxima ao derrotar um inimigo; +12% dano de habilidades. | — |

### Elementalista — Os quatro elementos

Combina fogo, gelo, terra e tempestade em reações e sinergias.

- Armas: qualquer · Habilidades do estilo: m_fireball, m_frostnova, m_earth, m_storm, m_ice, m_wind, m_meteor
- Selo: *Cada elemento prepara o próximo.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Afinidade | 3 × 1 | Por nível: +3% dano elemental. | — |
| 2 | Reação | 3 × 1 | Por nível: +8% dano das reações elementais. | — |
| 3 | Ciclo Elemental | 2 × 2 | Por nível: +1% redução de recarga; +3% dano elemental. | — |
| 4 | Harmonia | 2 × 2 | Por nível: +12% dano das reações elementais; +5% raio das áreas. | — |
| 5 | Quatro Pilares | 1 × 3 | +5% resistência a fogo; +5% resistência a gelo; +5% resistência a terra; +5% resistência a vento; +5% resistência a tempestade; +5% resistência arcana; +5% resistência sagrada; +10% dano elemental; +20% dano das reações elementais. | — |

## Arqueiro

### Atirador — Precisão e crítico

Tiros precisos e críticos devastadores.

- Armas: longbow · Habilidades do estilo: a_precision, a_piercing
- Selo: *Nenhum tiro desperdiçado.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Olho Treinado | 3 × 1 | Por nível: +1% precisão; +0,6% chance de crítico. | — |
| 2 | Mira Firme | 3 × 1 | Por nível: +8% dano crítico. Só com precisão e crítico. | longbow |
| 3 | Tiro Certeiro | 2 × 2 | Por nível: Tiro de Precisão: +15% potência. | — |
| 4 | Flecha Rompe-Couraça | 2 × 2 | Por nível: +3% penetração de defesa; Flecha Perfurante: +12% potência. | — |
| 5 | Tiro Mortal | 1 × 3 | +5% chance de crítico; +20% dano crítico; +8% dano em alvo único. | — |

### Caçador — Disparos múltiplos

Rajadas, chuva de flechas e marcas. Preparado para companheiros animais no futuro.

- Armas: shortbow · Habilidades do estilo: a_multishot, a_rain, a_mark
- Selo: *Muitas flechas, muitos alvos.*
- Companheiro animal: **reservado** para uma fase futura (sem efeito nesta versão).

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Aljava Cheia | 3 × 1 | Por nível: +2% velocidade de ataque. | — |
| 2 | Disparo Rápido | 3 × 1 | Por nível: +5% dano do ataque básico. Só com disparos múltiplos. | shortbow |
| 3 | Rajada Ampla | 2 × 2 | Por nível: Rajada Tripla: +1 alvos. | — |
| 4 | Chuva Densa | 2 × 2 | Por nível: Chuva de Flechas: +10 área; Chuva de Flechas: +10% potência. | — |
| 5 | Matilha de Flechas | 1 × 3 | +15% dano em área; +1 alvo extra em habilidades de vários alvos; Marca do Caçador: −2 s recarga. | — |

### Besteiro — Ataques pesados

Virotes pesados que quebram defesas e chefes.

- Armas: crossbow · Habilidades do estilo: a_piercing, a_precision
- Selo: *Cada virote pesa como um martelo.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Corda Tensa | 3 × 1 | Por nível: +3% ataque físico. | — |
| 2 | Virote Pesado | 3 × 1 | Por nível: +5% dano físico. Só com ataques pesados. | crossbow |
| 3 | Recarga Treinada | 2 × 2 | Por nível: Flecha Perfurante: −1 s recarga. | — |
| 4 | Impacto | 2 × 2 | Por nível: +8% duração de atordoar, congelar, lentidão e provocação; +6% dano contra chefes. | — |
| 5 | Balestra de Cerco | 1 × 3 | +6% penetração de defesa; −5% velocidade de ataque; +15% dano contra chefes. | — |

### Rastreador — Armadilhas e controle

Armadilhas, marcas e inimigos presos no lugar.

- Armas: qualquer · Habilidades do estilo: a_trap, a_mark, a_icearrow
- Selo: *A presa nunca escapa.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Leitor de Rastros | 3 × 1 | Por nível: +4% dano contra elites. | — |
| 2 | Laço | 3 × 1 | Por nível: +6% duração de atordoar, congelar, lentidão e provocação. | — |
| 3 | Espinhos Afiados | 2 × 2 | Por nível: Armadilha de Espinhos: +15% potência; Armadilha de Espinhos: −1,5 s recarga. | — |
| 4 | Marca Profunda | 2 × 2 | Por nível: Marca do Caçador: +25% duração dos efeitos; Marca do Caçador: −2 s recarga. | — |
| 5 | Senhor das Armadilhas | 1 × 3 | +20% duração de atordoar, congelar, lentidão e provocação; +10% dano contra alvos abaixo de 35% de vida; Armadilha de Espinhos: +10 área. | — |

### Patrulheiro — Mobilidade

Esquiva, deslocamento e combate em movimento.

- Armas: qualquer · Habilidades do estilo: a_evade, a_multishot
- Selo: *Sempre um passo à frente.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Passo Ágil | 3 × 1 | Por nível: +3 velocidade de movimento. | — |
| 2 | Instinto | 3 × 1 | Por nível: +1% esquiva. | — |
| 3 | Salto Treinado | 2 × 2 | Por nível: Salto Evasivo: −1,5 s recarga. | — |
| 4 | Corrida | 2 × 2 | Por nível: +3% velocidade de ataque; +1% esquiva. | — |
| 5 | Vento nos Pés | 1 × 3 | +4% esquiva; +20% dano do primeiro golpe em alvo com vida cheia; +30% regeneração entre ondas. | — |

### Arqueiro Místico — Flechas elementais

Flechas de fogo e gelo com reações elementais.

- Armas: mystic_bow · Habilidades do estilo: a_firearrow, a_icearrow
- Selo: *As flechas carregam o elemento.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Ponta Rúnica | 3 × 1 | Por nível: +3% dano elemental. | — |
| 2 | Seta Flamejante | 3 × 1 | Por nível: +5% dano de queimadura e sangramento; Flecha Incendiária: +10% potência. | — |
| 3 | Seta Gélida | 2 × 2 | Por nível: Flecha Glacial: +12% potência. | — |
| 4 | Reação Mística | 2 × 2 | Por nível: +10% dano das reações elementais. Só com flechas elementais. | mystic_bow |
| 5 | Arqueiro Arcano | 1 × 3 | +12% dano elemental; +15% dano das reações elementais; +5% raio das áreas. | — |

## Healer

### Sacerdote — Cura direta e em área

Curas fortes, rápidas e que viram proteção.

- Armas: holy_staff · Habilidades do estilo: h_heal, h_groupheal
- Selo: *A luz responde com força.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Prece | 3 × 1 | Por nível: +4% cura realizada. | — |
| 2 | Mãos de Luz | 3 × 1 | Por nível: Luz Restauradora: +10% potência. | — |
| 3 | Onda Abençoada | 2 × 2 | Por nível: Onda de Graça: +12% potência; Onda de Graça: −1 s recarga. | — |
| 4 | Milagre | 2 × 2 | Por nível: +5% cura recebida; +5% da cura excedente vira escudo. | — |
| 5 | Santo Remédio | 1 × 3 | +20% cura realizada; Luz Restauradora: −1 s recarga. | — |

### Oráculo — Bênçãos e purificação

Bênçãos longas, purificação ágil e recargas curtas.

- Armas: tome · Habilidades do estilo: h_bless, h_purify
- Selo: *O futuro favorece o grupo.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Visão | 3 × 1 | Por nível: +0,8% redução de recarga. | — |
| 2 | Presságio | 3 × 1 | Por nível: +6% duração de bênçãos, guardas e escudos. | — |
| 3 | Alvorada | 2 × 2 | Por nível: Bênção da Alvorada: −3 s recarga; Bênção da Alvorada: +15% força dos efeitos. | — |
| 4 | Purificação Ágil | 2 × 2 | Por nível: +4% cura recebida; Purificação: −3 s recarga. | — |
| 5 | Profecia | 1 × 3 | +4% redução de recarga; +25% duração de bênçãos, guardas e escudos; +6% dano de habilidades. | — |

### Inquisidor — Magia sagrada ofensiva

Troca parte da cura por dano sagrado direto e em área.

- Armas: holy_staff · Habilidades do estilo: h_smite, h_judgment
- Selo: *A fé vira lâmina.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Fé Armada | 3 × 1 | Por nível: +3% ataque mágico. | — |
| 2 | Clarão Intenso | 3 × 1 | Por nível: Clarão Sagrado: +10% potência. | — |
| 3 | Julgamento Veloz | 2 × 2 | Por nível: Julgamento: −2 s recarga; Julgamento: +8% potência. | — |
| 4 | Zelo | 2 × 2 | Por nível: +6% dano em área; +4% dano mágico. | — |
| 5 | Martelo dos Céus | 1 × 3 | +12% dano mágico; +12% dano em área; −15% cura realizada. | — |

### Guardião Divino — Escudos

Escudos fortes, proteção a cada onda e redução de dano.

- Armas: censer · Habilidades do estilo: h_barrier, h_aegis
- Selo: *Nenhum golpe passa inteiro.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Fé Sólida | 3 × 1 | Por nível: +3% defesa física; +3% defesa mágica. | — |
| 2 | Barreira | 3 × 1 | Por nível: +6% força dos escudos. | — |
| 3 | Égide Ampliada | 2 × 2 | Por nível: Égide Divina: +15% força dos efeitos. | — |
| 4 | Escudo Partilhado | 2 × 2 | Por nível: +5% força dos escudos; Égide Partilhada: −2 s recarga. | — |
| 5 | Guardião | 1 × 3 | +20% força dos escudos; +5% da vida máxima como escudo no início de cada onda; +4% de redução do dano recebido. | — |

### Druida — Regeneração

Curas contínuas, regeneração e recuperação entre ondas.

- Armas: nature_staff · Habilidades do estilo: h_renew, h_groupheal
- Selo: *A vida volta sozinha.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Raiz Viva | 3 × 1 | Por nível: +5% regeneração de vida; +0,5 regeneração de vida/s. | — |
| 2 | Seiva | 3 × 1 | Por nível: Renovação Serena: +15% força dos efeitos. | — |
| 3 | Florescer | 2 × 2 | Por nível: +6% cura realizada. | — |
| 4 | Bosque Sagrado | 2 × 2 | Por nível: +1 regeneração de vida/s; +20% regeneração entre ondas. | — |
| 5 | Ciclo da Vida | 1 × 3 | +30% regeneração de vida; +10% cura realizada; +2% do dano causado volta como vida. | — |

### Exorcista — Dano contínuo e purificação

Chama sagrada contínua, banimento de mortos-vivos e purificação.

- Armas: censer · Habilidades do estilo: h_bolt, h_smite, h_purify
- Selo: *Nada profano resiste à chama.*

| Degrau | Nó | Níveis × custo | Efeito | Arma |
|---:|---|---|---|---|
| 1 | Incenso | 3 × 1 | Por nível: +5% dano contra mortos-vivos. | — |
| 2 | Selo Sagrado | 3 × 1 | Por nível: Dardo Consagrado: +10% potência. | — |
| 3 | Chama Sagrada | 2 × 2 | Por nível: Dardo Consagrado: +30% dano contínuo (queimadura sagrada). | — |
| 4 | Expurgo | 2 × 2 | Por nível: +10% dano de queimadura e sangramento; Purificação: −2 s recarga. | — |
| 5 | Banimento | 1 × 3 | +25% dano contra mortos-vivos; +20% dano de queimadura e sangramento; +8% dano contra alvos abaixo de 35% de vida. | — |

