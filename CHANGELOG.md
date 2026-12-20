# Histórico de versões

## v0.0.2 — Fase 2 (aprovada em 20/12/2026)

- Combate lateral com 39 habilidades, projéteis, escudos, efeitos elementais e controle de grupo. Elites têm características mecânicas próprias e o chefe ganhou ataques com preparação e recarga.
- Barra de habilidades manuais e automação configurável com regras de vida, número de alvos, tipo de alvo e reserva de mana.
- Equipamentos com afixos, comparação, favoritos, filtros e escolha do melhor item compatível. Presets guardam referências aos itens possuídos e as regras de combate.
- XP, ouro, materiais e recompensas por monstros comuns, elites e chefes. Maestria de arma, de habilidade, proficiência e Alma têm contadores independentes.
- Caçadas podem avançar, repetir para coletar ou retornar ao descanso após o chefe. Ao concluir o último estágio disponível, o modo de avanço passa para coleta.
- Atualizações de HUD e renderização com menor frequência de trabalho, incluindo pausa visual quando a janela fica oculta.
- Compatibilidade com saves v0.0.1, cópia independente antes de substituir o save antigo e recuperação via histórico.
- Correções de alcance, orientação, atualização de habilidades durante a caçada e perda de itens quando o inventário lotava.
- Loot automático para a mochila cheia, desligado por padrão: venda por raridade escolhida, substituição de itens inferiores e relatório do que foi vendido, descartado ou perdido. Itens equipados, protegidos ou usados em builds salvas nunca saem.
- Guerreiro: regeneração de mana de 0,6 para 1,5 por segundo. As habilidades novas consumiam a mana do Talho Carmesim e ele caía mais que na v0.0.1.
- Correções da auditoria no Windows:
  - saves migrados da v0.0.1 passam a usar as habilidades novas no combate automático. Antes elas eram aprendidas, mas ficavam sem regra;
  - os avisos de mochila cheia aparecem uma vez a cada vez que ela enche, em vez de a cada item perdido;
  - as linhas do Inventário deixaram de ser espremidas, o que cortava o nome e a raridade dos itens.

## v0.0.1 — Fase 1

- Janela Tauri transparente, Área de Descanso, quatro classes permanentes, estágio 1.0 e save local em SQLite.
