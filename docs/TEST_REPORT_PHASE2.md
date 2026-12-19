# Relatório de testes — SOULBAR v0.0.2

## Execução em 19/12/2026

Comparação com a tag anotada `v0.0.1`, cujo commit é `4ed1a0b2c80c08ea70f08e8d06c7809e4c437bf9`. As duas versões foram executadas no mesmo ambiente Windows, com Node.js 26.14.0, Vitest 5.1.2 e Rust 1.100.1 (MSVC).

| Verificação | v0.0.1 | v0.0.2 |
|---|---:|---:|
| TypeScript estrito | Passou | Passou |
| Vitest | 59/59 | 91/91 |
| Rust | 9/9 | 9/9 |
| Build web de produção | Passou | Passou |
| Compilação do executável Windows de teste | Passou | Passou |
| Início da janela Tauri neste ambiente | Acesso negado | Acesso negado |

`scripts/test.ps1` executa TypeScript, Vitest e Rust. `npm run build:web` verifica o bundle de produção. Os executáveis de teste foram compilados com o protocolo de produção e identificadores de teste para isolar os perfis de dados. A falha ocorreu na inicialização do Tauri, antes de a janela aparecer. Transparência, click-through, posição do chão em pixels físicos, drag, tray e escala nativa ficam pendentes de reteste em uma sessão Windows funcional. As verificações de layout e click-through em TypeScript passaram. Os resultados nativos da Fase 1 continuam disponíveis em [TEST_REPORT.md](TEST_REPORT.md).

## Cobertura

- **Combate** · determinismo, fileiras, orientação, alcance no disparo e no impacto, projéteis, atributos inválidos, dano físico e mágico, resistências, crítico, bloqueio, esquiva, cura, reserva de mana, recargas, prioridades por contexto, elite e chefe. As quatro classes vencem a etapa 1.0 nos testes.
- **Equipamento e builds** · geração determinística, afixos, raridades, bônus, requisitos, dois anéis, equipar e desequipar, favoritos, inventário cheio, comparação e troca de preset sem duplicar peças nem recuperar recursos de combate.
- **Caçadas e progressão** · sequência com estágios sintéticos, coleta, recuo, fim após chefe e avanço que muda para coleta quando chega à última etapa disponível. XP, ouro, materiais, maestrias e marcos de Alma exercitados pela sessão.
- **Saves** · teste com [envelope gerado pelo código v0.0.1](../tests/fixtures/save-v0.0.1.json), com classe, equipamento, inventário, preset, itens acumuláveis, progresso e preferências. Além da ida e volta v2, os testes simularam falha ao gravar o backup, corrupção e recuperação após a rotação do original. A migração foi validada na camada de persistência TypeScript. A abertura do SQLite da versão antiga pela janela Tauri permanece pendente.
- **Arte** · os SHA-256 dos 49 arquivos de atlas, cenas, ícones, capturas aprovadas, prévias e gerador foram registrados antes do trabalho e comparados no fim. Todos coincidem com a v0.0.1. Consulte o [manifesto SHA-256](ASSET_INTEGRITY_V0.0.1.sha256).
- **Interface no navegador** · teste do bundle de produção com Chrome headless e DPR 1,25. Passaram seleção de Healer, edição de uma prioridade por contexto, comparação e equipamento de um anel, proteção de favorito, gravação de preset, seleção do retorno ao vencer e conjuração manual com início de recarga. Os controles do HUD estavam sob `data-solid`. A faixa manteve 570 × 190 px ao abrir e fechar menus e ao iniciar a caçada. O navegador não exercita a passagem de cliques do Windows.

## Desempenho

### Janela e interface no navegador

Chrome headless, renderização por software, janela virtual de 850 × 650, escala 1×, 30 FPS configurados e Guerreiro na Área de Descanso. Em cada uma de três execuções por versão, foram emitidas 40 notificações de sessão em intervalos de 50 ms, sem mudar configurações. O DevTools contou as chamadas da função do componente da janela via cobertura de código e registrou os tempos do renderer. A ordem alternou entre versões.

| Métrica por execução | v0.0.1 | v0.0.2 |
|---|---:|---:|
| Renderizações do componente da janela reagindo às 40 notificações | 40 | 0 |
| Tempo de script, mediana | 34,54 ms | 32,57 ms |
| Tempo de tarefas do renderer, mediana | 191,12 ms | 189,35 ms |

Os 40 commits React continuaram ocorrendo nos componentes inscritos nos dados de jogo. A redução comprovada foi no trabalho do componente da janela. As diferenças de tempo têm amplitude comparável entre as três execuções e não estabelecem uma melhora de CPU total ou memória. O Pixi limita a renderização pelo FPS, pausa quando oculto e reutiliza estruturas na verificação de máscara. A sonda Rust mantém a cadência de 16 ms dentro da janela e 80 ms fora, com eventos somente quando o ponteiro muda de posição ou entra ou sai.

### Simulação em Node.js

Passos fixos de 50 ms, duas rodadas de aquecimento e sete rodadas medidas por cenário. No descanso, cada rodada executa 10 milhões de passos com quatro atores. No combate, cada rodada executa 50.000 passos por classe no estágio 1.0 em coleta, no nível 6, com sementes 100–103. O motor mantém a mesma sequência de resultados entre rodadas da mesma versão.

| Cenário | v0.0.1 · tempo de parede mediano | v0.0.2 · tempo de parede mediano | v0.0.1 → v0.0.2 · CPU do processo mediana |
|---|---:|---:|---:|
| Descanso | 195,22 ms | 191,05 ms | 187 → 203 ms |
| Combate | 272,75 ms | 541,47 ms | 406 → 954 ms |

No descanso, os intervalos de tempo de parede se sobrepõem (190,94–200,57 ms e 186,58–237,86 ms). No combate, a ampliação das regras e dos efeitos aumenta o custo da simulação de **1,36 para 2,71 µs por passo** neste cenário. A medição abrange o motor TypeScript e exclui a renderização. O valor histórico de aproximadamente 211 MB privados e 3,4% de CPU total foi medido na seleção de classe da v0.0.1 no Windows. A falha de abertura do Tauri impediu repetir esse ensaio com o WebView2 e confirmar uma diferença de CPU ou RAM nativas.

## Limitações e itens para revisão

- A árvore completa de aprimoramentos, as especializações e os bônus de maestria e Alma seguem no escopo da Fase 3. As etapas 1.1–1.9 estão reservadas para a Fase 4.
- As habilidades usam sprites e efeitos do atlas aprovado. Ícones únicos de equipamento e uma fonte bitmap própria em tamanhos pequenos dependem de aprovação artística posterior.
- A barra exibe até seis habilidades ativas na janela. O jogador escolhe e ordena as habilidades no menu Habilidades.
- O instalador NSIS e os testes de longa duração em WebView2 ficam para validação nativa.
