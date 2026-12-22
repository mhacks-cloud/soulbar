# Catálogo de itens e recursos visuais

> Gerado por `npm run ui` (`tools/ui/gallery.ts`). Não edite à mão.

Cobertura: **40/40 bases** com os quatro estágios, **19/19 materiais**. Folha visual: [docs/items/galeria-itens.png](items/galeria-itens.png).

Todos os ícones têm 16x16 px (área útil 14x14 com contorno), ficam no atlas `public/assets/ui.png` e são identificados por ID em `public/assets/ui.json` (`frames` e o manifesto `items`).

## Estágios visuais

| Estágio | Quadro | Quando aparece |
|---|---|---|
| Inicial | `item_<id>_t1` | nível 1 a 9 acima do mínimo da base |
| Intermediário | `item_<id>_t2` | nível 10 a 19 acima do mínimo da base |
| Avançado | `item_<id>_t3` | nível 20 ou mais acima do mínimo da base |
| Lendário | `item_<id>_l` | raridade Lendária, Profana ou Ancestral |

A raridade continua na moldura e na cor do nome; o estágio só troca o desenho. Raridades: Comum (`common`), Incomum (`uncommon`), Raro (`rare`), Épico (`epic`), Lendário (`legendary`), Profano (`profane`), Ancestral (`ancestral`).

## Armas

| ID | Nome | Tipo | Slot | Arma (motor) | Nível mín. | Classes | Cai em | Quadros |
|---|---|---|---|---|---|---|---|---|
| `rusted_blade` | Lâmina Enferrujada | Espada | Arma principal | `one_hand_sword` | 1 | Guerreiro | 1.0 (4%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_rusted_blade_t1` `item_rusted_blade_t2` `item_rusted_blade_t3` `item_rusted_blade_l` |
| `watch_spear` | Lança da Vigília | Lança | Arma principal | `spear` | 1 | Guerreiro | 1.0 (4%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_watch_spear_t1` `item_watch_spear_t2` `item_watch_spear_t3` `item_watch_spear_l` |
| `gravestone_hammer` | Martelo Lapidar | Martelo | Arma principal | `hammer` | 3 | Guerreiro | 1.0 (2,5%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_gravestone_hammer_t1` `item_gravestone_hammer_t2` `item_gravestone_hammer_t3` `item_gravestone_hammer_l` |
| `ash_staff` | Cajado de Cinzas | Cajado de fogo | Arma principal | `fire` | 1 | Mago | 1.0 (4%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_ash_staff_t1` `item_ash_staff_t2` `item_ash_staff_t3` `item_ash_staff_l` |
| `obsidian_rod` | Vara de Obsidiana | Vara arcana | Arma principal | `arcane` | 3 | Mago | 1.0 (2,5%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_obsidian_rod_t1` `item_obsidian_rod_t2` `item_obsidian_rod_t3` `item_obsidian_rod_l` |
| `bone_bow` | Arco de Osso | Arco curto | Arma principal | `shortbow` | 1 | Arqueiro | 1.0 (4%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_bone_bow_t1` `item_bone_bow_t2` `item_bone_bow_t3` `item_bone_bow_l` |
| `blackthorn_bow` | Arco de Espinheiro | Arco longo | Arma principal | `longbow` | 3 | Arqueiro | 1.0 (2,5%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_blackthorn_bow_t1` `item_blackthorn_bow_t2` `item_blackthorn_bow_t3` `item_blackthorn_bow_l` |
| `silver_staff` | Cajado de Prata Velha | Cajado sagrado | Arma principal | `holy_staff` | 1 | Curandeiro | 1.0 (4%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_silver_staff_t1` `item_silver_staff_t2` `item_silver_staff_t3` `item_silver_staff_l` |
| `woodsman_axe` | Machado do Lenhador | Machado | Arma principal | `one_hand_sword` | 4 | Guerreiro | 1.1 (5%), 1.2 (3%), 1.3 (3%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,8%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_woodsman_axe_t1` `item_woodsman_axe_t2` `item_woodsman_axe_t3` `item_woodsman_axe_l` |
| `bone_wand` | Varinha de Osso | Varinha | Arma principal | `arcane` | 7 | Mago | 1.1 (1,2%), 1.2 (5%), 1.3 (3%), 1.4 (3%), 1.5 (1,8%), 1.6 (1,8%), 1.7 (1,8%), 1.8 (1,2%), 1.9 (1,2%) | `item_bone_wand_t1` `item_bone_wand_t2` `item_bone_wand_t3` `item_bone_wand_l` |
| `hunter_crossbow` | Besta do Caçador | Besta | Arma principal | `longbow` | 10 | Arqueiro | 1.2 (1,2%), 1.3 (5%), 1.4 (3%), 1.5 (3%), 1.6 (1,8%), 1.7 (1,8%), 1.8 (1,8%), 1.9 (1,2%) | `item_hunter_crossbow_t1` `item_hunter_crossbow_t2` `item_hunter_crossbow_t3` `item_hunter_crossbow_l` |
| `crimson_greatsword` | Espadão Carmesim | Espadão | Arma principal | `hammer` | 16 | Guerreiro | 1.4 (1,2%), 1.5 (5%), 1.6 (3%), 1.7 (3%), 1.8 (1,8%), 1.9 (1,8%) | `item_crimson_greatsword_t1` `item_crimson_greatsword_t2` `item_crimson_greatsword_t3` `item_crimson_greatsword_l` |
| `horn_recurve` | Arco Recurvo de Chifre | Arco recurvo | Arma principal | `shortbow` | 19 | Arqueiro | 1.5 (1,2%), 1.6 (5%), 1.7 (3%), 1.8 (3%), 1.9 (1,8%) | `item_horn_recurve_t1` `item_horn_recurve_t2` `item_horn_recurve_t3` `item_horn_recurve_l` |
| `holy_censer` | Incensário Sagrado | Incensário | Arma principal | `holy_staff` | 19 | Curandeiro | 1.5 (1,2%), 1.6 (5%), 1.7 (3%), 1.8 (3%), 1.9 (1,8%) | `item_holy_censer_t1` `item_holy_censer_t2` `item_holy_censer_t3` `item_holy_censer_l` |
| `profane_halberd` | Alabarda Profana | Alabarda | Arma principal | `spear` | 22 | Guerreiro | 1.6 (1,2%), 1.7 (5%), 1.8 (3%), 1.9 (3%) | `item_profane_halberd_t1` `item_profane_halberd_t2` `item_profane_halberd_t3` `item_profane_halberd_l` |
| `abyss_scepter` | Cetro Abissal | Cetro | Arma principal | `arcane` | 25 | Mago | 1.7 (1,2%), 1.8 (5%), 1.9 (3%) | `item_abyss_scepter_t1` `item_abyss_scepter_t2` `item_abyss_scepter_t3` `item_abyss_scepter_l` |

## Secundárias e escudos

| ID | Nome | Tipo | Slot | Arma (motor) | Nível mín. | Classes | Cai em | Quadros |
|---|---|---|---|---|---|---|---|---|
| `cracked_buckler` | Broquel Rachado | Escudo | Arma secundária / Escudo | `sword_shield` | 1 | Guerreiro | 1.0 (3%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_cracked_buckler_t1` `item_cracked_buckler_t2` `item_cracked_buckler_t3` `item_cracked_buckler_l` |
| `ossuary_tome` | Tomo do Ossuário | Grimório | Arma secundária / Escudo | — | 1 | Mago, Curandeiro | 1.0 (2,5%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_ossuary_tome_t1` `item_ossuary_tome_t2` `item_ossuary_tome_t3` `item_ossuary_tome_l` |
| `bone_quiver` | Aljava de Osso | Aljava | Arma secundária / Escudo | — | 1 | Arqueiro | 1.0 (2,5%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_bone_quiver_t1` `item_bone_quiver_t2` `item_bone_quiver_t3` `item_bone_quiver_l` |
| `votive_lantern` | Lanterna Votiva | Lanterna | Arma secundária / Escudo | — | 10 | Curandeiro | 1.2 (1,2%), 1.3 (5%), 1.4 (3%), 1.5 (3%), 1.6 (1,8%), 1.7 (1,8%), 1.8 (1,8%), 1.9 (1,2%) | `item_votive_lantern_t1` `item_votive_lantern_t2` `item_votive_lantern_t3` `item_votive_lantern_l` |
| `tower_shield` | Escudo de Torre | Escudo de torre | Arma secundária / Escudo | `sword_shield` | 13 | Guerreiro | 1.3 (1,2%), 1.4 (5%), 1.5 (3%), 1.6 (3%), 1.7 (1,8%), 1.8 (1,8%), 1.9 (1,8%) | `item_tower_shield_t1` `item_tower_shield_t2` `item_tower_shield_t3` `item_tower_shield_l` |
| `skinning_knife` | Adaga de Esfola | Adaga | Arma secundária / Escudo | — | 13 | Arqueiro | 1.3 (1,2%), 1.4 (5%), 1.5 (3%), 1.6 (3%), 1.7 (1,8%), 1.8 (1,8%), 1.9 (1,8%) | `item_skinning_knife_t1` `item_skinning_knife_t2` `item_skinning_knife_t3` `item_skinning_knife_l` |
| `crimson_orb` | Orbe Carmesim | Orbe | Arma secundária / Escudo | — | 16 | Mago | 1.4 (1,2%), 1.5 (5%), 1.6 (3%), 1.7 (3%), 1.8 (1,8%), 1.9 (1,8%) | `item_crimson_orb_t1` `item_crimson_orb_t2` `item_crimson_orb_t3` `item_crimson_orb_l` |

## Armaduras

| ID | Nome | Tipo | Slot | Arma (motor) | Nível mín. | Classes | Cai em | Quadros |
|---|---|---|---|---|---|---|---|---|
| `pilgrim_hood` | Capuz do Peregrino | Capuz | Capacete | — | 1 | Todas | 1.0 (4%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_pilgrim_hood_t1` `item_pilgrim_hood_t2` `item_pilgrim_hood_t3` `item_pilgrim_hood_l` |
| `blackiron_helm` | Elmo de Ferro Negro | Elmo | Capacete | — | 10 | Guerreiro | 1.2 (1,2%), 1.3 (5%), 1.4 (3%), 1.5 (3%), 1.6 (1,8%), 1.7 (1,8%), 1.8 (1,8%), 1.9 (1,2%) | `item_blackiron_helm_t1` `item_blackiron_helm_t2` `item_blackiron_helm_t3` `item_blackiron_helm_l` |
| `ritual_circlet` | Diadema Ritual | Diadema | Capacete | — | 16 | Mago, Curandeiro | 1.4 (1,2%), 1.5 (5%), 1.6 (3%), 1.7 (3%), 1.8 (1,8%), 1.9 (1,8%) | `item_ritual_circlet_t1` `item_ritual_circlet_t2` `item_ritual_circlet_t3` `item_ritual_circlet_l` |
| `ashen_mail` | Cota Cinzenta | Armadura média (cota) | Peitoral | — | 1 | Todas | 1.0 (3%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_ashen_mail_t1` `item_ashen_mail_t2` `item_ashen_mail_t3` `item_ashen_mail_l` |
| `hunter_leather` | Gibão de Couro | Armadura leve | Peitoral | — | 7 | Guerreiro, Arqueiro | 1.1 (1,2%), 1.2 (5%), 1.3 (3%), 1.4 (3%), 1.5 (1,8%), 1.6 (1,8%), 1.7 (1,8%), 1.8 (1,2%), 1.9 (1,2%) | `item_hunter_leather_t1` `item_hunter_leather_t2` `item_hunter_leather_t3` `item_hunter_leather_l` |
| `cultist_robe` | Veste do Culto | Veste mágica | Peitoral | — | 13 | Mago, Curandeiro | 1.3 (1,2%), 1.4 (5%), 1.5 (3%), 1.6 (3%), 1.7 (1,8%), 1.8 (1,8%), 1.9 (1,8%) | `item_cultist_robe_t1` `item_cultist_robe_t2` `item_cultist_robe_t3` `item_cultist_robe_l` |
| `crypt_plate` | Couraça da Cripta | Armadura pesada | Peitoral | — | 19 | Guerreiro | 1.5 (1,2%), 1.6 (5%), 1.7 (3%), 1.8 (3%), 1.9 (1,8%) | `item_crypt_plate_t1` `item_crypt_plate_t2` `item_crypt_plate_t3` `item_crypt_plate_l` |
| `grave_gloves` | Luvas do Coveiro | Luvas | Luvas | — | 1 | Todas | 1.0 (3%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_grave_gloves_t1` `item_grave_gloves_t2` `item_grave_gloves_t3` `item_grave_gloves_l` |
| `profane_gauntlets` | Manoplas Profanas | Manoplas | Luvas | — | 22 | Guerreiro, Arqueiro | 1.6 (1,2%), 1.7 (5%), 1.8 (3%), 1.9 (3%) | `item_profane_gauntlets_t1` `item_profane_gauntlets_t2` `item_profane_gauntlets_t3` `item_profane_gauntlets_l` |
| `pilgrim_leggings` | Calças do Peregrino | Calças | Calças | — | 1 | Todas | 1.0 (2,5%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_pilgrim_leggings_t1` `item_pilgrim_leggings_t2` `item_pilgrim_leggings_t3` `item_pilgrim_leggings_l` |
| `wanderer_boots` | Botas Errantes | Botas | Botas | — | 1 | Todas | 1.0 (3%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_wanderer_boots_t1` `item_wanderer_boots_t2` `item_wanderer_boots_t3` `item_wanderer_boots_l` |

## Acessórios

| ID | Nome | Tipo | Slot | Arma (motor) | Nível mín. | Classes | Cai em | Quadros |
|---|---|---|---|---|---|---|---|---|
| `crimson_charm` | Amuleto Carmesim | Amuleto | Colar | — | 1 | Todas | 1.0 (1,5%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_crimson_charm_t1` `item_crimson_charm_t2` `item_crimson_charm_t3` `item_crimson_charm_l` |
| `bone_talisman` | Talismã de Osso | Talismã | Colar | — | 10 | Todas | 1.2 (1,2%), 1.3 (5%), 1.4 (3%), 1.5 (3%), 1.6 (1,8%), 1.7 (1,8%), 1.8 (1,8%), 1.9 (1,2%) | `item_bone_talisman_t1` `item_bone_talisman_t2` `item_bone_talisman_t3` `item_bone_talisman_l` |
| `soul_ring` | Anel da Alma Partida | Anel | Anel I | — | 1 | Todas | 1.0 (1,5%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_soul_ring_t1` `item_soul_ring_t2` `item_soul_ring_t3` `item_soul_ring_l` |
| `silver_ring` | Anel de Prata Fosca | Anel | Anel II | — | 1 | Todas | 1.0 (1,5%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_silver_ring_t1` `item_silver_ring_t2` `item_silver_ring_t3` `item_silver_ring_l` |
| `ember_relic` | Relicário de Brasa | Relíquia | Artefato | — | 1 | Todas | 1.0 (1,5%), 1.1 (3%), 1.2 (3%), 1.3 (1,8%), 1.4 (1,8%), 1.5 (1,8%), 1.6 (1,2%), 1.7 (1,2%), 1.8 (1,2%), 1.9 (1,2%) | `item_ember_relic_t1` `item_ember_relic_t2` `item_ember_relic_t3` `item_ember_relic_l` |
| `chaos_crystal` | Cristal do Caos | Cristal | Artefato | — | 25 | Todas | 1.7 (1,2%), 1.8 (1,2%), 1.9 (5%) | `item_chaos_crystal_t1` `item_chaos_crystal_t2` `item_chaos_crystal_t3` `item_chaos_crystal_l` |

## Materiais

| ID | Nome | Estágios onde cai | Quadro |
|---|---|---|---|
| `cinza_profana` | Cinza Profana | 1.0 | `mat_cinza_profana` |
| `osso_rachado` | Osso Rachado | 1.0, 1.3 | `mat_osso_rachado` |
| `seiva_negra` | Seiva Negra | 1.1 | `mat_seiva_negra` |
| `casca_retorcida` | casca_retorcida | 1.1 | `mat_casca_retorcida` |
| `pano_funebre` | pano_funebre | 1.2 | `mat_pano_funebre` |
| `pena_agourenta` | pena_agourenta | 1.2 | `mat_pena_agourenta` |
| `po_de_tumba` | po_de_tumba | 1.3 | `mat_po_de_tumba` |
| `trapo_pestilento` | trapo_pestilento | 1.4 | `mat_trapo_pestilento` |
| `palha_maldita` | palha_maldita | 1.4 | `mat_palha_maldita` |
| `cristal_carmesim` | cristal_carmesim | 1.5 | `mat_cristal_carmesim` |
| `sangue_coagulado` | sangue_coagulado | 1.5 | `mat_sangue_coagulado` |
| `cera_funeraria` | cera_funeraria | 1.6 | `mat_cera_funeraria` |
| `elo_partido` | elo_partido | 1.6 | `mat_elo_partido` |
| `aco_profano` | aco_profano | 1.7 | `mat_aco_profano` |
| `insignia_profana` | insignia_profana | 1.7 | `mat_insignia_profana` |
| `fragmento_abissal` | fragmento_abissal | 1.8 | `mat_fragmento_abissal` |
| `essencia_vazia` | essencia_vazia | 1.8 | `mat_essencia_vazia` |
| `brasa_do_trono` | brasa_do_trono | 1.9 | `mat_brasa_do_trono` |
| `estilhaco_coroa` | estilhaco_coroa | 1.9 | `mat_estilhaco_coroa` |

## Silhuetas dos slots vazios

Cada slot vazio mostra `sil_<slot>`, o contorno do desenho inicial da base típica do slot, em cinza-escuro. Um slot com silhueta está **vazio** (nenhum item equipado); não é falha de carregamento.

