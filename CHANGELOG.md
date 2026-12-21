# CHANGELOG — UO Idle Auto (uoidle-auto.user.js)

Histórico de mudanças do userscript, do mais recente para o mais antigo. Até a v7.8 este texto ficava no comentário do topo do script;
na v7.9 foi movido para cá sem alteração (cada bloco abaixo é o comentário original, copiado na íntegra). Comentários `/* vX.Y ... */`
espalhados pelo código continuam no script, junto do trecho que explicam.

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
