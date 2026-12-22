# ROADMAP — SOULBAR

> A Fase 1 foi aprovada. Cada fase seguinte só começa com pedido explícito do dono do projeto.

## Fase 1 — v0.0.1 · Fundação (concluída e aprovada)

- [x] Projeto Tauri 2 + Vite + React + PixiJS + TypeScript + Rust
- [x] Janela realmente transparente, sem borda, 3:1, canto inferior direito acima da barra de tarefas, ciente de DPI
- [x] Click-through por pixel (validado na janela nativa)
- [x] Arrastar, escala (0,75×–3×), monitor, sempre no topo, minimizar para a bandeja, ocultar temporariamente, reposicionar
- [x] Área de Descanso japonesa animada
- [x] Sprites originais das 4 classes com 9 animações cada; 4 monstros (incluindo o chefe)
- [x] Seleção de classe permanente
- [x] Menus expansíveis (8)
- [x] Configurações básicas
- [x] Save local SQLite com backups e recuperação
- [x] Prévia do estágio 1.0 e demo de combate jogável
- [x] Editor de cenas com o limite 570×190
- [x] Testes de infraestrutura, documentação e scripts

## Fase 2 — v0.0.2 · Combate, progressão, habilidades e equipamentos (aprovada)

- [x] Combate em tempo real com alcance, fileiras, efeitos elementais, elites e chefe com golpes próprios
- [x] 39 habilidades para as quatro classes, com barra manual e regras automáticas por contexto
- [x] Equipamentos com afixos, comparação, favoritos e bônus sobre atributos e habilidades
- [x] Presets com equipamento, habilidades ativas, prioridades e referência à distribuição de talentos
- [x] Avanço, coleta, retorno ao descanso e desbloqueio de etapas
- [x] Migração de saves v0.0.1 com cópia independente e recuperação
- [x] Redução de trabalho por quadro e ajustes de legibilidade na escala da janela
- [x] Loot automático para a mochila cheia
- [x] Aprovação do proprietário após revisão da v0.0.2
- [ ] Fonte bitmap própria e ícones individuais adicionais, sujeitos à aprovação artística

## Fase 3 — v0.0.3 · Talentos, especializações, maestrias e aprimoramentos (em revisão)

- [x] Árvore geral com 240 talentos (168 menores, 48 intermediários, 24 principais) em 8 categorias, com efeitos reais
- [x] Árvore visual em PixiJS num painel expansível: zoom, arraste, busca, filtros, dicas, caminho e estados
- [x] Regras de distribuição, planejamento do caminho e redistribuição paga na Área de Descanso
- [x] Árvores de classe com 6 especializações por classe, reconhecidas pelo investimento, com builds híbridas
- [x] Três caminhos de aprimoramento para cada uma das 39 habilidades, com comparação original/atual/após
- [x] Maestrias de arma e de habilidade com efeito, por uso válido
- [x] Núcleo de Alma com facetas, selos, marcos e conquistas
- [x] Builds com talentos, árvore, aprimoramentos e especialização
- [x] Simulação de balanceamento de 8 arquétipos e tetos contra quebra de balanceamento
- [x] Migração de saves v0.0.1/v0.0.2 para v3 com devolução de pontos e cópia anterior
- [x] Combate vivo: jornada com parallax, encontros, ondas configuráveis, aviso de chefe, efeitos complementares e formação para até 4 jogadores
- [x] Interfaces e HUDs: gerenciador de painéis, mapa do Mundo do Caos, inventário em grade com venda e proteção, personagem com equipamento e ficha por categoria, habilidades com automação e barra principal reordenada
- [x] Biblioteca visual de equipamentos: 80 ícones (20 bases × 4 estágios) e 3 materiais, catálogo, galeria e estudo de paper doll
- [ ] Aprovação do proprietário após revisão da v0.0.3
- [ ] Companheiros animais do Caçador (o espaço está reservado; previstos para uma fase futura)

## Fase 4 — v0.0.4 · Mundo do Caos até 1.9 (em revisão)

- [x] Estágios 1.1 a 1.9 liberados, com nomes, níveis recomendados e cenários preservados
- [x] 30 espécies comuns (27 novas) com habilidades próprias e duas variantes de elite cada
- [x] 10 chefes distintos, um por estágio, quatro deles com invocação
- [x] Sprites originais no atlas do bestiário, separado do atlas protegido
- [x] 20 famílias de equipamento para as quatro classes (níveis 4 a 25), com 80 ícones novos
- [x] 16 materiais novos com nome, origem e ícone
- [x] Ondas, drops e materiais próprios por estágio
- [x] Avanço automático que retoma sozinho depois do recuo
- [x] Simulação por estágio e relatório de balanceamento
- [ ] Aprovação do proprietário após revisão da v0.0.4

## Mundo 2 (fase futura, não iniciada)

- Desbloqueio do 2.0, com outra direção artística

## Fase 5 — Multiplayer e centro social

- Servidor autoritativo e progressão individual
- Parties de até 4 jogadores, formadas na Área de Descanso
- Convites, amigos, chat e guildas

## Fase 6 — Conteúdos avançados

- Crafting, ferreiro, desmontagem e mercado
- Bestiário, grimório, profissões, missões, eventos e vestiário
- Torre infinita e chefes mundiais com até 12 jogadores
- Editor administrativo
