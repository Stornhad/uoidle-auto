# SPEC v8.9 (base: v8.8, HEAD fbcf306 na v5.8-dev; main 74c4ad5)

Regras fixas do projeto: versão 8.9 (sem terceira casa decimal); o script nunca vende, solta nem destrói itens; nunca clica em "Mark as spare", "Destroy", "Sell on the Auction/RMT", "Test build", "Restart session", "Stop test"; sem banco automático; não distribui pontos; grupos escolhidos pelo usuário são absolutos; nada muda a dificuldade com a caçada em andamento; R3/R4/R5 e Terathan-easy ficam em modo observação; VIP não sai da caçada para reabastecer (v8.8) — NÃO mudar essa lógica. Cópia final em /home/claude/out/uoidle-auto-v8.9.user.js. Não fazer push.

## Pedido do usuário (22/12) e decisão
"As saídas para restocar são medidas por peso e não por quantidade de itens. Temos como ajustar?" Resposta dele a "qual comportamento": **Quantidade fixa por item.** Metas em unidades; o gatilho de sair é por unidades, não por peso livre; peso só limita se a compra não couber.

## O que o código faz hoje (verificado)
- `listaDeCompras0` (~l.845): alvo por item = `max(30, ceil(taxa × horasEstoque))`; reagente = `max(alvo, reagenteMinimo=500)`; se o total passa do peso livre, TODAS as quantidades caem na mesma proporção (por isso compras pequenas e idas frequentes à loja).
- `pisoReag` (~l.699): o piso de reagente do mago (200) cai com o peso livre ("cai na proporção do peso livre") — gatilho por peso.
- `itemBaixo` (~l.864): gatilho por consumo medido (taxa × 0,25/0,5, aviso 'pouco' do jogo), não por unidades fixas.
- Bandagem garantida em `listaDeCompras`: `max(100, taxa × min(3, horasEstoque))` limitada pelo peso.

## Itens

### 1. `cfg.estoqueFixo` (R-v89-1)
Nova chave, mapa por item, com `meta` (unidades a ter depois de comprar) e `gatilho` (abaixo disto sai para comprar). Padrões:
| item | meta | gatilho |
|---|---|---|
| reagente (cada um dos 8 de magia, e qualquer outro reagente usado) | 300 | 100 |
| bandage | 150 | 40 |
| arrow | 1000 | 250 |
| bolt | 1000 | 250 |
| healPotion, curePotion, refreshPotion, manaPotion | 15 | 4 |
- O usuário edita com `__uoAuto.set({ estoqueFixo: { arrow: { meta: 800, gatilho: 200 } } })`. A mesclagem de `estoqueFixo` deve ser POR ITEM e POR CAMPO (um valor parcial salvo não apaga os padrões dos outros itens; o `set` hoje é raso: tratar esta chave com mesclagem profunda no `set` e na leitura do config salvo).
- Valores inválidos (não número, <= 0, gatilho >= meta) caem no padrão do item, com log 1x.

### 2. Compra por meta fixa (R-v89-2)
- Em `listaDeCompras0` e na bandagem garantida de `listaDeCompras`: `qtd = meta - atual` por unidades. Não usar mais `taxa × horasEstoque`, nem `reagenteMinimo`, nem o máximo com 30. Só compra se `qtd >= 10`.
- O peso passa a ser SÓ teto de segurança: se o total pedido > peso livre (`pz.max × (1 - folgaPeso) - pz.atual`), reduz proporcionalmente como hoje e loga 1x/30 min (texto atual). Antes de reduzir, tirar do pedido itens que o personagem não usa (já filtrados por classe/arma: `municaoInutil`, mago sem bandagem).
- Quem NÃO é mago nunca compra reagente; quem não usa a munição da arma não compra munição (regras atuais permanecem).
- O consumo medido (`taxas`, `registrarConsumo`) continua sendo registrado para diagnóstico, mas deixa de definir a quantidade de compra. Teto de consumo da v8.6 permanece.

### 3. Gatilho por unidades, não por peso nem por consumo (R-v89-3)
- `itemBaixo` / `precisaRepor` / `acabandoVip` (v8.8, mesmo cálculo): item usado está "baixo" quando `qtd < gatilho` do `estoqueFixo`. O aviso 'pouco' do jogo deixa de decidir sozinho; ele só vale junto com `qtd < meta/2`.
- `pisoReag` / `reagAbaixoPiso`: o piso do reagente do mago passa a ser fixo = `gatilho` de reagente (100), SEM cair com o peso livre. Continua 0 com a mochila pesada (`pesadoAtivo`), como hoje.
- Munição da arma: mantém o gatilho extra da v5.9.18, mas troca o fixo "30" por `min(30, gatilho)`... na prática: sem munição da arma na mão (qtd < 30) continua puxando para a loja.
- Mantém: 20 min depois de reabastecer só volta se o item estiver a menos de 10 min de acabar? NÃO: com gatilho fixo isso vira "só volta se `qtd < gatilho/2`" nos 20 min após comprar (evita ping-pong). Manter a trava de 30 min por item (`pisoGat`) e a regra `falhaItem` de 6 h.
- Regras da v8.8 (VIP não sai da caçada; saída só com item essencial zerado por 10 min) permanecem exatamente iguais, usando o novo "baixo/zerado".

### 4. Auditoria (R-v89-4)
- Remover o que fica morto: `horasEstoque` e `reagenteMinimo` (e `reagPiso` se sobrar sem uso) deixam de ser lidos para quantidade; manter a LEITURA só se algum outro ponto ainda usa (ex.: estimativas). Listar no hand-back o que foi removido e o que ficou. Atualizar comentários (cabeçalho e os que dizem "divide o peso livre pelo consumo", "cai na proporção do peso livre", README e descrição do script: "reabastecimento por peso" → "reabastecimento por quantidade fixa").
- NÃO tocar: reparo, regras de morte, entrada no boss, rotação de energia, escolha de grupos.

## Testes (obrigatórios)
- `tests/v89.js` + `tests/api-v89.json` no estilo de `v88.js`: meta fixa com estoque zero/parcial/cheio; `qtd < 10` não compra; peso livre menor que o pedido reduz proporcionalmente (e loga 1x); mago x guerreiro x arqueiro (reagente, bandagem, munição só da arma); `estoqueFixo` parcial mesclado com padrões; valores inválidos; gatilho por unidades (item com 99 vs 101 de gatilho 100); piso de reagente não cai com o peso livre mas é 0 com mochila pesada; 20 min depois de comprar só volta com `qtd < gatilho/2`; VIP caçando continua sem sair (v8.8) e a saída por item zerado 10 min continua; não-VIP compra pela nova regra; consumo medido alto NÃO aumenta a compra.
- Pelo menos uma mutação por item (R-v89-1 a 4) provando que o teste pega.
- Rodar lint (`/tmp/el/node_modules/.bin/eslint --no-eslintrc --env browser,es2022 --parser-options=ecmaVersion:2022 --rule no-undef:error --global GM_info,unsafeWindow uoidle-auto.user.js`), todos os `NODE_PATH=/tmp/jt/node_modules node tests/vXX.js` (FAIL; v5926, v64, v70, v73 usam relógio real e só falham dentro da janela de boss hh:58–hh:05; rodar fora dela), cenários `smoke2.js` e `v22.js` (com NODE_PATH, saída 0). Ajustar testes antigos que dependiam de horasEstoque/peso.
- `@version 8.9`, VERSAO, CHANGELOG, README, cópia em /home/claude/out.

## Entrega
Commit na v5.8-dev (sem push) e hand-back curto: mudanças por item, resultados, o que foi removido da config, decisões tomadas sozinho, e os números padrão finais (para eu informar o usuário).

## Adendo (22/12, ajustes do usuário durante a construção; valem sobre o texto acima)
- Reagentes: meta 1500 cada; mais usados 2000 (Blood moss, Mandrake root, Nightshade, Black pearl; em conta sem VIP com consumo medido, os de 100/h ou mais, ou os 4 maiores). Gatilho 100 para todos.
- Greater Mana 250/100, todas as classes. Greater Intelligence 20/5, todas; Greater Agility e Strength 20/5, menos mago (as Greater duram 30 min, texto do cliente).
- Compra (R-v89-2): estoque lido na hora; um item por vez, relendo o peso; só o que cabe no peso livre. Prioridade: reagentes (mais usados primeiro), munição, bandagem; Greater Mana; poções de atributo;
  outras poções. Item que não couber: log 1x/30 min com o peso que falta. Peso ilegível ou mochila pesada: não compra. Peso por unidade medido: log 1x por item e personagem.
- Ordem final do peso (substitui a prioridade acima): mínimos essenciais (2x o gatilho); Greater Mana; resto dos essenciais na proporção da falta; poções de atributo; poções comuns.
- Aviso do VIP só abaixo de gatilho/4 ou zerado.
- Item bloqueado na loja: `falhaItem` (6 h) e log do motivo.
- A taxa de consumo subestima em conta VIP com restock do jogo: não usada ali para escolher os mais usados.
