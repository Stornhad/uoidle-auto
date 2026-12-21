# SPEC v8.3 (de v8.2) — Dark Father é o boss das 00:00, não das 16h

Versão SOMENTE 8.3 (@version, VERSAO, CHANGELOG '## v8.3 (20/12)'). Mudanças cirúrgicas `/* v8.3: ... */`. Mesmas regras fixas das specs anteriores (nunca pontos de skill/stat, nunca vender/descartar, nunca clicar Test build; grupos escolhidos pelo usuário absolutos).

## Fato lido no jogo (20/12 20:25, aba da VIP, painel DOOM GAUNTLET, `.boss-gauntlet` / `boss-aviso`)
Texto: "Server time: 20:25 GMT-3 Artifact chance: 3.08% ? 04:00 1 08:00 5 12:00 1 16:00 0 20:00 1 00:00 4/5".
= tickets que o personagem tem de cada boss (04h:1, 08h:5, 12h:1, 16h:0, 20h:1) e o Dark Father às 00:00 com 4/5 (1 ticket de cada um dos 5 bosses das 04/08/12/16/20h; falta o da 16h). Log de 17/12 23:59:31 "entrando no Dark Father" confirma que o DF é o boss de 00:00.

## Bug
`HORA_DF = 16` (linha ~382). Efeitos: (1) 1783, 2461-2466: às 16h o script exige 5/5 tickets, ninguém tem, e NÃO entra no boss das 16h, então nunca ganha o ticket das 16h (ciclo); (2) às 00h não aplica a regra do DF (escolhe o de maior nível/energia sem checar tickets; o certo é preferir quem tem 5/5); (3) o aviso de tickets (v7.8, 2470-2507) dispara "ALERTA: faltam tickets" para QUALQUER hora de boss (04h/08h/12h/16h), quando só o boss das 00h exige 5/5.

## Requisitos
R1 Defina a hora do Dark Father pelo jogo: o item do painel cujo valor tem forma "N/5" (no texto acima "00:00 4/5"). Faça `horaDF()` lendo esse texto do painel (`.boss-gauntlet`/`.boss-aviso` ou onde estiver; sem o painel aberto, usar o último valor guardado em LS `bossDF.hora`, e na falta disso o padrão 0). Troque os usos de `HORA_DF` por `horaDF()`. Cuidado: hora 0 (meia-noite) em `brt().h === 0` e `proximoBossH()`; confira comparações com 0/24 e falsy (`||`), há risco de bug com 0.
R2 Boss das 04h/08h/12h/16h/20h: NUNCA pular por falta de ticket e nunca exigir 5/5. Eles entram sempre com o de maior nível com energia (comportamento normal); entrar neles é o que gera o ticket.
R3 Boss de 00h (DF): só vai quem tem 5/5 (como hoje para 16h). Se NINGUÉM tem 5/5, ninguém sai da caçada (log 1x/30 min) e NÃO tente entrar. Se alguém da conta tem 5/5, escolhe o de maior nível entre eles, mesmo que não seja o de maior nível geral.
R4 Aviso antecipado (v7.8): só para a hora do DF. Para as outras horas não gerar ALERTA de ticket. Adicione uma linha de log informativa 1x/h: 'tickets de boss de X: faltam Y (hora do boss)' quando faltar o ticket de uma hora específica (ex.: '16:00 0') para que fique claro o que falta para o DF. Não é ALERTA.
R5 Leitura de tickets: `lerTickets` (linha ~385) usa `[data-boss-df-tickets]`; confira que continua funcionando e guarde também, por personagem, o vetor por hora (04/08/12/16/20) lido do painel, em LS `tickets` (campo novo `porHora`), para o log do R4. Sem quebrar `ticketsDF`.
R6 Tests: tests/v83.js (jsdom). Casos: às 16h entra normalmente com personagem de 3/5; às 00h exige 5/5 e escolhe o 5/5 mesmo de nível menor; às 00h sem ninguém 5/5 não sai da caçada; aviso só para a hora do DF; horaDF lida de painel com texto exato acima (e com outra hora); fallback 0; hora 0 não vira falsy. Ajuste testes antigos (v59…v82) que assumem HORA_DF=16 (ex. tests de Dark Father) para a nova regra, explicando no relatório. api-v83.json (todas de api-v82 + novas, ex. `_horaDF`).
Sem git commit/push e sem copiar para /home/claude/out. Rode lint e todos os tests (v64/v70/v73 só podem falhar na janela de boss hh:58–hh:03 BRT, e hoje a janela vale das hh:00–hh:58 em horas de boss: se falharem, reexecute após hh:03 antes de concluir), tests/cenarios/smoke2.js e v22.js. Relate por requisito, o que não foi testado no jogo real, e discordâncias.
