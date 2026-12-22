# Requisitos visuais obrigatórios — SOULBAR

Estes requisitos foram definidos pelo dono do projeto e valem para **todas as fases**. Uma mudança que quebre qualquer um deles não deve ser aceita, mesmo que os testes passem. A apresentação na área de trabalho é a prioridade absoluta do projeto.

Referência aprovada: v0.0.1, capturas em [`screenshots/`](screenshots/).

![Área de Descanso aprovada](screenshots/01-area-de-descanso.png)

## 1. Transparência

1. A janela não tem borda, barra de título nem sombra do sistema.
2. O fundo é **verdadeiramente transparente**: a área de trabalho e as outras janelas aparecem entre árvores e personagens.
3. É proibido simular transparência com imagem, captura ou cópia do papel de parede.
4. Não pode haver fundo retangular opaco em nenhum cenário. O céu é sempre vazio, inclusive nos mundos de combate.
5. Não criar fundo panorâmico preenchendo a faixa.
6. A janela só aparece depois do primeiro quadro desenhado, sem clarão branco ao abrir.

## 2. Passagem de cliques

1. Cliques em pixels transparentes chegam ao programa que está atrás.
2. Pixels de sprite e elementos de interface recebem o clique normalmente.
3. A área vazia reservada aos menus também deixa os cliques passarem.
4. O jogo nunca pode atrapalhar o uso normal do computador.

Todo elemento de interface clicável precisa do atributo `data-solid`, próprio ou de um ancestral.

## 3. Proporção e dimensões

| Item | Valor |
|---|---|
| Proporção da faixa do jogo | **3:1, obrigatória** |
| Resolução lógica | **570 × 190 px** |
| Tamanho aproximado | 15 × 5 cm em escala 1× |
| Escala | 0,75× a 3×, sempre mantendo 3:1 |
| Área de menus acima da faixa | 250 px lógicos, transparente |

1. Todos os cenários (descanso, combate e mundos futuros) usam exatamente a mesma faixa. Nada pode ser desenhado contando com espaço fora dela.
2. A janela nativa é mais alta que a faixa por causa da área de menus. A regra 3:1 vale para a **faixa do jogo**, não para a janela inteira.

As constantes ficam em `src/desktop/layout.ts`.

## 4. Posição

1. Posição inicial: canto inferior direito, imediatamente acima da barra de tarefas.
2. Respeitar o DPI e a área útil de cada monitor.
3. O jogador pode arrastar, mudar a escala, escolher o monitor, ligar ou desligar "sempre no topo", minimizar e ocultar por um tempo.

## 5. Chão e menus

1. O chão fica fixo: não oscila na vertical nem muda de lugar.
2. Os menus abrem **acima** da faixa e voltam ao formato compacto ao fechar.
3. Abrir ou fechar menus não redimensiona a janela nem desloca o chão.
4. Os menus são **painéis** com título, ícone e botão de fechar. Podem ser arrastados e ficar abertos ao mesmo tempo (Inventário, Personagem e Habilidades lado a lado quando cabem). Clicar num painel o traz para a frente. Nenhum painel sai da janela de 570×440, e todo painel tem `data-solid`.
5. Barra principal, nesta ordem: Mundo, Personagem, Inventário, Habilidades, Talentos e Configurações, seguidos de Builds e Party. Ícones pequenos com dica em pt-BR. A barra não aumenta a altura da faixa.
6. Visual dos painéis: base preta e carvão, destaques carmesim, texto branco e prata, moldura gótica discreta em pixel art e textura sutil de pedra. Sem cantos arredondados nem cartões de painel administrativo. Seleção com destaque estático; só a abertura do painel e das dicas tem animação curta.

## 6. Pixel art

1. Arte original. Não reproduzir personagens, mapas, interfaces ou artes de jogos existentes.
2. Identidade principal: preto, vermelho carmesim, branco, prata e tons de cinza.
3. Pixels nítidos: filtro `nearest`, sem antialiasing, sem borrar nem suavizar sprites.
4. Escala coerente entre personagens, monstros e cenário.
5. Proibido: placeholders, formas geométricas no lugar de personagens ou inimigos, emojis no lugar de sprites, imagem estática fingindo gameplay, interface com cara de dashboard genérico.
6. Assets de terceiros só com licença compatível e registro em [`ASSET_LICENSES.md`](../ASSET_LICENSES.md).

## 7. Animações dos personagens

As quatro classes (Guerreiro, Mago, Arqueiro e Healer) são visualmente distintas e cada uma tem as 9 animações: `idle`, `walk`, `run`, `attack`, `cast`, `defend`, `hurt`, `death` e `rest`. Uma classe nova precisa do conjunto completo.

## 8. Área de Descanso

1. Tema japonês: cerejeiras, pétalas caindo, portal torii, lanternas de pedra, grama, flores e pequenas decorações.
2. Personagens descansando e caminhando, com animações ambientais suaves.
3. Céu totalmente transparente e mesma faixa 3:1 dos cenários de combate.
4. Não há combate nesta área.
5. Botões compactos: Personagem, Inventário, Talentos, Habilidades, Builds, Party, Mundos e Configurações.

## 9. Mundos de combate

1. **Mundo do Caos** (1.0 a 1.9): dark fantasy original em vermelho, preto, branco e cinza.
2. O mundo que começa no 2.0 terá outra direção artística. Não repetir a mesma estética em todos os mundos.
3. Personagens não ficam sobrepostos durante o combate; há linhas de frente, meio e retaguarda.

## Como conferir

| Requisito | Verificação |
|---|---|
| Proporção, escala e conversões | `tests/layout.test.ts` |
| Decisão de passagem de cliques | `tests/clickThrough.test.ts` |
| Passagem de cliques na janela real | `.\scripts\test.ps1 -Native -WithHud` |
| 9 animações por classe, cenas em 570×190, elementos do descanso | `tests/content.test.ts` |
| Transparência, nitidez e chão fixo | Olhar a janela nativa e comparar com `docs/screenshots/` |

O navegador (`dev.ps1 -Web`) apenas imita uma área de trabalho e **não serve** para validar transparência nem passagem de cliques.

## Limitação conhecida da v0.0.1

Em DPI fracionário (125%, por exemplo), os textos pequenos da interface ficam levemente suavizados, porque usam fonte vetorial. Os sprites continuam nítidos.
