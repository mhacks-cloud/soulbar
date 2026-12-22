# Relatório de balanceamento — Fase 4 (Mundo do Caos 1.0–1.9)

Simulação reproduzível, sem janela: `npx tsx tools/balance/simulate.ts --mundo --escrever` (30 min por rodada, sementes 11 e 22). Cada estágio roda no nível recomendado e 3 níveis acima, com a base de cada classe (sem investir) e os oito arquétipos investidos, usando equipamento comum do nível, como no relatório da Fase 3. A tabela completa (cada build, quedas, quedas durante o chefe, chefes por hora, tempo do chefe, abates e XP) está em [balance/world1-table.md](balance/world1-table.md). A versão rápida (`--quick`, 10 min) leva cerca de 25 s.

## Resumo por estágio

Valores por hora de caçada. "Investidas" são os oito arquétipos da Fase 3; "sem investir" é o pior caso, a base de uma classe sem talentos, árvore nem aprimoramentos.

| Estágio | Nível | Quedas/h (todas) | Investidas: média / máx. | Sem investir: máx. | Tempo do chefe |
|---|---:|---:|---:|---:|---:|
| 1.0 | 1 | 0,5 | 0,5 / 2 | 2 (Guerreiro) | 13,5 s |
| 1.1 | 4 | 0,3 | 0,2 / 2 | 2 (Guerreiro) | 15,0 s |
| 1.2 | 7 | 0,6 | 0,1 / 1 | 6 (Guerreiro) | 12,8 s |
| 1.3 | 10 | 2,1 | 1,4 / 8 | 12 (Guerreiro) | 11,8 s |
| 1.4 | 13 | 1,2 | 0,4 / 3 | 9 (Guerreiro) | 12,8 s |
| 1.5 | 16 | 4,1 | 2,2 / 5 | 18 (Guerreiro) | 14,0 s |
| 1.6 | 19 | 0,2 | 0,0 / 0 | 3 (Guerreiro) | 14,7 s |
| 1.7 | 22 | 3,8 | 1,6 / 8 | 16 (Guerreiro) | 14,5 s |
| 1.8 | 25 | 3,4 | 1,2 / 7 | 19 (Guerreiro) | 16,0 s |
| 1.9 | 28 | 3,0 | 0,6 / 4 | 19 (Guerreiro) | 19,7 s |

Três níveis acima do recomendado, as builds investidas ficam entre 0 e 1 queda por hora em todos os estágios. Os chefes levam de 10 a 20 s, e o Soberano do Caos é o mais longo.

## Leitura

- **A curva sobe sem degraus.** As quedas aumentam com o estágio, mas um personagem investido no nível recomendado cai no máximo 2,2 vezes por hora em média. Ganhar três níveis basta para estabilizar.
- **O Guerreiro sem investimento é o pior caso, como já era.** Na Fase 3 ele fazia 18 quedas por hora em 1.9 no nível 30, porque fica sem mana 41% do tempo. Agora faz 19 em 1.9 no nível 28. O Guerreiro defensivo, com os mesmos itens, fica em 0. O recuo automático cobre esse caso: depois de três quedas seguidas a caçada volta ao estágio anterior em coleta e retoma o avanço sozinha quando o herói sobe dois níveis (ou alcança o nível recomendado do estágio bloqueado).
- **Picos por região.** O 1.5 (projéteis de fogo do Diabrete e sangramento da Rainha Escarlate), o 1.7 (Cão Infernal e Senhor da Guerra) e o 1.8 (marcações do Olho do Abismo) são os mais exigentes, de propósito: são as regiões com mais dano à distância.

## Ajustes feitos durante a simulação

Na primeira rodada, as quedas das builds investidas passavam de 10 por hora em alguns estágios. Foram reduzidos:

- o reflexo de dano do Golem Carmesim (8%);
- o ataque e a queimadura do Diabrete Sanguíneo e do Cão Infernal;
- a marcação da Carpideira e do Olho do Abismo;
- o sangramento da Rainha Escarlate;
- a potência de Devastar (Demônio do Caos), da cura do Sacerdote do Culto e do hino do Arauto;
- em 1 ponto, o ataque do Soldado Profano, do Rastejador e do Olho do Abismo, do Demônio do Caos e do Arauto.

Nada no 1.0 mudou: o estágio, os quatro monstros originais e a tabela de drops são conferidos em `tests/world1.test.ts` contra o conteúdo aprovado.

## Efeito no relatório da Fase 3

A rodada padrão (`npm run balance`) usa os estágios 1.4 e 1.9, que agora têm conteúdo próprio, então [balance/phase3-table.md](balance/phase3-table.md) foi regenerada. No nível 15/1.4 as builds investidas ficam entre 0 e 1,3 quedas por hora (antes, 0), e o Guerreiro sem investimento passou de 0 para 5,3. O teste de equilíbrio do Guerreiro (`tests/balance.test.ts`, uma hora de caçada no 1.0) continua passando: o teste fixa o modo coleta, porque com o mundo aberto o avanço automático levaria o herói adiante.

## O que não foi medido

- Builds com equipamento raro ou épico (a simulação usa equipamento comum).
- Builds híbridas fora dos oito arquétipos.
- Tempo real de progressão do 1.0 ao 1.9 com drops aleatórios. A simulação mede cada estágio isoladamente.
