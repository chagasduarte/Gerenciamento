# Direção C · Painel de bordo

Cockpit de dados: escuro quase preto, denso, técnico e preciso. Mais informação por tela, sem enfeite.
Aplicada em todas as telas do app (painel, Lançamentos, Cartões, Relatórios, Planejamento, Empréstimos, Objetivos, Contas, Categorias, Dicas, Perfil, Login e Cadastro), no menu, nos diálogos compartilhados e no chatbot do Assistente.
Tokens em `src/styles/tokens.css`.

## Cores (só tema escuro; não há versão clara)

| Token | Valor | Função | Contraste medido |
|---|---|---|---|
| `--color-bg` | `#07090c` | fundo | |
| `--color-surface` | `#0d1218` | cartões e campos | |
| `--color-raised` | `#131b24` | item ativo | |
| `--color-line` | `#1c2630` | divisórias decorativas | não transmite informação |
| `--color-line-strong` | `#56697c` | borda de controles | 3,52 no fundo; 3,32 na superfície |
| `--color-track` | `#1c2630` | segmentos vazios | turquesa 9,23; coral 6,66 sobre ele |
| `--color-text` | `#d7e0e8` | texto | 14,92 no fundo; 14,07 na superfície; 11,94 no realce |
| `--color-text-strong` | `#e9f1f7` | números e títulos | 17,46; 16,47; 13,97 |
| `--color-muted` | `#7d91a4` | rótulos e apoio | 6,13; 5,78 |
| `--color-accent` | `#3de0c2` | ação, entrada, pago | 12,00; 11,32; 9,60 no realce; 10,45 no ativo |
| `--color-accent-soft` | `#0c2622` | fundo do cartão principal | |
| `--color-on-accent` | `#07090c` | texto sobre turquesa (botão em hover) | 12,00 |
| `--color-out` | `#ff8a70` | saída, pendente, erro, negativo | 8,66; 8,17; 7,51 no fundo de erro |
| `--color-out-soft` | `#2a1512` | fundo de erro | |
| `--color-scrim` | preto a 72% | véu atrás de diálogos | |

O secundário da amostra (`#5f7284`) ficava em cerca de 4:1 sobre o fundo; foi clareado para `#7d91a4`.

## Tipografia

Uma família: **JetBrains Mono Variable**, hospedada localmente (`@fontsource-variable/jetbrains-mono`), com
`tabular-nums` e sem ligaduras.

| Token | px | Peso | Altura de linha | Uso |
|---|---|---|---|---|
| `--text-1` | 11 | 500–650, caixa-alta, espaçamento 0,08em | 1,45 | rótulos, status, abas no celular |
| `--text-2` | 12 | 400 | 1,45 | apoio |
| `--text-3` | 13 | 400 | 1,45 | corpo |
| `--text-4` | 15 | 650 | 1,45 | total em linha |
| `--text-5` | 18 | 500–650 | 1,45 | número de bloco |
| `--text-6` | 26 | 650, -0,03em | 1,15 | número secundário |
| `--text-7` | 44 | 650, -0,03em | 1,15 | número principal |

## Espaço, cantos, bordas, sombras

- Espaçamento: 2, 4, 8, 12, 16, 24, 32 px (`--space-1` a `--space-7`).
- Cantos: 0 e 2 px. Borda: 1 px. Alvo de toque: 44 px.
- Sombras: `none`; `focus` (anel turquesa de 2 px); `overlay` (reservada a diálogos). Blocos usam borda.

## Componentes e estados

- **Botão:** contorno `line-strong`, texto turquesa. Hover: preenchido turquesa com texto escuro. Foco: anel. Perigo: coral.
- **Campo / seletor de mês:** fundo `surface`, borda `line-strong`. Hover: `raised`. Foco: anel.
- **Cartão de métrica:** um principal (borda turquesa, fundo `accent-soft`, 44 px) e três secundários iguais (26 px).
- **Barra segmentada:** segmentos de 3 px, passo de 5 px. O valor sempre aparece também em texto.
- **Listas e tabela:** linhas de 1 px, hover `surface`. Pago = quadrado cheio; pendente = quadrado vazado, sempre com a palavra.
  Nas categorias, pago = segmento alto; pendente = segmento baixo.
- **Navegação:** fundo `bg`, item ativo `raised` + turquesa. No celular, barra inferior com as mesmas cores.
- **Modal / confirmação / lista de ações / aviso:** fundo `surface`, borda `line-strong`, sombra `overlay`, véu `scrim`.
  Fechar tem 44 px. Aviso: borda turquesa (sucesso) ou coral (erro).
- **Formulário:** rótulo em caixa-alta `muted` (11 px); campo de 44 px, fundo `bg`, borda `line-strong`;
  foco turquesa; inválido com borda e mensagem coral. Alternância de tipo: opção marcada com borda e fundo da cor.
- **Abas / filtros:** grupo com borda única; marcada = fundo `accent-soft`, texto turquesa e traço de 2 px embaixo
  (`aria-pressed`).
- **Linha de lista (lançamento):** data · descrição e etiquetas · tipo · valor · situação · ações. Abaixo de 1100 px
  vira três andares e editar/excluir passam para o menu “⋮”. A linha “Fatura {cartão}” tem ícone no lugar da data e seta.
- **Carregando:** `——` no lugar dos valores (nunca zero falso), bloco piscando (parado com `prefers-reduced-motion`).
- **Erro:** faixa coral com a mensagem e “Tentar novamente”; sem dados, os valores ficam em `——`.
- **Vazio:** caixa tracejada dizendo o que não há no período.

- **Cabeçalho de tela:** título de 26 px (18 px no celular) e botões quadrados de 44 px; botão flutuante turquesa.
- **Cartão de crédito:** bloco `surface` com faixa lateral de 4 px na cor escolhida pelo usuário (sem degradê).
  Uso do limite: turquesa até 65%, `text` até 85%, coral acima; o percentual e os valores aparecem em texto.
- **Situação da fatura:** quadrado cheio (paga), vazado (aberta, vencida em coral) ou meio cheio (fechada), sempre com a palavra.
- **Tabela:** cabeçalho em rótulo (11 px, caixa-alta), linhas separadas por 1 px, valores à direita com algarismos
  tabulares; abaixo de 1023 px vira lista, mantendo os papéis de tabela para leitores de tela.
- **Gráficos (chart.js):** o canvas lê os tokens em `reports/chartTheme.ts`. Entradas em turquesa, saídas em coral,
  progressão em `text-strong`; barras de canto reto, grade em `line`. Cores de categoria são dado do usuário.
- **Blocos de estado:** caixa tracejada (carregando e vazio) ou coral (erro, com “Tentar Novamente”).

## Chatbot (Assistente)

- **Botão do chat:** quadrado de 3,5rem, fundo `surface`, borda e ícone turquesa (o turquesa cheio fica para o "+" da tela). Nas telas com "+" flutuante, o "+" fica à esquerda dele, a `--space-4`, alinhado pela base.
- **Painel:** 420px (ampliável a 720px) no computador, tela cheia no celular. Borda `line-strong` e sombra de sobreposição. O foco vai para o campo ao abrir; Esc fecha e devolve o foco ao botão.
- **Balões:** resposta em `surface` com borda `line`; usuário em `accent-soft` com borda turquesa; erro em `out-soft` com borda e texto coral. Carregando é um quadrado piscando com "Analisando...".
- **Sugestão, parecer e extrato:** ocupam a largura da conversa. Linha desmarcada do extrato usa `muted`, nunca opacidade no texto.

## Cores fora dos tokens (de propósito)

- Cores que são dado: cor de categoria e de cartão (escolhidas pelo usuário, com padrões em `src/domain/`) e a paleta dos gráficos por categoria em `src/domain/report.ts`. Aparecem em faixa, ícone ou fatia, nunca como única forma de informar.
- Conteúdo de imagem: o fundo branco aplicado à foto do recibo antes de virar JPEG (`src/presentation/assistant/image.ts`) é parte da imagem enviada, não da interface.
- Marca de terceiro: as quatro cores do logotipo do Google no Login.
- Fora do CSS: `theme-color` no `index.html` e no manifesto (`vite.config.ts`) repetem o valor de `--color-bg`; variável CSS não vale ali.

## Este estilo NUNCA

1. Usa sombra, gradiente decorativo ou canto arredondado (além de 2 px) para separar blocos.
2. Usa cor sem função, ou só a cor para dizer um estado.
3. Mostra número fora da fonte monoespaçada, ou gráfico circular para um percentual.
