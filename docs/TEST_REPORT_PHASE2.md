# Relatório de testes — SOULBAR v0.0.2

## Auditoria nativa no Windows em 20/12/2026

Feita em clones separados, com identificadores de teste próprios e cópia de um save v0.0.1 real (Guerreiro nível 16, mochila 60/60). Windows 10 Pro 22H2, tela de 1920×1200 a 125% de DPI, 12 threads. Nesta seção, **0.0.2 original** é o commit `c56e322` e **0.0.2 corrigida** inclui as correções abaixo (commit `5a6fb30`). O loot automático e o ajuste do Guerreiro vieram depois e têm [seção própria](#loot-automático-e-guerreiro-em-20122026). A seção seguinte conserva o relatório original, feito sem janela nativa.

### Defeitos encontrados e corrigidos

| Defeito | Efeito medido | Correção |
|---|---|---|
| Saves migrados não recebiam regras para as habilidades novas | De 5 a 6 habilidades por classe eram aprendidas, mas nunca usadas pelo combate automático | `migrate()` cria as regras que faltam. Regras personalizadas são mantidas, na mesma ordem |
| Aviso de mochila cheia repetido a cada item perdido | De 333 a 413 avisos em 2 h simuladas | Um aviso por vez que a mochila enche |
| Linhas do Inventário espremidas | Nome do item equipado e raridade cortados | As linhas mantêm a altura e a lista rola. Nenhuma das 71 linhas cortada |

### Erro "Acesso negado" do Tauri

O defeito não está no SOULBAR. Na inicialização, o Tauri cria a pasta de dados do WebView2 em `%LOCALAPPDATA%\<identificador>` (`create_dir_all` em `tauri-2.13.1/src/manager/webview.rs:595`). O ensaio anterior rodou numa sandbox `workspace-write`, que só permite gravar na pasta de trabalho. Essa criação falha e o processo termina com `Failed to setup app: Acesso negado. (os error 5)`, em `app.rs:1573`.

O erro foi reproduzido com a mesma mensagem e a mesma linha executando o binário com integridade baixa, que também não pode gravar em `%LOCALAPPDATA%`. O mesmo binário, com permissões normais, abre. Para testar a janela nativa, execute o SOULBAR fora da sandbox.

### Resultados

| Verificação | Resultado |
|---|---|
| TypeScript, Vitest e Rust | Passaram: 93/93 e 9/9 na corrigida |
| 49 hashes visuais | 49/49 iguais à v0.0.1 |
| Transparência | Passou, com capturas reais sobre outras janelas |
| Passagem de cliques (0.0.2 original) | 1.658 de 1.662 pontos, em 10 situações: descanso, oito menus e combate. Os 4 divergentes ficam na altura dos personagens, que se movem entre o cálculo e a leitura. Nos 3 do descanso e dos menus, a releitura deu resultado diferente. O do combate não foi relido |
| Passagem de cliques (0.0.2 corrigida) | 1.652 de 1.657 pontos nas mesmas 10 situações. Dois divergentes são da altura dos personagens e três são descritos abaixo |
| Proporção 3:1 e posição | Base e borda direita fixas nas escalas de 0,75× a 3×. Arredondamento de até 1 px em 0,75× e 1,25× |
| Arraste, reposicionar, sempre no topo e mostrar na barra de tarefas | Passaram |
| Ocultar por tempo | A janela voltou sozinha depois de 1 min |
| Oito menus | Abrem acima da faixa, sem mover o chão |
| Quatro classes | Seleção, caçada e chefe na janela nativa, sem erros de console |
| 39 habilidades | 39/39 disparam, consomem mana, entram em recarga e têm efeito (simulação) |
| Equipamentos e presets | Equipar, melhor conjunto, atributos e troca de preset sem perder nem duplicar itens |
| Caçadas | 2 h simuladas por classe com três sementes: sem travas nem valores inválidos |
| Save e migração em SQLite | Progresso preservado, cópia `main:pre-migration-v1` gravada e estado igual ao reabrir |

### Ocorrência isolada, sem causa confirmada

Em uma abertura da 0.0.2 corrigida, durante uma compilação, três pontos da copa da cerejeira deixaram o clique passar por cerca de 0,6 s cada. Os pontos seguintes responderam normalmente. Não se repetiu em 15 aberturas posteriores (10 da corrigida e 5 da v0.0.1) com o computador livre, sob carga artificial e durante outra compilação. Nessas 15, o único ponto divergente foi o de um personagem que anda, nas duas versões. Vale observar no uso diário.

### Desempenho nas mesmas condições

Executáveis de release, mesmo save, escala 1×, 30 FPS, sem uso do computador durante a amostra. Soma do processo do jogo e do WebView2. CPU em porcentagem de um núcleo, uma entrada por rodada.

| Cenário | Métrica | v0.0.1 | 0.0.2 original | 0.0.2 corrigida |
|---|---|---:|---:|---:|
| Descanso | CPU | 10,0 · 8,3 | 9,3 · 8,1 | 8,4 · 8,9 |
| Descanso | RAM privada (MB) | 181 · 191 | 191 · 190 | 185 · 196 |
| Caçada | CPU | 9,7 · 8,4 · 10,9 | 10,1 · 8,9 · 10,9 | 9,8 · 9,4 · 8,9 |
| Caçada | RAM privada (MB) | 207 · 203 · 203 | 211 · 212 · 212 | 206 · 209 · 211 |
| Seleção de classe | CPU | 9,3 · 9,2 · 9,3 | 9,8 · 8,4 · 9,3 | 9,1 · 9,4 · 9,3 |
| Seleção de classe | RAM privada (MB) | 209 · 206 · 200 | 206 · 212 · 207 | 204 · 208 · 208 |

A GPU ficou entre 1% e 3% em todas as versões. As diferenças de CPU são menores que a variação entre rodadas: não há melhora nem piora mensurável. A 0.0.2 usa alguns MB a mais de RAM na caçada. Uma rodada de descanso foi descartada porque houve uso do mouse durante a medição.

### Uso prolongado

45 min reais, com a v0.0.1 e a 0.0.2 corrigida abertas ao mesmo tempo, ambas em caçada. Do minuto 21 ao 31 as janelas ficaram ocultas.

| | v0.0.1 | 0.0.2 corrigida |
|---|---:|---:|
| RAM privada no minuto 1 e no 45 | 202 → 208 MB | 204 → 212 MB |
| Heap JavaScript | 7,0 → 7,7 MB | 7,2 → 8,2 MB |
| Ritmo da simulação (1 = tempo real) | 0,999–1,001 | 0,999–1,001 |
| Erros | 0 | 0 |

### Pontos para decisão de design

- **Habilidades em área com condição de 3 inimigos** (Meteoro, Chuva de Flechas, Julgamento e outras) não disparam sozinhas no estágio 1.0, porque as ondas raramente juntam três alvos. Já era assim com as três citadas na v0.0.1.
- Na barra de combate, os nomes longos aparecem cortados. O nome completo fica na dica do botão.

### Não testado

Windows 11, mais de um monitor, outros DPIs, barra de tarefas em outra posição ou com ocultação automática, itens do menu da bandeja e execução do instalador.

## Loot automático e Guerreiro, em 20/12/2026

### Loot automático

| Verificação | Resultado |
|---|---|
| Testes automatizados | 12 testes em `tests/auto-loot.test.ts` |
| Simulação: 4 classes × 4 combinações de regras × 6 h (96 h) | Nenhuma violação: no máximo um item sai por achado e só com a mochila cheia, nunca por um achado de raridade menor; favoritos, equipados e itens de builds preservados; ouro recebido igual ao do relatório |
| Janela nativa, cópia de um save v0.0.1 (nível 16, mochila 60/60) | Regras vazias na migração. Com Comum, Incomum e substituição ligados, 1 h simulada dentro do jogo: 258 vendidos (+1.972 de ouro), 17 descartados e 8 perdidos, todos raros com outros iguais ou melhores na mochila. Item protegido e equipamento intactos; regras e relatório iguais ao reabrir |
| Passagem de cliques | Painel de loot 169/170, descanso 158/159, Inventário 164/164, combate 169/169. O ponto divergente é o do personagem que anda |

Com só a venda ligada, a mochila acaba cheia de raridades não escolhidas e até um épico pode ser perdido. Ligar também a substituição evita isso.

### Guerreiro

As habilidades foram de 4 para 10 sem mudar a regeneração de mana. O Guerreiro passava 84% do tempo sem mana para o Talho Carmesim (66% na v0.0.1) e o usava 37% menos. O golpe pesado do novo chefe somava cerca de 3 quedas em 2 h. A correção muda um número: regeneração de mana de 0,6 para 1,5 por segundo. Mudar a ordem das regras ou o custo da Investida quase não teve efeito.

Médias de 16 sementes que não foram usadas na escolha do valor, 2 h simuladas cada:

| Perfil | Métrica | v0.0.1 | 0.0.2 antes | 0.0.2 ajustada |
|---|---|---:|---:|---:|
| Sem gastar pontos nem equipar | Quedas | 12,2 | 16,4 | 7,6 |
| | Minutos até o nível 10 | 22,6 | 25,3 | 23,0 |
| Com atributos distribuídos | Quedas | 3,5 | 5,4 | 2,6 |
| | Minutos até o nível 10 | 18,9 | 21,5 | 19,2 |
| Com atributos e equipamento | Quedas | não medido | 2,2 | 1,4 |

O golpe pesado do chefe não mudou. O ajuste não altera as outras classes, e `tests/balance.test.ts` acompanha esses limites.

### Encerramento da v0.0.1

Uma v0.0.1 aberta em modo de desenvolvimento (`tauri dev`) fechou durante a auditoria. Não foi falha do jogo: o Windows não registrou erro, não há arquivo de crash do WebView2 e o processo foi interrompido de fora, por volta de 01:11. Ao sair pelo menu o jogo sempre grava o save, e dessa vez ele não foi gravado. Reproduzidos na v0.0.1 de teste, os dois casos deixam exatamente essas marcas. Em modo de desenvolvimento o jogo depende do terminal que o abriu e fecha junto com ele; o executável gerado pelo build não depende.

## Relatório original, em 19/12/2026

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
