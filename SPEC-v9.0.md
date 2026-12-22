# SPEC v9.0 (base: v8.9, HEAD a2a9a28). Congelamento: SÓ o que está abaixo. Nenhum recurso novo além dele.

Objetivo: o usuário não pode descobrir horas depois que uma conta ficou parada. Hoje (22/12) o ZERO ficou ~2,5 h ocioso (pausa esquecida 09:21 + janela escondida 10:40-11:25) e só aparecia no log. O aviso de janela escondida só dispara na 2ª vez; o aviso de pausa só perto de boss.

## R-v90-1 Janela escondida: aviso na 1ª vez
No ponto onde hoje a 1ª ocorrência só entra em contador (linha ~3392, `if (n >= 2)`), logar ALERTA já na 1ª vez, com texto claro: "o jogo não carrega com a janela escondida ou minimizada: deixe a janela visível". Manter a lógica existente de `esperarVisivel` na 2ª. Limite: 1 ALERTA a cada 30 min por conta (já existe o rate limit do webhook; não duplicar).

## R-v90-2 Vigia de ociosidade (novo, pequeno)
Por conta, a cada tick, se NÃO está caçando e NÃO está na tela de personagens esperando boss legítimo, por mais de 25 min seguidos, emitir 1 ALERTA (máx. 1 por hora por conta) com o MOTIVO mais provável, nesta ordem: (a) script pausado há X min (e se a pausa não é de morte curta); (b) janela escondida/minimizada (document.hidden ou !document.hasFocus() com jogo na tela de personagens); (c) sem energia em todos os personagens elegíveis; (d) sem grupo seguro (só famílias vetadas); (e) loja/reparo/restock bloqueado (último motivo de falhaItem); (f) outro/desconhecido (com a última linha de log). Não considerar ocioso: durante pausa de morte configurada, janela de boss (hh:55 a hh:05), troca de personagem em andamento, compras/reparos em curso (até 10 min). Não alterar nenhum comportamento de caçada: o vigia só lê estado e loga.
Pausa manual: o vigia também avisa quando o script está pausado pelo usuário há mais de 30 min (1 ALERTA por pausa, mais um a cada 2 h se continuar), qualquer horário, não só perto de boss. Texto: "script pausado há N min; retome ou ignore".

## R-v90-3 `__uoAuto.diag()`
Um comando só, só leitura, que devolve (e imprime com console.log) JSON curto: version, pausado e há quantos min, personagem atual, cacando (sim/não e onde), document.hidden/hasFocus, peso atual/max, energia dos personagens conhecidos, última entrada de log de cada tipo (morte, troca, ALERTA, loja) e `webhookLigado()`. Máx. ~1500 caracteres. Não escreve em localStorage.

## R-v90-4 Versão e documentação
`@version 9.0`. CHANGELOG com "v9.0 = v8.9 + vigia de ociosidade + aviso na 1ª janela escondida + diag(). Congelada: só correções de falha comprovada no log". README: seção "Avisos externos" com passo a passo curto para configurar o webhook do Discord e do Telegram (cfg.webhookUrl, webhookTipo, webhookChatId) e como testar (um comando que dispara um ALERTA de teste, se já existir algo parecido reutilize; senão `__uoAuto.testeAviso()` que só chama o caminho normal do webhook com texto "teste", sem tocar no jogo).

## Proibido
Nenhuma mudança em caçada, restock, boss, virtudes, rotação. Nenhum clique novo no jogo. Nunca clicar em Mark as spare, Destroy, Sell, Test build, Restart session, Stop test. Sem auto-update (@updateURL) nesta versão.

## Testes
Lint (comando do projeto), todos `tests/v*.js` (rodar fora de hh:58-hh:05; v5926, v64, v70, v73 usam relógio real), smoke2 e v22 com NODE_PATH=/tmp/jt/node_modules (exit 0). Criar `tests/v90.js` + `tests/api-v90.json`: 1ª janela escondida gera ALERTA; vigia dispara por cada um dos motivos (a-f) e NÃO dispara nos casos excluídos; rate limit 1/h; pausa >30 min avisa uma vez; diag() não escreve em localStorage e fica ≤1500 caracteres. Mutações: 10 no mínimo, todas devem ser pegas. Commit na v5.8-dev (sem push), cópia em /home/claude/out/uoidle-auto-v9.0.user.js, hand-back curto (o que mudou, números de testes, limites conhecidos).
