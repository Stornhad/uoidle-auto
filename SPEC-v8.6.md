# SPEC v8.6 (base: v8.5, HEAD 6a526dc na v5.8-dev; main eb4073e)

Regras fixas do projeto: versão 8.6 (sem terceira casa decimal); o script nunca vende, solta nem destrói itens; nunca clica em "Mark as spare", "Destroy", "Sell on the Auction/RMT", "Test build", "Restart session", "Stop test"; nunca distribui pontos de skill/stat/atributo; grupo escolhido pelo usuário é absoluto; pausa do usuário nunca é desfeita pelo script; modo observação segue como está. Logs em português no estilo atual. Mesmo fluxo de testes das versões anteriores (tests/v86.js, api-v86.json, mutações, todos os tests/v*.js, smoke2, v22, lint), CHANGELOG, cópia em /home/claude/out/uoidle-auto-v8.6.user.js, commit local na v5.8-dev, SEM push e sem tag.

## Achados reais de 21-22/12 que motivam cada item

- A Elentari (guerreira de machado, arma lida "Axe of the Heavens") comprou 1.291 e depois 2.181 flechas em 5 min (09:07 e 09:12). `consumo.Elentari.taxa.arrow` = 8.145/h, pico 21.747, com spidersSilk e manaPotion no mesmo registro (dados de outro personagem). Existe uma chave `uoAuto.consumo.in world`: o nome do personagem foi lido como "in world" durante o carregamento ("Placing X in the world").
- `municaoInutil` só barra "arrow" para besta; para machado/espada/maça/cajado não barra nada. `arma.<nome>` desconhecida também não barra.
- Pedidos de entrada de personagens meus no grupo da Elentari (VIP e Support) repetiram a cada 5 min ("pediu grupo de Elentari" → "grupo parado há 5 min, saindo ([SA] Elentari ignorado por 1 h)" → "Elentari não aceitou (ignorado por 1 h)") porque o filtro de `liderRuim` é pulado quando `x.meu` (~linha 2100: `(x.meu || !(LS.get('liderRuim', {})[x.lider] > ...))`).
- Boss das 08h de hoje: as três contas entraram; só a Elentari recebeu ticket. Stornhad e ZeMarreta não (alerta v8.5). Hoje não sabemos por quê (hipótese: dano/colocação mínimos). O script fecha a tela de vitória sem ler.

## Itens

### 1. Nome de personagem inválido não grava nada (R-v86-1)
- `nomePersonagem()` (e quem o usa para chaves `consumo.*`, `arma.*`, `tickets`, `equip`, `mortes.*`, etc.): recusar valores que sejam texto de carregamento ou placeholder: contêm "in world", "no mundo", "Placing", "Colocando", "Reading the map", "Lendo o mapa", vazio, ou que não batam com o padrão de nome (letras/dígitos, 3 a 20 caracteres). Nome inválido => funções de gravação por personagem não gravam e logam 1x/hora `ignorando nome inválido ("<texto>"): carregando`.
- Na inicialização: apagar do localStorage chaves `uoAuto.*.<nome inválido>` existentes (como `uoAuto.consumo.in world`) e logar quantas foram removidas. Só chaves cujo sufixo seja um nome inválido; nunca apagar chave de personagem real.

### 2. Munição só com arco ou besta (R-v86-2)
- `municaoInutil(k)`: para "arrow" só vale se a arma na mão (`arma.<nome>`) casar /bow|arco/ e não /crossbow|besta/; para "bolt" só se casar /crossbow|besta/. Arma desconhecida/vazia ou de outro tipo (machado, espada, katana, maça, cajado...) => munição inútil (não compra, não conta como item essencial, não aciona ida à loja pelo aviso do jogo). Um aviso do jogo ("is-pouco") para munição inútil é ignorado.
- Cuidado: a regra de v5.9.18 (`municaoDaArma`/`taxasArma`) continua para quem usa arco/besta (Hasheed). Teste os casos: arco, besta, machado, desconhecida.

### 3. Teto de consumo (R-v86-3)
- Em `registrarConsumo`: descartar (não gravar, não alterar `pico`) taxas por hora acima de um teto por item: munição 3000/h, poções 600/h, bandagem 600/h, reagentes 1500/h, outros 2000/h; e descartar amostras em que o estoque cai mais de 90% em menos de 10 min sem registro de compra/reparo (provável troca de personagem ou leitura errada). Log 1x/hora por item: `consumo absurdo descartado: <item> <taxa>/h`.
- A compra de reabastecimento nunca pode pedir mais que `horasEstoque` x taxa já limitada pelo teto.

### 4. Pedidos repetidos ao líder que não aceita: respeitar liderRuim também para personagem meu (R-v86-4)
- `x.meu` deixa de pular `liderRuim`: líder meu que "não aceitou" fica ignorado por 20 min (cfg.liderRuimMeuMin = 20), não 60, e aumenta para 40 min no 3º não aceite seguido na mesma hora. Líder no `usuario`/`herdado` (grupo escolhido pelo usuário) continua absoluto e nunca é ignorado.
- O filtro de grupo próprio da Elentari-tipo (1/6 sem membros): se o líder é meu e o grupo está 1/6 há mais de 10 min sem ninguém entrar, parar de pedir esse grupo por 20 min.

### 5. Registrar a tela de vitória do boss (R-v86-5)
- Antes de fechar a "tela de vitória" (hoje `tela de vitória fechada`), ler o `innerText` da janela de vitória/recompensas (compactar espaços) e logar uma linha `boss: tela de vitória: <texto ≤ 400 caracteres>`. Se não achar texto, logar `boss: tela de vitória sem texto lido`. Não alterar o fluxo de fechamento nem a ordem dos cliques.
- Guardar o texto completo (≤ 1500 caracteres) em `uoAuto.bossVitoria.<nome>` com a hora, só o último, para consulta por `__uoAuto`.

### 6. Aviso de pausa com botão para retomar (R-v86-6)
- O selo vermelho do aviso de pausa (hh:50 a hh:05) ganha texto `retomar agora` clicável. O clique chama o mesmo caminho de "retomar" já existente. O script NUNCA retoma sozinho.

### 7. Resumo de uma linha por boss (R-v86-7)
- Ao fim de cada boss (quando hoje loga `boss terminou`), logar `boss HH:00: entrou <sim/não>, mortes <n>, reentradas <n>, ticket <recebido|não subiu|?>` com o resultado do item 4/8 da v8.5 quando disponível (o resumo pode sair com `ticket ?` e ser complementado quando o alerta/recebido sair; basta uma linha extra `boss HH:00: ticket recebido/não subiu`).

### 8. Diagnóstico quando o ticket não sobe (R-v86-9 da conversa)
- No alerta "entrou no boss ... ticket não subiu", incluir também o texto do painel de antes (último valor lido antes de entrar) e o resumo do item 5 (se houver). Só log.

## Fora do escopo desta versão
- Aceite automático de pedidos de personagem meu no grupo próprio (aguardando mais dados do log da Free).
- Qualquer mudança na lógica de entrada no boss, nos vetos, nos modos de observação ou nas regras de morte.

## Entrega
Hand-back curto: o que mudou, resultados (lint, testes ok/falhas, mutações pegas: pelo menos uma por item), o que não foi feito e por quê, decisões que você tomou sozinho.
