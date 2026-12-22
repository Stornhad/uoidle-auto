# CHANGELOG — UO Idle Auto (uoidle-auto.user.js)

Histórico de mudanças do userscript, do mais recente para o mais antigo. Até a v7.8 este texto ficava no comentário do topo do script;
na v7.9 foi movido para cá sem alteração (cada bloco abaixo é o comentário original, copiado na íntegra). Comentários `/* vX.Y ... */`
espalhados pelo código continuam no script, junto do trecho que explicam.

## v9.0 (22/12)

v9.0 = v8.9 + vigia de ociosidade + aviso na 1ª janela escondida + diag(). Congelada: só correções de falha comprovada no log.
Pedido: o usuário não pode descobrir horas depois que uma conta ficou parada. Nada muda em caçada, reabastecimento, boss, virtudes ou rotação. Mudanças marcadas com `v9.0` no script.

- **R-v90-1 janela escondida**: ALERTA já no 1º carregamento preso (antes só no 2º), no máx. 1 a cada 30 min por conta. A espera pela janela visível continua a partir do 2º;
  se ele vier dentro dos 30 min, a linha fica só no log, sem ALERTA. O envio do webhook usa `keepalive`, porque a página recarrega logo depois do aviso.
- **R-v90-2 vigia de ociosidade**: mais de 25 min sem caçar = 1 ALERTA (máx. 1/h por conta) com o motivo mais provável, nesta ordem: script pausado; janela escondida ou sem foco na tela de
  personagens; sem energia em todos; sem grupo seguro; loja, reparo ou reabastecimento bloqueado; não identificado (com a última linha do log). O relógio para, sem zerar, na pausa de morte,
  na janela do boss (hh:55 a hh:05), na troca de personagem e em compra ou reparo (até 10 min). O tempo fica gravado e resiste a recargas; pausar, retomar ou ficar mais de 10 min com o jogo
  fechado zera. Script pausado há mais de 30 min: 1 ALERTA por pausa e mais um a cada 2 h, em qualquer horário (se o de ociosidade já avisou essa pausa, conta como ele).
- **R-v90-3 `__uoAuto.diag()`**: um JSON de até 1500 caracteres com o estado da conta. Só leitura.
- **R-v90-4**: README com a seção 'Avisos externos'. O teste do aviso é o `__uoAuto.testarWebhook()`, que já existia.

API `window.__uoAuto`: a da v8.9 mais `diag` (tests/api-v90.json).

## v8.9 (22/12)

Pedido: as saídas para comprar eram medidas por peso e consumo; agora cada item tem uma quantidade fixa. Mudanças marcadas com `v8.9` no script.

- **R-v89-1 `estoqueFixo`**: por item, `meta` (unidades depois de comprar) e `gatilho` (abaixo disto sai para comprar). Padrões (meta / gatilho): `reagenteMaisUsado` 2000 / 100, `reagente` 1500 / 100,
  bandagem 150 / 40, flecha e bolt 1000 / 250, `greaterManaPotion` 250 / 100 (todas as classes), `greaterIntelligencePotion` 20 / 5 (todas), `greaterAgilityPotion` e `greaterStrengthPotion` 20 / 5
  (menos mago), poções comuns de cura, antídoto, vigor e mana 15 / 4. `__uoAuto.set({ estoqueFixo: { arrow: { meta: 800, gatilho: 200 } } })` muda só esse item (dá para passar só um campo).
  Valor inválido volta ao padrão do item, com aviso no log.
- **Reagentes mais usados**: Blood moss, Mandrake root, Nightshade e Black pearl; em conta sem VIP com consumo medido, os de 100/h ou mais (ou os 4 maiores).
  A taxa de consumo subestima em conta VIP com restock do jogo (ele repõe durante a caça e esconde a queda), por isso não é usada ali.
- **R-v89-2 compra**: quantidade = meta − estoque, a partir de 10 unidades; o consumo medido não muda a quantidade. Um item por vez, relendo estoque e peso antes de cada um; só pede o que cabe no peso
  livre. Ordem do espaço: 1) reagentes, munição da arma e bandagem até 2x o gatilho; 2) Greater Mana; 3) o resto dos reagentes, munição e bandagem, na proporção do que falta a cada um;
  4) poções de atributo; 5) outras poções. A Greater Mana passa à frente porque o mago bebe ~127/h e a mana acaba antes dos reagentes.
  O que não couber: `reabastecer: <item> não coube: faltam N de peso` (1x/30 min). Peso ilegível ou mochila pesada: não compra. `peso por unidade medido: <item> <x>` sai 1x por item e personagem.
  Só mago compra reagente. O painel do jogo omite itens zerados: bandagem ou poção ausente agora vale 0 (antes a bandagem zerada não era comprada).
- **Compra de poções**: a loja só tem o passo +10 para poções; o script contava cliques em +100 e +1000 que não existem. Corrigido, e o resto é completado de 1 em 1.
- **Poções de atributo**: 20 unidades dão cerca de 10 h de caça por tipo. Fonte, texto do cliente do jogo (`alchemist.dica`, en.json linha 8298): 'At Alchemy 30.0 he unlocks the lesser potions; each 0.1 more
  costs gold. Strength, agility and intelligence last 10 min, the greater ones 30 min.' A Greater pode pedir mais Alchemy do alquimista.
- **Item bloqueado na loja** (ex.: falta Alchemy): o motivo vai para o log e o personagem fica 6 h sem tentar.
- **R-v89-3 gatilho**: abaixo do `gatilho`, em unidades. O piso de reagente do mago é fixo (não cai com o peso livre; 0 com a mochila pesada). O aviso 'pouco' do jogo só vale com menos da metade
  da meta. Nos 20 min depois de comprar, só volta abaixo da metade do gatilho. Poções não tiram do grupo: são compradas em qualquer ida e, sozinhas, só puxam fora do grupo (1x/30 min por poção).
  Conta VIP: o aviso 'acabando' só sai abaixo de 1/4 do gatilho (reagente 25, munição 62, bandagem 10) ou em zero, porque o restock do jogo mantém ~50 de cada reagente.
  Continuam: menos de 30 de munição da arma puxa sempre, 30 min por reagente, 6 h por item que a loja não tem, e as regras do VIP (v8.8).
- **R-v89-4 auditoria**: saíram da configuração `horasEstoque`, `reagenteMinimo`, `reagPiso` e `reagenteGatilho` (valores salvos são ignorados).

API `window.__uoAuto`: mesmas chaves da v8.8 (tests/api-v89.json).

## v8.8 (22/12)

Pedido: a conta VIP não precisa sair da caçada para comprar nem para coletar. O jogo tem o 'VIP auto restock' (Hunting bot), que repõe o que você marcou lá sem sair da caçada.
Mudanças marcadas com `v8.8` no script.

- **R-v88-1 VIP fica na caçada**: com VIP e caçando, `reabastecer` não roda (item essencial acabando, depois do boss). Fora da caçada e antes de trocar de personagem compra como antes.
  Sem VIP nada muda. `__uoAuto.set({ vipNaoSaiParaReabastecer: false })` volta à v8.7.
- **R-v88-2 rede de segurança**: reagente, munição da arma, bandagem ou poção de cura abaixo do piso: `VIP: <item> acabando em <nome> (<qtd>); o reabastecimento do jogo não repôs...`,
  1x/30 min por item e personagem; no máx. 1x/h a linha sai como ALERTA (vai ao webhook). Reagente, munição ou bandagem em zero por mais de 10 min caçando: sai e compra
  (`VIP: <item> zerado por 10 min; saio para comprar`), mesmo com `restockDoJogo: true`. A poção de cura só avisa. Nunca sai a menos de 10 min do boss.
- **R-v88-3 auditoria**: nenhum caminho de coleta (workers, correio, diária, Prey) tira o VIP da caçada. Reparo, equipamento, boss, mortes e trocas de grupo não mudaram.

API `window.__uoAuto`: mesmas chaves da v8.7 (tests/api-v88.json).

## v8.7 (22/12)

Regra do jogo confirmada em 22/12: entrar nos 5 bosses de sala é livre e dá ouro e XP; o ticket de cada boss vai para a metade de cima em dano e cai no banco; só o Dark Father
pede tickets (5, gastos ao entrar). Os alertas 'ticket não subiu' eram ranking de dano, não falha de entrada. Mudanças marcadas com `v8.7` no script.

- **R-v87-1 Valor**: a virtude Valor (+10% de dano no boss do Doom, 24 h) entra na lista mantida, por último, só em quem pode ir ao boss (`cfg.boss`, nível >= `nivelMinBoss`, na rotação).
  Respeita `reservaOuro` e `virtudesOuroMax`; sem ouro não segura a caçada. Sem ela no painel: `virtude Valor não encontrada no painel`, 1 vez. Quem tem a lista padrão antiga salva
  recebe 'Valor' uma vez; lista personalizada não muda.
- **R-v87-2 lugar e dano**: 'Your place: #N of M' e 'Your damage: X' da tela de vitória ficam em `uoAuto.bossLugar.<nome>` (últimos 20) e entram na linha `boss HH:00: ...`
  com `ticket esperado: sim/não`. Consulta: `__uoAuto.bossLugares()` ou `__uoAuto.bossLugares('Nome')`.
- **R-v87-3 escolha por desempenho**: sem `personagemGauntlet`, vai ao boss quem tem a melhor média de lugar/total (últimos 6, mínimo 3), se for 15 pontos ou mais melhor que o de maior nível.
  Sem dados = maior nível, como antes. `__uoAuto.set({ bossPorDesempenho: false })` desliga.
- **R-v87-4 energia no boss (só registro)**: `boss HH:00: energia de X N min (barra|estimada), nível, tickets`, 1 vez por boss e personagem (às :55, com o Entrar desligado ou com o aviso do
  jogo); a última leitura antes de entrar vai para o resumo e para o alerta de ticket. Nenhum limite mudou.
- **R-v87-5 alerta de ticket**: traz a regra do jogo e o lugar (`seu lugar: #N de M` ou `lugar não lido`). Corrigido o texto que dizia que entrar no boss dá o ticket.
- **R-v87-6 penalidade de nível**: `penalidade de nível no grupo de X: −N%`, 1x/h por grupo. Só registro: o XP esperado já desconta a penalidade desde a v5.9.26 (atributo do card).
- **R-v87-7 personagem seu com tag**: '[SA] Elentari' vale como Elentari em `ehMeu` (teleporte, regras de morte, juntar personagens).
- **R-v87-8 auditoria**: veto de dificuldade só registra (saiu o cálculo sem efeito; agora sai 1 linha por sessão em toda caçada própria do script); filtros do boss numa função só
  (`elegivelBoss`); removidas as chaves sem uso `loot`, `armaDoPersonagem` e `difMaxDuoProprio`; cabeçalho e README atualizados.

API `window.__uoAuto`: mesmas chaves da v8.6 e novas `bossLugares`, `_lerLugar`, `_ehMeu`, `_elegivelBoss`, `_candidatoTickets`, `_penTexto` (lista em tests/api-v87.json).

## v8.6 (22/12)

Achados de 21-22/12: a Elentari (machado) comprou 3.472 flechas em 5 min com o consumo de outro personagem; pedidos ao grupo dela repetidos a cada 5 min; dois personagens
entraram no boss das 08h e não receberam ticket, sem pista do motivo. Mudanças marcadas com `v8.6` no script.

- **R-v86-1 nome inválido**: texto de carregamento ('in world', 'Placing...', 'Colocando...', 'Reading the map', 'Lendo o mapa') ou nome fora de letras/dígitos com 3 a 20 caracteres vale como
  'sem personagem': nada é gravado por personagem e sai `ignorando nome inválido ("..."): carregando` 1x/h. Nome com espaço ou hífen vale se já for conhecido (tela de personagens, `meus`, `amigos`).
  Na carga, as chaves `uoAuto.*` de nome inválido são apagadas e contadas no log; nome desconhecido com espaço ou hífen não é apagado.
- **R-v86-2 munição**: flecha só com arco na mão, bolt só com besta. Outra arma, ou arma ainda não lida = não compra, não é essencial e o aviso do jogo é ignorado.
- **R-v86-3 teto de consumo** (por hora): munição 3000, poções e bandagem 600, reagentes 1500, outros 2000. Acima disso, ou queda de mais de 90% em menos de 10 min sem compra/reparo, a medição
  do item é descartada (`consumo absurdo descartado`, 1x/h por item). Valores absurdos já gravados são limitados ao teto; a compra usa a taxa limitada (os estoques mínimos continuam).
- **R-v86-4 pedidos a personagem seu**: quem não aceitou fica 20 min sem pedidos (`cfg.liderRuimMeuMin`), 40 min no 3º não aceite seguido em 1 h. Vale também para grupo parado há 5 min, para grupo 1/6
  visto por mais de 10 min sem ninguém entrar e para o 'juntar meus personagens'. Entrar no grupo zera a sequência. Líder escolhido por você ou herdado nunca é ignorado (também os de fora).
- **R-v86-5 tela de vitória**: o texto é lido antes de fechar (`boss: tela de vitória: ...`, até 400 caracteres) e guardado em `uoAuto.bossVitoria.<nome>` (até 1500; `__uoAuto.bossVitoria()`).
- **R-v86-6 aviso de pausa**: o selo vermelho (hh:50 a hh:05) tem 'retomar agora' clicável. O script continua sem retomar sozinho.
- **R-v86-7 resumo por boss**: `boss HH:00: entrou sim, mortes n, reentradas n, ticket ?` depois de 'boss terminou'; o ticket sai depois em `boss HH:00: ticket recebido/não subiu`.
- **R-v86-9 ticket que não subiu**: o alerta traz também o painel lido antes de entrar e o texto da tela de vitória desse boss. Nenhuma decisão de entrada mudou.

API `window.__uoAuto`: mesmas chaves da v8.5 e novas `bossVitoria`, `_municaoInutil`, `_taxas`, `_meuIgnorado`, `_nome` (lista em tests/api-v86.json).

## v8.5 (21/12)

Achados de 21/12: Stornhad morreu no Terathan easy que o 'dificuldade ao vivo' subiu para pesadelo; 4 bosses perdidos por pausa manual, 1 por jogo travado no carregamento e
1 entrada sem ticket. Mudanças marcadas com `v8.5` no script.

- **R-v85-1 veto de dificuldade com a caçada em andamento**: o bloco 'DIFICULDADE AO VIVO' (v5.9.16) não clica mais em nada, nem para subir nem para descer; `cfg.difAoVivo` passa a `false`
  e é ignorado (veto fixo). A dificuldade é escolhida só ao abrir a caçada; se a saída da caçada anterior falhar, a abertura também não clica. Registro:
  'veto: não mudo a dificuldade com a caçada em andamento (era X)', 1 vez por sessão e personagem (no máx. 1/h entre recargas).
- **R-v85-2 aviso de pausa antes do boss**: com o script pausado por você, de hh:50 em diante sai 1 ALERTA por boss (log e webhook) e o selo fica vermelho até hh:05 ou até retomar.
  O script nunca retoma sozinho. Fora disso o selo pausado mostra 'pausado há Xh Ym'.
- **R-v85-3 recarga rápida no boss**: de hh:58 a hh:05, mais de 45 s preso no carregamento recarrega já (90 s entre recargas, em vez de 5 min e 10 min). Conta como 'carregamento preso':
  com 2 na última hora volta a valer só a lógica de janela escondida.
- **R-v85-4 ticket que não subiu**: guarda o contador do horário antes de entrar e confere 90 s depois do correio resgatado (ou 3 min depois de 'boss terminou').
  Não subiu = 'ALERTA: entrou no boss das HH:00 mas o ticket desse boss não subiu (painel: ...)', 1 vez por boss; subiu = 'ticket do boss das HH:00 recebido'
  (também se subir só depois do alerta, quando o correio for resgatado). O Dark Father não é conferido (gasta tickets, não dá um). Nenhuma decisão de entrada mudou.

API `window.__uoAuto`: mesmas chaves da v8.4 e novas de diagnóstico (`_vetoDif`, `_avisoPausa`, `_amostra`, `_recargaBoss`, `_conferirTicket`; lista em tests/api-v85.json).

## v8.4 (20/12)

Correções da auditoria completa da v8.3 (relatórios em /home/claude/auditoria/parte1–parte4.md). Mudanças cirúrgicas marcadas com `/* v8.4: ... */` no script.
Decisões do dono (20/12): **D1** grupo escolhido por você é absoluto, também parado; **D2** o veto fixo de caçada própria vale de verdade já nesta versão.

**Boss (o das 16h ficou dias sem ninguém entrar)**
- **B1** (parte4 A1, parte2 A2): a saída da caçada antes do boss começa às **:59:25** (era :59:40, depois de a janela abrir às :59:30); o tick rápido de 1 s também começa às :59:25.
  O `cuidarBoss` ainda caçando sai pelo `sairDaCacaEsperar` (confirma o 'Leave in') e **não conta tentativa**; Entrar desligado não conta tentativa (segura o ciclo até 3 min);
  no máximo 1 clique em Entrar a cada 2 s. O aviso 'saia da caça' do jogo também usa o `sairDaCacaEsperar` (antes um `.hunt-stop` cru).
- **B2** (parte2 A1): nível ilegível logo depois do login não grava mais `tentBoss = 99`: espera 3 ciclos, depois usa o nível gravado do personagem; sem nenhum, tenta no próximo ciclo.
- **B3** (parte2 A3a): `tentBoss`/`reentradas` zeram na troca de personagem; o `forcar` (troca para o boss / volta pós-boss) só é apagado quando a entrada se confirma
  (vale até 20 min; a espera de ~3 min do mesmo personagem após 'already in the world' continua).
- **B4** (parte2 A4): o diálogo de tickets só é o Dark Father na hora do DF; fora dela, botão desligado não pula a janela (registra o texto 1x, fecha e tenta de novo).
- **B5** (parte3 M2, parte1 M6): `energiaMin()` entende '45m', '1d 2h', '59s', '∞'/'Full' (= 1440) e devolve null para o que não entende (nunca 0);
  energia ilegível não tira o personagem logado do boss (`?? Infinity` no personagem do boss e no aviso de ticket).
- **B6** (parte4 M1): **zona de silêncio** de hh:56 até o fim da janela do boss (`quietoBoss()`, sobre `pertoDoBossTp`/`janelaBoss`): guilda, amigos, juntarMeus, guilda sozinho,
  coleta, reabastecer, correio, Prey e diária não rodam ('boss perto: X fica para depois do boss', 1x/5 min). Acaba antes se o boss desta janela já terminou para o personagem.
- **B7** (parte4 A4): perto do boss (hh:50 até o fim da janela) a espera pela janela visível (`esperarVisivel`) segura no máximo 60 s (antes até 30 min).
- **B8** (parte2 A5/A6/M3): o painel de virtudes é o gump com `[data-virtude]` (nunca o chat), espera até 4 s por ele; menu 'Character' ou 'Personagem'.
  O OK 'de morte' só é clicado na janela de morte (`.hunt-death-gump` ou diálogo com 'You died'/'morreu'/'morte') e nunca num diálogo com destruir/descartar/vender.
- **B9** (parte3 M3, parte1 M10): 5/5 tickets lido há mais de 20 h vale como desconhecido; `data-boss-df-tickets=""` não vira 0.

**Grupo do usuário (absoluto)**
- **G1** `sairDoGrupo(motivo)` tem trava própria: com grupo escolhido por você (ou caçada sua/herdada) só sai por 'usuario', 'boss' ou 'fim'; senão fica e registra
  'mantenho o grupo escolhido por você (motivo)' 1x/10 min. Chamadores revistos: 2 mortes em 10 min no seu grupo não apagam `grupoUsuario` nem marcam o líder (parte2 C1);
  falta de equipamento não sai do seu grupo (C2); convite não é aceito estando no seu grupo como membro (C3); juntarAmigos (parte4 C1), juntarMeus e guilda sozinho (C2),
  missão (C3), sairFacil (M7), acima do nível e líder na cidade respeitam grupo/caçada sua.
- **D1** (parte3 A4): grupo escolhido por você parado não é mais abandonado após 15 min: 'ALERTA: grupo escolhido parado há N min (mantenho)' 1x/30 min.
- **G2** (parte3 A3): nomes de líder comparados com `semTag` dos dois lados ('[ATR] Rion' x 'Rion') em grupoDoUsuario, infoCard (usuario/herdado), herança, reavaliação e detectarEscolhaUsuario.
- **G3** (parte3 A2, parte4 M2): o grupo que o script deixa por morte fica em `ultimoGrupo` (com `sair: true`) e `pedidos`; 15 min depois de morrer (ou na pausa pós-morte)
  nada vira 'escolhido por você'; missão, guilda sozinho e juntarMeus gravam `pedidos`/`ultimoGrupo`.
- **G4** (parte3 A1): `proprioAberto.<nome>` volta a ser gravado (estava dentro de um comentário desde a v8.2): disjuntor v7.3 e R3 (morte na caçada própria com 2+ pessoas) voltam a contar.

**Segurança / regras do dono**
- **D2** (parte1 C2, parte3 C1): **veto fixo** de caçada própria (dragões/drakes/wyrms/wyverns, lançadores de magia, gargoyles; Terathan não) age sempre, também com
  `modoObservacao: true`, em `melhorCaca` e na confirmação do spawn. R3 (aprendido por morte), R4 (perfis) e R5 (pausa) continuam sob o modo observação.
  Não mexe em grupo de terceiros, grupo/caçada escolhida por você, `cacaFixa` nem no fallback Terathan. `vetoCacadaPropria.ativo: false` ainda desliga.
- **S1** (parte1 C1): mago ('mage', 'Mago', 'Mage/…') e classe desconhecida não compram bandagem por nenhum caminho (inclusive `listaDeCompras0`).
- **S2** (parte1 A1, parte4 A3): o teleporte de volta ao grupo (reabastecimento, reavaliação, coleta) usa `voltarAoGrupo()` com as travas do tratarPrompts (`podeTeleportar()`:
  pausa pós-morte, :58–:03, virtudes pendentes depois da morte, morte recente, fantasma, Test build), botão fora da Test build e confirmação pelo `data-party-onde`.
- **S3** (parte1 A2/A3/A4/M1): leitura de suprimentos vazia/falha não compra nada (log 1x/h); sem saldo (loja ou topo) ou preço legível não compra; o botão de ação da loja
  só é clicado se disser Buy/Comprar; a aba de reparo nunca é o 'Repair all'.
- **S4** (parte1 M2): com Compassion/Spirituality pendentes, item não essencial não gasta abaixo de `reservaOuro`; o essencial segue com `ouroMinimo`.

**Higiene**
- **H1** (parte1 M7/M3): configuração corrompida cai nos padrões (ALERTA; o texto antigo fica em `uoAuto.cfg.corrompida`); o worker de timers apaga os timers concluídos/cancelados.
- **H2** (parte2 M6, parte4 B2): removidos `checarMorte` e o decaimento de `cfg.ajusteMorte` (ninguém lia); o ajuste por personagem (`ajusteChar`) não mudou.
- **H3** (parte4 A2): o selo de dono da aba é renovado também dentro das esperas do ciclo (1x/5 s), para outra aba da mesma conta não assumir no meio de uma rotina longa.

API `window.__uoAuto`: mesmas chaves da v8.3 e novas (`_podeTeleportar`, `_voltarAoGrupo`, `_quietoBoss`, `_vetoFixo`, `_sairDoGrupo`, `_energiaMin`, `_ticketsDF`, `_usaBandagem`, `_comprar`; lista em tests/api-v84.json).
Sem venda, descarte, banco ou distribuição de pontos; sem clicar em 'Test build'; grupos escolhidos por você continuam absolutos.

## v8.3 (20/12)

Leitura do painel DOOM GAUNTLET na VIP (20/12 20:25): "Server time: 20:25 GMT-3 Artifact chance: 3.08% ? 04:00 1 08:00 5 12:00 1 16:00 0 20:00 1 00:00 4/5" = tickets de cada boss
(04h:1, 08h:5, 12h:1, 16h:0, 20h:1) e o **Dark Father às 00:00** com 4/5 (falta o ticket das 16h). O script tinha `HORA_DF = 16` (v5.9.18): às 16h exigia 5/5, ninguém tinha, ninguém
entrava no boss das 16h e o ticket das 16h nunca vinha (ciclo, 'faz dias que não entro no boss das 16h'); às 00h escolhia sem olhar tickets; e o aviso da v7.8 dava ALERTA para toda hora de boss.
- **hora do Dark Father lida do jogo (R1)**: `horaDF()` lê o painel (`.boss-gauntlet`/`.boss-aviso`/`[data-boss-aviso]`/`.boss-info`…): o item com valor 'N/5' é o DF; guarda em `uoAuto.bossDF.hora`
  (log 'Dark Father: hora lida do painel do boss = 00:00' quando muda). Sem o painel: último valor guardado; sem ele, 0 (meia-noite). Hora 0 tratada como valor (sem `||`/falsy);
  a decisão usa `proximoBossH()` (às 23:59:30 a janela já é do boss das 00h).
- **bosses das 04/08/12/16/20h (R2)**: entram sempre com o de maior nível com energia (nível mínimo etc. como antes), sem olhar tickets: é entrar neles que dá o ticket.
- **boss das 00h / Dark Father (R3)**: só vai quem tem 5/5; entre esses, o de maior nível (mesmo que não seja o maior da conta). Ninguém com 5/5 conhecido: ninguém sai da caçada
  ('Dark Father: nenhum personagem com 5/5 tickets conhecido …', 1x/30 min) e o personagem logado não tenta entrar (com o painel aberto relê os tickets antes de decidir;
  tickets desconhecidos e ninguém da conta com 5/5: 'Dark Father: tickets de X desconhecidos e ninguém da conta com 5/5 conhecido: não entro').
- **aviso antecipado (R4)**: o aviso/ALERTA de ticket da v7.8 vale só para a hora do DF. Nova linha informativa (não é ALERTA), 1x/h por personagem, quando o painel mostra hora de boss
  com 0 ticket: 'tickets de boss de X: faltam 1 (16:00); entrar nesse boss dá o ticket. Dark Father às 00:00 com 4/5'.
- **leitura de tickets (R5)**: `lerTickets` continua lendo `[data-boss-df-tickets]` (prioridade; sem ele usa o 'N/5' do painel) e grava também, por personagem, `tickets[nome].porHora`
  ({ 4: 1, 8: 5, 12: 1, 16: 0, 20: 1 }) e `tPorHora`. `ticketsDF` não mudou.

API `window.__uoAuto`: mesmas chaves da v8.2 e novas (`_horaDF`, `_lerPainelBoss`; lista em tests/api-v83.json).
Sem venda, descarte, banco ou distribuição de pontos; sem clicar em 'Test build'; grupos escolhidos por você continuam absolutos.

## v8.2 (20/12)

Pedido do usuário (20/12 08:08): "Se não tem uma hunt boa, ele pode abrir uma Terathan easy, isso ele aguenta sozinho. Magos aguentam isso sozinho, especialmente se chamar um char da conta suporte (ZeMarreta ou ZERO) junto."
- **exceção 'Terathan easy' (R10, `cfg.fallbackTerathan = { ativo, personagens: ['mago','arqueiro'], dif: 'easy', familia: 'terathan', esperaSuporteMin: 10, margemNivel: 5, suporte: ['ZeMarreta','ZERO'] }`)**:
  quem não caça sozinho (perfil mago/arqueiro da v8.1 ou `cfg.semSolo`, como o Stornhad) e não achou grupo público adequado, no lugar de passar a vez/esperar, abre caçada própria
  PÚBLICA só de Terathan na dificuldade easy ('facil' do script), sem faixa mínima de nível (para o suporte poder entrar). Só se: papel/nome em `personagens`; família fora do veto
  da v8.1 (lista R2, aprendido por morte R3, spawn já visto R2 b); rec da caçada (e da ficha do jogo, se lida) <= nível + 5; fora da pausa pós-morte (R5), do disjuntor de solo (v7.7),
  do disjuntor de grupo próprio (v7.3) e da família evitada por mortes (v7.5). ANTES de confirmar, criatura vetada nascendo na janela = não abre (marca por 12 h) e segue o fluxo antigo.
  Log 'fallback: sem grupo adequado; abro Terathan easy público (X, rec N)' (1x/10 min); motivo de não abrir: 'fallback: não abro Terathan easy para X (...)' (1x/10 min).
  Com a caçada de fallback aberta e 1 pessoa, o `semSoloNaCaca` não tira o personagem por 10 min (espera o suporte); depois, sozinho, volta ao fluxo antigo (sai e procura grupo).
  Mesma chave da v8.1: com `modoObservacao: true` só registra '[obs] teria aberto Terathan easy (fallback): ...' e mantém o fluxo antigo.
- **suporte**: ZeMarreta/ZERO (`fallbackTerathan.suporte`) dão prioridade ao grupo público de um personagem seu sozinho em Terathan easy (logo depois de grupo escolhido por você/herdado;
  sem comparar XP nem penalidade, também no 'juntando meus personagens'); grupo escolhido por você e boss continuam acima. Sem comunicação entre abas (só a lista pública do jogo).
- **reavaliação ao recuperar a proteção (R11, `cfg.reavaliaAoProteger: true`)**: 'nenhum grupo público adequado' com virtudes pendentes (o filtro só aceita amigo/guilda/meu com 3+) marca a causa;
  quando a pendência zera ('protegido de novo'), zera a espera de 2 min e o ocioso: 'protegido: reavalio os grupos agora' e procura no próximo ciclo (Stornhad 20/12: 08:04:17 sem grupo,
  08:04:27 protegido). Nenhum filtro de segurança mudou.

API `window.__uoAuto`: mesmas chaves da v8.1 e novas (`_fallbackTerathan` diagnóstico, `_abrirFallback`, `_grupoFallback`, `_protegidoDeNovo`; lista em tests/api-v82.json).
Sem venda, descarte, banco ou distribuição de pontos; sem clicar em 'Test build'; grupos escolhidos por você continuam absolutos.

## v8.1 (20/12)

Leitura da tela real do jogo em 20/12 (fixtures `tests/fixtures/party-cards.html` e `tests/fixtures/hunts-jogo.json`) e as 19 mortes de 19/12 (13 em caçada própria/sozinho):
- **teleporte validado (R1, `cfg.tpValidar`, age sempre)**: o jogo não mostra mais 'x N y N', então `posAtual()` devolvia '' e todo clique em Teleport contava como entrada
  ('teleportou para o líder (posição ? -> ?)' 5x em 40 s na Free). Agora o lugar vem do `data-party-onde` dos cartões do grupo: antes do clique lê o do líder e o meu (`.party-eu`);
  depois espera até ~8 s (1 leitura/s) o líder virar `comigo` e eu `caca`. Virou = entrada (conta no disjuntor de 4 em 4 min como antes); não virou = 'sem efeito' (3 seguidos: regra de
  sempre; grupo escolhido por você nunca é abandonado, espera 5 min). Valor fora de {comigo, outra, cidade, caca} = 'não confirmado' (sem efeito) e 'valor novo de party-onde: X' 1x por valor.
  No máx. 1 clique em Teleport por 60 s por personagem. `posAtual()` continua como alternativa quando houver x/y na tela.
- **janela 'Test build' (R9)**: o script nunca clica nela nem a fecha (nem em 'Restart session'/'Stop test'); com ela aberta não clica em Teleport ('janela Test build aberta: aguardando', 1x/30 min).
- **sentinelas de leitura (R7, `cfg.sentinelas`, age sempre)**: 1x/min confere os cartões do grupo com `data-party-onde`, a lista de monstros da janela HUNT (aba NEW HUNT aberta) e a energia
  (`[data-party-energia]` ou o tempo de energia do retrato). Faltando por 3+ min: 'ALERTA: leitura X falhou há N min' (1x/h por item, mesmo caminho do webhook). `__uoAuto.saude()` mostra o estado.
- **MODO OBSERVAÇÃO (R6, `cfg.modoObservacao: true` por padrão)**: as regras abaixo só registram '[obs] teria vetado ...' / '[obs] teria esperado ...' (1x/10 min por motivo) até
  `__uoAuto.set({ modoObservacao: false })`. Valem só para caçada própria aberta pelo script; grupo de outros players, grupo/caçada escolhido por você, `cacaFixa` e boss não mudam:
  - **veto de caçada própria (R2, `cfg.vetoCacadaPropria = { ativo, familias }`)**: semente drake/dragon/wyrm/wyvern, mage/lich/daemon/shaman/necromancer/sorcerer/wizard/spectre, gargoyle
    (Terathan não). Compara (sem maiúsculas, por trecho) a família, o card, o texto do card ('Drake ★ Destard') e as criaturas que nascem até a dificuldade (lidas no '?'); e, ANTES de
    confirmar, as criaturas que a janela da caçada escolhida mostra ('Troll ×1 Ogre ×3'). Vetada: escolhe a próxima permitida; nenhuma: fluxo do sem-solo (passa a vez ou espera).
    Log 'veto: não abro caçada própria de X (família Y: termo)';
  - **aprendizado por morte (R3, `cfg.vetoAprendeMorte`)**: morte em caçada própria (solo ou grupo aberto pelo script) veta a família para ESSE personagem por 12 h (`uoAuto.vetoFam.<nome>`);
  - **perfis (R4, `cfg.perfisAtivo`, `cfg.perfis`)**: nome -> { papel, podeSolo, veto, aceitaGrupoDesconhecido }; sem perfil, pela classe: mago/arqueiro nunca abrem caçada própria
    (mesmo fluxo do `semSolo` da v7.7), guerreiro (tank) só com recomendado <= nível - 5 enquanto o grupo tiver menos de 3. Stornhad continua em `semSolo`;
  - **pausa pós-morte (R5, `cfg.pausaPosMorteMin: 2`)**: sem NOVA caçada própria por 2 min depois de morrer (conta da mesma morte da pausa de 2 min existente; não soma; 0 desliga).
- **registro de mortes (R8)**: `uoAuto.mortes.v2` (até 200) com { t, nome, familia, area, tamGrupo, propria, nivel, difRec, virtudesAtivas, lider, grupoUsuario, xp };
  `__uoAuto.resumoMortes(dias = 3)` devolve total, por personagem, por família, % caçada própria x terceiros e perda de XP somada (mortes simuladas ficam de fora).

API `window.__uoAuto`: mesmas chaves da v8.0 e novas (`resumoMortes`, `saude`, `_sentinelas`, `_lerOnde`, `_testBuild`, `_motivoVeto`, `_perfil`, `_regrasAbrir`, `_lerSpawn`,
`_melhorCacaSemRegras`; lista em tests/api-v81.json). Mesmos textos de log antigos. Sem venda, descarte, banco ou distribuição de pontos.

## v8.0 (18/12)

Correção de duas falhas encadeadas vistas na conta Free (log de 18/12 15:03–15:12, v7.9):
- **leitura do corpo com rótulo de slot como nome de peça**: na Free o jogo escreve no aria-label/title de cada slot o rótulo GENÉRICO do tipo de slot em inglês ('Gloves', 'Left hand',
  'Right hand', 'Ring', 'Helm', 'Chest', 'Pants', 'Necklace', 'Arms', 'Bracelet'), preenchido ou não. O `nomeDoSlot` da v7.8 só rejeitava rótulos em português e padrões 'slot/layer/vazio',
  então aceitava 'Left hand' como nome da peça e descartava o tooltip certo ('Gnarled staff' não casava com 'Left hand'): 'MagoMerDin está sem cajado' falso e 'passo a vez'. Agora:
  - rótulos genéricos de slot (inglês e português; comparação do texto inteiro, sem diferenciar maiúsculas) são rejeitados no slot e o nome vem do tooltip do slot (v7.6/v7.8, com a proteção
    de tooltip velho). 'Leather gloves' ou 'Gnarled staff' continuam valendo. Rótulos que também podem ser nome real ('Ring', 'Robe', 'Boots'...) são rejeitados no slot, mas o tooltip 'Ring' vale;
  - leitura em que mais da metade dos nomes são rótulos genéricos (com 2+ rótulos que nunca são nome de peça) = 'leitura inválida do corpo' (1 log por ciclo, relida após 20 s, sem falta nem ALERTA);
    snapshots antigos assim não viram 'falta de equipamento conhecida'.
- **passar a vez para personagem sem energia** (Elentari com 0h00 entrando a cada 3 min):
  - energia conhecida por personagem (`uoAuto.energiaChars`, gravada a cada ciclo; recarga estimada igual à regra dos zerados, 60 min em 3 h; leitura de mais de 12 h não vale);
  - falta de equipamento só passa a vez a quem tem energia ≥ `energiaMinimaVoltar` e não está travado; sem candidato válido FICA com o atual, sem caçar
    ('X sem equipamento: nenhum outro personagem com energia para passar a vez; fico com X…', 1x/10 min); confere, veste, conserta e o ALERTA da falta real segue como antes;
  - tela de personagens: candidato sem energia nunca é escolhido; se o atual está sem energia e o outro com energia só está travado por equipamento, entra o outro (reconfere no login)
    em vez de voltar ao mesmo sem energia; todos sem energia = descanso de sempre;
  - energia zerada sem nenhum outro com energia: descansa no atual (antes saía e voltava com o mesmo a cada 3 min quando ele não era o de maior nível).
- registro: 'troca: não passo a vez para X (energia 0h00)' (máx. 1x/10 min por personagem).

Mesmas chaves `uoAuto.*` (nova: `energiaChars`, `t.logSemEnergia`, `t.logFicoSemEquip.<nome>`), mesma API `window.__uoAuto`, mesmos textos de log. Sem venda, descarte, banco ou distribuição de pontos.

## v7.9 (18/12)

Limpeza sem mudança de comportamento:
- histórico de mudanças do cabeçalho movido para este CHANGELOG.md (texto integral, por versão); no script ficou um cabeçalho curto (o que faz, como instalar, metas, índice de seções);
- banners de seção `/* ===== NOME ===== */` e índice de seções no topo, só como comentários (nenhuma função mudou de lugar; ordem de inicialização igual);
- código morto removido (provado sem uso por grep no script e em tests/, por análise de escopo/alcance e pelo ESLint):
  - chave duplicada `_melhorCaca: n => melhorCaca(n)` no objeto da API `window.__uoAuto` (a mesma chave aparecia duas vezes com o mesmo valor; a 2ª só sobrescrevia a 1ª com uma função idêntica — a chave `_melhorCaca` continua exposta);
- nada mais foi removido: a análise não achou função, constante ou ramo sem uso. Chaves de cfg sem leitura no código (`loot`, `armaDoPersonagem`) foram mantidas de propósito (ficam no cfg salvo no navegador e em `__uoAuto.cfg`);
- mesmas chaves de localStorage `uoAuto.*`, mesmos textos de log, mesma API `window.__uoAuto`.

Sem venda, descarte, banco ou distribuição de pontos.

## v7.8 (18/12)

```text
  /* v7.8 (18/12): 1) leitura do corpo: a v7.7 lia o nome da peça no PRIMEIRO tooltip visível da página (q('.item-tooltip')). O cliqueReal da v7.6 (vestir da mochila) passa o mouse
        no item e nunca tirava (sem pointerleave/mouseleave): o tooltip velho ficava aberto e todos os slots do corpo saíam com o mesmo nome ('Ring'), gerando 'sem cajado' falso no Stornhad
        (18/12 08:59). Agora: depois de cada cliqueReal/hover o script dispara pointerout/pointerleave/mouseout/mouseleave (sem clicar em nada) e espera o tooltip sumir; o nome vem do próprio slot
        (aria-label/title/alt do item dentro dele) e o tooltip só vale se for novo (apareceu ou mudou depois do hover deste slot) e casar com o slot. Travas: leitura implausível (3+ slots com o
        mesmo nome ou todos iguais) = 'leitura inválida do corpo' (1 log por ciclo, relida após 20 s, nunca vira ALERTA nem falta, campo leituraInvalida no snapshot); 3 min depois de vestir
        a falta só vale com leitura válida e a peça fora da mochila; ALERTA de falta só com 2 leituras válidas seguidas, separadas por 20 s ou mais.
     2) tickets do boss: ~60 min antes de cada boss (00, 04, 08, 12, 16, 20) confere os tickets do personagem do boss (leitura de tickets existente; painel do boss aberto no máx. 1x por boss,
        só fora de ação crítica). Faltando: 'boss das hh: faltam tickets (n/5) em X; aviso antecipado', ALERTA no máx. 1x/h por conta, e registra outro personagem com 5/5 e nível mínimo.
        A regra de quem entra no boss não mudou.
     3) troca de personagem: alvo com falta de equipamento conhecida (últimas 6 h, não resolvida, leitura válida) é pulado ('troca: pulei X (falta de equipamento conhecida: peça)');
        todos com falta = troca mesmo assim com log. Usa só dados gravados. Boss: regra atual, só registra o aviso.
     Sem venda, descarte, banco ou distribuição de pontos. */
```

## v7.7 (17/12)

```text
  /* v7.7 (17/12): 1) sem solo: cfg.semSolo (padrão ['Stornhad']; migração só acrescenta a chave se não existir) = nunca abre caçada própria nem fica caçando com 1 pessoa (nem no grupo de 1 que
        o próprio script abriu); grupo que cai para 1 = sai e procura. Sem grupo adequado: busca ampla extra (líder até 10 níveis mais baixo, +20 de penalidade, família fraca aceita; família evitada
        por mortes, nivelProtecao e a regra 'sem virtudes só guilda/amigo com 3+' continuam), depois passa a vez a outro personagem livre com energia (intervaloTroca) e, sem outro, espera na cidade
        reavaliando a cada 2 min ('sem grupo: X não caça sozinho; aguardando' 1x/10 min, ALERTA 1x/h; parada legítima para o vigia). Caçada/grupo escolhido por você não é mexido
        (grupoUsuario; caçada própria começada com o script pausado e retomada conta como sua).
     2) disjuntor de solo (todos): a morte guarda grupo (tamanho) e solo no mortes.hist; 2 mortes com ≤1 pessoa em 30 min = sem caçada própria por 60 min (mesmo fluxo do semSolo), ALERTA 1x/h.
     3) custo da morte: com 2 mortes em 30 min, caça conservadora e sem grupo, a Spirituality (28.500 gp) fica adiada até entrar num grupo; Compassion segue sendo comprada na hora.
        Regra antiga mantida: sem Compassion/Spirituality só entra em grupo de guilda/amigo/seu com 3+; no boss nada é adiado.
     Sem venda, descarte, banco ou distribuição de pontos. */
```

## v7.6 (16/12)

```text
  /* v7.6 (16/12): 1) vestir da mochila: o clique simples no item da mochila não abre o menu do item no jogo real. Novo cliqueReal(el): pointerover, pointerenter, mouseover, mouseenter,
        pointerdown, mousedown, pointerup, mouseup e click no centro do elemento; usado em todo clique em item/slot (mochila e boneco). Espera o menu (.item-bag-menu, flutuante) até 1,5 s
        e clica só 'Equip'. Menu que não abre = 1 tentativa com contextmenu e depois 'sem menu: X' (NÃO dispara conserto); só 'sem botão Equip: X' com o menu aberto indica peça quebrada.
        Mochila fechada/que não abriu é registrada à parte ('mochila fechada/não abriu'), nunca como 'não achei na mochila'. vis() aceita elemento flutuante (offsetParent null com tamanho na tela).
     2) janelas: o fim do ciclo NÃO fecha nada com o script pausado (ou cópia encerrada) nem até 90 s depois de qualquer clique/tecla/rolagem real do usuário (event.isTrusted);
        janela que surge logo depois de uma entrada real fica marcada como do usuário e nunca é fechada pelo script. Mantida a regra antiga (só fecha janela nova do ciclo, dos tipos do script)
        por ser a mais simples e segura; document.hasFocus() não foi usado (a entrada real já cobre o usuário interagindo).
     3) abrirMochila: mochila que já estava aberta sem o script abrir conta como do usuário e não é fechada.
     Sem venda, descarte, banco ou distribuição de pontos. */
```

## v7.5 (16/12)

```text
  /* v7.5 (16/12): 1) conserto e vestir: falta real com as peças na mochila (ou sem botão Equip, peça com durabilidade 0) = 'Repair all' forçado no Ferreiro, Tailor e Carpenter e depois veste da mochila
        (armadura, arma e por último o escudo, só com arma de uma mão); nomes casam ignorando prefixo de qualidade (exceptional…) e caixa. No máx. 1 ciclo a cada 20 min por personagem;
        'Repair all' bloqueado = ALERTA 1x/h com o texto do botão. Sucesso libera o personagem na hora.
     2) troca de personagem: descansando ou sem energia com outro personagem da rotação livre, tenta a troca a cada 3 min (não só quando a energia zera). 'already in the world':
        registra o texto da tela uma vez, espera ~3 min e tenta o MESMO personagem (não volta para o que está sem energia); 3 falhas seguidas = ALERTA único.
     3) energia mínima: sem nenhum outro personagem disponível na rotação, volta a caçar com cfg.energiaMinimaSozinho (15) min em vez de 60.
     4) vigia: '15 min sem caçar' não recarrega em parada legítima (descanso, sem equipamento/conserto, todos bloqueados, pausa de morte, janela do boss, aguardando troca);
        registra 'parada legítima (motivo) há N min' no máx. 1x/30 min. Travamento de verdade continua recarregando.
     5) mortes: família evitada por 12 h já na 2ª morte em 12 h (cfg.mortesFamilia 2; só caçadas do script, nunca grupo seu); depois de sair de um grupo por 2 mortes em 10 min, sem grupo próprio nessa família por 60 min.
     6) falta que passa de 60 min: ALERTA 1x/h e conserto+vestir a cada 30 min (a leitura segue a cada 10 min).
     Sem venda, descarte, banco ou distribuição de pontos. */
```

## v7.4 (15/12)

```text
  /* v7.4 (15/12): 1) equipamento depois da morte: com morte há menos de cfg.equipAposMorteMin (8) min ou ainda fantasma, a falta não vale: registra uma vez 'aguardando devolução pós-morte', relê a cada 60 s
        e não passa a vez (a Elentari ficou ~1h30 parada 2x em 15/12 por falso alarme 26 s depois da morte). Só depois de 8 min ainda faltando vira falta real.
     2) falta real: reconfere a cada cfg.equipRecheckMin (10) min, tentando vestir da mochila a cada conferência; ALERTA no máx. 1 vez por hora por personagem e peça (webhook da v7.3 segue igual);
        o personagem volta a poder ser escolhido 10 min depois (antes 2 h).
     3) diagnóstico das peças sumidas (só leitura): 1 snapshot por episódio (no máx. 1 a cada 30 min) com o corpo, as peças de equipamento da mochila e se ela abriu, em uoAuto.snapEquip.<nome>.
     Sem compra, venda ou descarte de equipamento. */
```

## v7.3 (15/12)

```text
  /* v7.3 (15/12): 1) virtudes: depois de cada morte/fantasma confere TODAS (Compassion, Spirituality, Honesty, Justice), compra só as desligadas; checagem periódica a cada 30 min no máximo, antes das rotinas que encerram o ciclo.
     2) reagentes de mago: a taxa de consumo não cai com o estoque zerado (piso enquanto houve uso recente) e há um piso fixo por reagente (cfg.reagPiso, 200, reduzido pelo peso livre).
     3) disjuntor de grupo próprio parado: diagnóstico da janela da caçada; 3 seguidos = ALERTA, família evitada 1 h, passa a vez e só grupos de outros por 30 min.
     4) aviso externo opcional (cfg.webhookUrl, desligado): linhas ALERTA e resumo diário às 07:00 BRT; __uoAuto.testarWebhook().
     5) log de até 6000 linhas (corta pela metade se o armazenamento encher), diário de 30 dias com mortes/alertas/virtudes/reposições, __uoAuto.resumo(dias). */
```

## v7.1

```text
  /* v7.1: script instalado duas vezes no Tampermonkey (as duas cópias rodam na mesma janela e 'ativo' saía 2x): a cópia de versão igual ou mais nova que já está ativa vence.
     Esta cópia só substitui uma versão mais antiga; a antiga para (timers e o ciclo em andamento, pela marca 'encerrado'). */
```
