# SPEC v8.8 (base: v8.7, HEAD cdd953d na v5.8-dev; main e4da832)

Regras fixas do projeto: versão 8.8 (sem terceira casa decimal); o script nunca vende, solta nem destrói itens; nunca clica em "Mark as spare", "Destroy", "Sell on the Auction/RMT", "Test build", "Restart session", "Stop test"; sem banco automático; não distribui pontos; grupos escolhidos pelo usuário são absolutos; nada muda a dificuldade com a caçada em andamento; R3/R4/R5 e Terathan-easy ficam em modo observação. Cópia final em /home/claude/out/uoidle-auto-v8.8.user.js. Não fazer push (eu verifico e faço).

## Pedido do usuário (22/12)
"A conta VIP NÃO precisa reestocar nem sair da hunt para coletar. Temos como adicionar esta condicional?"

## Fatos verificados
- O VIP tem no jogo o "VIP auto restock" (bot de caça): compra reagentes, munição (completa até 200), bandagens (até 50) e poções com ouro da conta, SEM sair da caçada, mas só o que o usuário marcou nas opções do bot. Também troca arma/armadura por reserva a 20% de durabilidade (só itens que o usuário marcou como reserva). Reparo no NPC não é coberto.
- A coleta de workers já é pulada com VIP (`temVip()` em `coletarWorkers`, linhas ~970, ~3053, ~3059). Auditar se resta algum outro caminho que saia da caçada para "coletar" (correio, diária, Prey, workers) com VIP, e listar no hand-back.
- Hoje, em ~3195, `precisaRepor(sup, true)` (item essencial acabando) chama `reabastecer(...)`, que faz `sairDaCacaEsperar()`: mesmo na conta VIP o script sai da caçada para comprar.

## Itens

### 1. Chave `cfg.vipNaoSaiParaReabastecer` (padrão true) (R-v88-1)
- Com VIP (`temVip()`) e `cacando()`: o script NÃO chama `reabastecer` por "item essencial acabando" nem por qualquer outro gatilho que exija sair da caçada (inclua os caminhos de ~3195, depois do boss ~2982 só se ainda caçando, e qualquer outro achado na auditoria). Troca de personagem (`reabastecer('antes de trocar de personagem')`, ~1217) e momentos em que o personagem JÁ está na cidade sem caçar continuam comprando normalmente.
- Com VIP e fora de caçada (`!cacando()`), o script compra normalmente (já está na cidade).
- Sem VIP nada muda. `cfg.vipNaoSaiParaReabastecer: false` volta ao comportamento da v8.7.
- Reparo e vestir da mochila NÃO mudam nesta versão (o jogo não repara no NPC); só relatar no hand-back onde o reparo tira o personagem da caçada.

### 2. Rede de segurança: aviso quando o VIP está sem suprimento e o jogo não repôs (R-v88-2)
- Se na conta VIP um suprimento essencial (reagente de mago, munição da arma, bandagem se `usaBandagem()`, poção de cura) estiver zerado ou abaixo do piso enquanto caça, e o script está pulando a compra pelo item 1: logar `VIP: <item> acabando em <nome> (<qtd>); o reabastecimento do jogo não repôs. Confira Hunting bot > VIP auto restock` no máx. 1 vez por item e personagem a cada 30 min, e mandar o aviso externo (webhook/ALERTA) no máx. 1 vez por hora por conta.
- Se o suprimento chegar a ZERO (mago sem reagente, arqueiro sem munição) e continuar caçando por mais de 10 minutos, aí sim o script sai da caçada e reabastece (mesmo no VIP), com log `VIP: <item> zerado por 10 min; saio para comprar`. Isso evita o personagem lutar sem recurso quando o restock nativo não está ligado. Piso: use o mesmo cálculo de `precisaRepor(sup, true)`; zerado = qtd 0.
- Nunca sair para reabastecer a menos de 10 min do boss (regras `quietoBoss`/janela de boss já existentes valem).

### 3. Auditoria de saídas da caçada com VIP (R-v88-3)
- Listar no hand-back TODOS os pontos do código que chamam `sairDaCacaEsperar()` ou `.hunt-stop` e dizer, para cada um, se continua valendo na conta VIP e por quê. Não mudar além do item 1, mas corrigir qualquer caminho de "coletar" que ainda tire o VIP da caçada.
- Atualizar o texto do cabeçalho e README (uma frase sobre o comportamento VIP).

## Testes (obrigatórios)
- `tests/v88.js` + `tests/api-v88.json`, no estilo de `v87.js`: VIP caçando com bandagem baixa (não sai, loga aviso 1x), VIP caçando com reagente zerado há < 10 min (não sai) e há > 10 min (sai), VIP fora de caçada (compra), não-VIP (igual à v8.7), `vipNaoSaiParaReabastecer: false` (igual à v8.7), troca de personagem (compra), perto do boss (nunca sai), limite de 1 aviso/30 min.
- Pelo menos uma mutação por item provando que o teste pega.
- Rodar lint (`/tmp/el/node_modules/.bin/eslint --no-eslintrc --env browser,es2022 --parser-options=ecmaVersion:2022 --rule no-undef:error --global GM_info,unsafeWindow uoidle-auto.user.js`), todos os `NODE_PATH=/tmp/jt/node_modules node tests/vXX.js` (procurar FAIL; v5926, v64, v70, v73 usam o relógio real e podem falhar só dentro de janela de boss, fora dela devem passar), cenários `smoke2.js` e `v22.js` (com NODE_PATH, código de saída 0).
- @version 8.8, VERSAO, CHANGELOG, cópia em /home/claude/out.

## Entrega
Commit na v5.8-dev (sem push) e hand-back curto: o que mudou por item, resultados, lista da auditoria do item 3, o que não foi feito e por quê, decisões tomadas sozinho.
