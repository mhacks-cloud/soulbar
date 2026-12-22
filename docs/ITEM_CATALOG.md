# Catálogo de itens e recursos visuais

> Gerado por `npm run ui` (`tools/ui/gallery.ts`). Não edite à mão.

Cobertura: **20/20 bases** com os quatro estágios, **3/3 materiais**. Folha visual: [docs/items/galeria-itens.png](items/galeria-itens.png).

Todos os ícones têm 16x16 px (área útil 14x14 com contorno), ficam no atlas `public/assets/ui.png` e são identificados por ID em `public/assets/ui.json` (`frames` e o manifesto `items`).

## Estágios visuais

| Estágio | Quadro | Quando aparece |
|---|---|---|
| Inicial | `item_<id>_t1` | nível 1 a 9 |
| Intermediário | `item_<id>_t2` | nível 10 a 19 |
| Avançado | `item_<id>_t3` | nível 20 ou mais |
| Lendário | `item_<id>_l` | raridade Lendária, Profana ou Ancestral |

A raridade continua na moldura e na cor do nome; o estágio só troca o desenho. Raridades: Comum (`common`), Incomum (`uncommon`), Raro (`rare`), Épico (`epic`), Lendário (`legendary`), Profano (`profane`), Ancestral (`ancestral`).

## Armas

| ID | Nome | Tipo | Slot | Arma (motor) | Nível mín. | Classes | Cai em | Quadros |
|---|---|---|---|---|---|---|---|---|
| `rusted_blade` | Lâmina Enferrujada | Espada | Arma principal | `one_hand_sword` | 1 | Guerreiro | 1.0 (4%) | `item_rusted_blade_t1` `item_rusted_blade_t2` `item_rusted_blade_t3` `item_rusted_blade_l` |
| `watch_spear` | Lança da Vigília | Lança | Arma principal | `spear` | 1 | Guerreiro | 1.0 (4%) | `item_watch_spear_t1` `item_watch_spear_t2` `item_watch_spear_t3` `item_watch_spear_l` |
| `gravestone_hammer` | Martelo Lapidar | Martelo | Arma principal | `hammer` | 3 | Guerreiro | 1.0 (2,5%) | `item_gravestone_hammer_t1` `item_gravestone_hammer_t2` `item_gravestone_hammer_t3` `item_gravestone_hammer_l` |
| `ash_staff` | Cajado de Cinzas | Cajado de fogo | Arma principal | `fire` | 1 | Mago | 1.0 (4%) | `item_ash_staff_t1` `item_ash_staff_t2` `item_ash_staff_t3` `item_ash_staff_l` |
| `obsidian_rod` | Vara de Obsidiana | Vara arcana | Arma principal | `arcane` | 3 | Mago | 1.0 (2,5%) | `item_obsidian_rod_t1` `item_obsidian_rod_t2` `item_obsidian_rod_t3` `item_obsidian_rod_l` |
| `bone_bow` | Arco de Osso | Arco curto | Arma principal | `shortbow` | 1 | Arqueiro | 1.0 (4%) | `item_bone_bow_t1` `item_bone_bow_t2` `item_bone_bow_t3` `item_bone_bow_l` |
| `blackthorn_bow` | Arco de Espinheiro | Arco longo | Arma principal | `longbow` | 3 | Arqueiro | 1.0 (2,5%) | `item_blackthorn_bow_t1` `item_blackthorn_bow_t2` `item_blackthorn_bow_t3` `item_blackthorn_bow_l` |
| `silver_staff` | Cajado de Prata Velha | Cajado sagrado | Arma principal | `holy_staff` | 1 | Curandeiro | 1.0 (4%) | `item_silver_staff_t1` `item_silver_staff_t2` `item_silver_staff_t3` `item_silver_staff_l` |

## Secundárias e escudos

| ID | Nome | Tipo | Slot | Arma (motor) | Nível mín. | Classes | Cai em | Quadros |
|---|---|---|---|---|---|---|---|---|
| `cracked_buckler` | Broquel Rachado | Escudo | Arma secundária / Escudo | `sword_shield` | 1 | Guerreiro | 1.0 (3%) | `item_cracked_buckler_t1` `item_cracked_buckler_t2` `item_cracked_buckler_t3` `item_cracked_buckler_l` |
| `ossuary_tome` | Tomo do Ossuário | Grimório | Arma secundária / Escudo | — | 1 | Mago, Curandeiro | 1.0 (2,5%) | `item_ossuary_tome_t1` `item_ossuary_tome_t2` `item_ossuary_tome_t3` `item_ossuary_tome_l` |
| `bone_quiver` | Aljava de Osso | Aljava | Arma secundária / Escudo | — | 1 | Arqueiro | 1.0 (2,5%) | `item_bone_quiver_t1` `item_bone_quiver_t2` `item_bone_quiver_t3` `item_bone_quiver_l` |

## Armaduras

| ID | Nome | Tipo | Slot | Arma (motor) | Nível mín. | Classes | Cai em | Quadros |
|---|---|---|---|---|---|---|---|---|
| `pilgrim_hood` | Capuz do Peregrino | Capuz | Capacete | — | 1 | Todas | 1.0 (4%) | `item_pilgrim_hood_t1` `item_pilgrim_hood_t2` `item_pilgrim_hood_t3` `item_pilgrim_hood_l` |
| `ashen_mail` | Cota Cinzenta | Armadura média (cota) | Peitoral | — | 1 | Todas | 1.0 (3%) | `item_ashen_mail_t1` `item_ashen_mail_t2` `item_ashen_mail_t3` `item_ashen_mail_l` |
| `grave_gloves` | Luvas do Coveiro | Luvas | Luvas | — | 1 | Todas | 1.0 (3%) | `item_grave_gloves_t1` `item_grave_gloves_t2` `item_grave_gloves_t3` `item_grave_gloves_l` |
| `pilgrim_leggings` | Calças do Peregrino | Calças | Calças | — | 1 | Todas | 1.0 (2,5%) | `item_pilgrim_leggings_t1` `item_pilgrim_leggings_t2` `item_pilgrim_leggings_t3` `item_pilgrim_leggings_l` |
| `wanderer_boots` | Botas Errantes | Botas | Botas | — | 1 | Todas | 1.0 (3%) | `item_wanderer_boots_t1` `item_wanderer_boots_t2` `item_wanderer_boots_t3` `item_wanderer_boots_l` |

## Acessórios

| ID | Nome | Tipo | Slot | Arma (motor) | Nível mín. | Classes | Cai em | Quadros |
|---|---|---|---|---|---|---|---|---|
| `crimson_charm` | Amuleto Carmesim | Amuleto | Colar | — | 1 | Todas | 1.0 (1,5%) | `item_crimson_charm_t1` `item_crimson_charm_t2` `item_crimson_charm_t3` `item_crimson_charm_l` |
| `soul_ring` | Anel da Alma Partida | Anel | Anel I | — | 1 | Todas | 1.0 (1,5%) | `item_soul_ring_t1` `item_soul_ring_t2` `item_soul_ring_t3` `item_soul_ring_l` |
| `silver_ring` | Anel de Prata Fosca | Anel | Anel II | — | 1 | Todas | 1.0 (1,5%) | `item_silver_ring_t1` `item_silver_ring_t2` `item_silver_ring_t3` `item_silver_ring_l` |
| `ember_relic` | Relicário de Brasa | Relíquia | Artefato | — | 1 | Todas | 1.0 (1,5%) | `item_ember_relic_t1` `item_ember_relic_t2` `item_ember_relic_t3` `item_ember_relic_l` |

## Materiais

| ID | Nome | Estágios onde cai | Quadro |
|---|---|---|---|
| `cinza_profana` | Cinza Profana | 1.0 | `mat_cinza_profana` |
| `osso_rachado` | Osso Rachado | 1.0 | `mat_osso_rachado` |
| `seiva_negra` | Seiva Negra | 1.1 | `mat_seiva_negra` |

## Silhuetas dos slots vazios

Cada slot vazio mostra `sil_<slot>`, o contorno do desenho inicial da base típica do slot, em cinza-escuro. Um slot com silhueta está **vazio** (nenhum item equipado); não é falha de carregamento.

