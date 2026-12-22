# Histórico de versões

## v0.0.3 — Fase 3 (em revisão)

- **Árvore geral com 240 talentos** em 8 categorias (ofensiva física 30, ofensiva mágica 30, defesa 35, suporte 25, experiência 30, economia 30, utilidade 30 e idle 30): 168 menores, 48 intermediários e 24 principais, ligados a um núcleo central. Todos têm efeito real no combate ou na economia. Lista completa em [docs/TALENTS.md](docs/TALENTS.md).
- **Árvore visual em PixiJS** num painel próprio, criada ao abrir e destruída ao fechar (não roda com o menu fechado): zoom, arraste, busca por nome ou atributo, filtros por categoria, dicas com requisitos e custo do caminho, destaque do caminho até o nó, Shift+clique para investir o caminho todo e modo expandido que cobre a janela sem mover o chão.
- **Regras de distribuição**: sem pontos negativos, sem nós desconectados, sem remover nós que sustentam outros, pares exclusivos. Investir em qualquer lugar; redistribuir só na Área de Descanso, pagando ouro e com confirmação. Pontos: 1 de talento por nível (+1 a cada 10 níveis) e 2 de habilidade por nível.
- **24 talentos principais** que mudam o jogo: conversões (defesa ou mana em ataque), reações elementais, mana e recargas ao derrotar, roubo de vida compartilhado, escudos de cura excedente, Égide de Mana, chefes e elites, ritmo de caçada e progresso offline.
- **Árvores de classe** com 6 especializações por classe (24 no total, 120 nós), sem subclasse: a especialização predominante e as builds híbridas são reconhecidas pelo investimento, concedem um selo e nunca trocam a classe. O Caçador já tem o espaço reservado para companheiros animais (sem efeito nesta versão). Veja [docs/SPECIALIZATIONS.md](docs/SPECIALIZATIONS.md).
- **Aprimoramentos das 39 habilidades**: três caminhos de três degraus cada (351 aprimoramentos), com ápices exclusivos e exigência de maestria. O menu mostra a habilidade original, a atual e a prévia do próximo nível. Veja [docs/SKILL_UPGRADES.md](docs/SKILL_UPGRADES.md).
- **Maestrias com efeito**: arma (dano, precisão e marcos nos níveis 10, 25 e 50, por arma) e habilidade (recarga, mana e potência), que sobem só com uso válido. Aba própria no menu de habilidades.
- **Núcleo de Alma**: cinco facetas permanentes com selos, alimentadas por marcos únicos e 39 conquistas, sem renascimento e sem duplicar recompensas. Veja [docs/MASTERY_AND_SOUL.md](docs/MASTERY_AND_SOUL.md).
- **Builds** guardam também talentos, árvore da classe, aprimoramentos e especialização. Na Área de Descanso a troca completa paga a redistribuição dos pontos removidos; em combate só mudam equipamento e prioridades.
- **Balanceamento** medido em simulação reproduzível de 8 arquétipos (`npm run balance`), com retorno decrescente do bônus de dano e tetos para cada efeito. Relatório: [docs/BALANCE_REPORT_PHASE3.md](docs/BALANCE_REPORT_PHASE3.md).
- **Saves v3**: saves v0.0.1 e v0.0.2 são migrados preservando personagem, nível, ouro, itens e maestrias; talentos da amostra antiga são devolvidos como pontos. Uma cópia `pre-migration` é gravada antes da primeira gravação na nova versão.
- **Combate vivo** (atualização visual e de dinâmica de combate, na mesma revisão da v0.0.3):
  - **Jornada com parallax**: o herói caminha entre as ondas e o cenário rola em camadas independentes (silhuetas distantes, estruturas intermediárias, objetos do caminho e terreno). A plataforma original fica fixa (o chão não oscila) e um padrão contínuo derivado dela rola por cima. Sem nenhum fundo opaco: as brechas continuam transparentes.
  - **Encontros**: os inimigos entram pela borda direita, fora da faixa visível, um a um ou em grupo, e o grupo para de caminhar ao avistá-los. Heróis param no alcance, atacam, voltam a andar depois da última morte e esperam quem ficou para trás.
  - **Transição entre ondas fluida**: o herói não dá meia-volta. Ele segue andando e a câmera o recentraliza com aceleração e frenagem suaves, sem patinar. A rolagem acelera e desacelera em cerca de 0,3 s, e as camadas rolam em passos de pixel físico (meio pixel do jogo em 125% de DPI).
  - **Ondas configuráveis por estágio** (`stages.json`): composição, intervalo de entrada, espaçamento, elite, variante **resistente** (mais vida, defesa e recompensa, nunca em chefes) e crescimento por dificuldade com teto.
  - **Aviso de chefe** original (faixa carmesim com o nome, antes de ele surgir), **título do estágio** ao entrar, **"Etapa concluída"** e uma transição maior ao **trocar de mundo**.
  - **Efeitos complementares**: rastro de lâmina nos golpes corpo a corpo, impacto, estrela de crítico, explosões tingidas por elemento, colunas sagradas, brilhos de cura, alma que sobe do monstro derrotado, poeira dos passos e recuo ao levar dano. Respeitam "efeitos reduzidos" e o limite de efeitos simultâneos.
  - **Variação por estágio** (`journey.json`): cada estágio de 1.0 a 1.9 tem sua combinação de camadas e partículas, e o 2.0 muda o tom. Os estágios 1.1+ continuam bloqueados até a Fase 4.
  - **Formação para até 4 jogadores** (`src/game/combat/formation.ts`): vagas por fileira sem sobreposição, sem companheiros controlados por IA.
  - Arte nova num atlas separado (`public/assets/journey.png`, gerado por `tools/journey/`, `npm run journey`). Sprites, animações, monstros e a Área de Descanso não mudaram (49 hashes conferidos).
- **Interfaces e HUDs** (atualização visual e funcional das interfaces, na mesma revisão da v0.0.3; jogabilidade, fórmulas e balanceamento sem mudança):
  - **Gerenciador de painéis**: cada menu vira um painel com título, ícone e botão de fechar, arrastável pelo título, com ordem de sobreposição (clicar traz para a frente) e sempre dentro da janela. Inventário, Personagem e Habilidades podem ficar abertos juntos; quando cabem, abrem lado a lado. Esc fecha o painel do topo. Os painéis abrem acima da faixa, sem mover o chão, e o combate automático continua com eles abertos. Fechar desmonta o painel.
  - **Mundo**: mapa ilustrado original do Mundo do Caos (1.0 a 1.9 e a entrada do 2.0, só indicada) com estado de cada nó (bloqueado, disponível, concluído, atual), chefe e progresso. O estágio escolhido mostra prévia com o cenário e os monstros reais, nível recomendado, monstros, ondas, chefe, elites, recompensas reais, condição de desbloqueio e melhor tempo (registrado a partir desta versão). Botões: Iniciar caçada, Coleta repetida, Avanço automático e Retornar ao descanso.
  - **Inventário em grade** (60 vagas, mesmas regras): ícone por base, cor da raridade, nível, marcas de protegido e equipado e ocupação. Filtros (Todos, Armas, Secundárias e escudos, Armaduras, Acessórios, Materiais), busca sem acento, ordenação por raridade, nível, categoria e valor, filtros de usáveis/protegidos/equipados. Venda individual e em massa com orçamento e confirmação; protegidos, equipados e peças de builds nunca são vendidos. Coleta automática no próprio painel. Dica completa: raridade, categoria, nível exigido, classes, atributos básicos, afixos, valor de venda e comparação com o equipado (verde melhora, vermelho piora). Não há consumíveis no jogo, então não há filtro inventado para eles.
  - **Personagem**: o sprite animado atual no centro, com os 11 slots reais ao redor (silhueta quando vazio, ícone e raridade quando cheio). Arrastar da mochila para o slot equipa, arrastar do slot para a mochila desequipa, duplo clique e botão direito também. Presets de equipamento (builds salvas) e "Melhores". **Ficha por categoria** (Geral, Combate, Defesa, Recursos, Progressão) com a origem de cada valor ao passar o mouse: base, talentos, árvore da classe, maestria, Alma, especialização, equipamento, conversões e limites, sem fórmula nova.
  - **Habilidades**: lista com ícones e filtros (disponíveis, bloqueadas, ofensivas, defensivas, suporte, equipadas), detalhes com dano ou cura estimados, alcance, área, custo de mana, recarga efetiva, efeitos e durações, requisitos e maestria, prévia animada com o sprite da classe, melhorias com comparação atual × próximo, árvore da classe e maestrias. **Combate automático** na mesma janela: barra equipada (arrastar para reordenar), regras de prioridade com arraste, ativação, condições, encontro (chefe ou comum), limite de vida ou de inimigos, mana mínima, alvo e presets (aplica só a automação de uma build).
  - **Barra principal** compacta na ordem Mundo, Personagem, Inventário, Habilidades, Talentos e Configurações, seguidos de Builds e Party, com dicas em pt-BR e marca do painel ativo. A altura da faixa não mudou.
  - A árvore de talentos (240 talentos, ligações, ícones, custos) não mudou; só passou a abrir como painel.
  - Arte nova num atlas separado (`public/assets/ui.png`, mapa `ui-map.png` e molduras), gerado por `tools/ui/` (`npm run ui`). Sprites, animações, monstros e a Área de Descanso não mudaram (49 hashes conferidos).
- Novos ícones de talentos e habilidades num atlas separado (`public/assets/icons-p3.png`, gerado por `tools/icons/`). O atlas, os sprites e o gerador de sprites da v0.0.2 não mudaram (49 hashes conferidos).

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
