# SPEC v8.1 — uoidle-auto.user.js (de v8.0 para v8.1)

Repo: /home/claude/uoidle-auto (branch `v5.8-dev`; `main` espelha via `git read-tree -u --reset v5.8-dev`). Idioma dos logs e comentarios: português.
Versao: SOMENTE 8.1 (passos de .1, sem terceira casa). Atualize `@version`, `version` da API, CHANGELOG.md (bloco "## v8.1 (20/12)" no topo, mesmo estilo dos anteriores) e o cabeçalho.
Regras fixas do usuario: nunca distribuir pontos de skill/stat/atributo; o script nunca vende/descarta/destroi item nem clica em "Mark as spare", "Destroy", "Sell on the Auction/RMT"; sem banco automatico; grupos escolhidos pelo usuario sao ABSOLUTOS (nunca abandonar nem ignorar); XP vem primeiro; evitar grupos com custo; magos nao compram bandagem.
Compatibilidade: manter `window.__uoAuto` e a API (tests/api-v78.json lista as chaves; pode ADICIONAR chaves, nao remover). Nao mexer no comportamento de boss, virtudes, equipamento, energia, restock.

## Fatos lidos na tela real do jogo (20/12/2026) — usar como verdade
Fixtures: `tests/fixtures/party-cards.html` (cartões do grupo, estados A/B/C, aviso de teleporte) e `tests/fixtures/hunts-jogo.json` (lista de hunts, semente do veto, mortes de 19/12).
- Cada cartão de membro `.party-slot-card` (lider tem `.is-lead` e `.party-estrela`; o proprio personagem tem `.party-eu`) contem `span.party-onde` com `data-party-onde`: **`comigo`** = membro na MESMA area que eu; **`outra`** = em outra area (classe extra `is-longe`); **`cidade`** = na cidade; no MEU cartao (`.party-eu`) o valor `caca` significa que estou caçando. O texto do span e o nome da area (ex.: "Island 2", "In town").
- O jogo NAO mostra mais o texto "x N y N". `posAtual()` (linha ~417) procura exatamente isso e devolve '' sempre. Por isso `tratarPrompts` (linhas ~1653-1668) conta todo clique em Teleport como "entrou" (tpHist) e nunca detecta "sem efeito". Log observado na Free em 19/12: "teleportou para o líder (posição ? -> ?)" 5x em 40 s (16:14), 16:59, 20:03, 20:35.
- Aviso do jogo: "<Lider> is in another area. Teleport to the same instance?" com botoes `Teleport` e `Stay`. Aparece na janela HUNT e tambem dentro da janela de teste "Test build" (janela de teste de DPS; o script NUNCA deve clicar em "Test build", "Restart session" ou "Stop test"; se detectar a janela "Test build" aberta, nao clicar em Teleport nem fechar a janela, so logar 1x/30 min "janela Test build aberta: aguardando").
- Janela HUNT: aba NEW HUNT lista monstros como "Monstro ★ Area" (fixture hunts-jogo.json). Depois de escolhida a hunt, a janela lista os monstros que nascem ("Troll ×1 Ogre ×3 Cyclops ×3"). Janela pequena "Hunt / Session Hunting bot" mostra XP/h.
- O cartao tambem mostra penalidade de nivel `span.party-penalidade[data-party-pen]` ("Level far below the highest one hunting together: earns 10% less XP and gold") e energia `[data-party-energia]`.

## Mortes de 19/12 (Free+Support, 19 mortes, cada uma custou ~15% de um nivel): 13 em caçada propria/sozinho, 6 em grupo de terceiros. Familias: drake 4 (Elentari), gargoyle 3, Juka 3, terathan 2, minotaur scout 2.

## REQUISITOS (cada regra nova tem chave propria em cfg para ligar/desligar, valor padrao conforme abaixo)

R1 **Teleporte validado** (`cfg.tpValidar: true`). Trocar a leitura x/y pelo `data-party-onde`: antes do clique, ler o `data-party-onde` do cartao do lider e do `.party-eu`; depois do clique, aguardar ate ~8 s (poll 1 s) ate o do lider virar `comigo` e o meu virar `caca`. Se virou: sucesso (conta em tpHist como hoje). Se nao virou: "teleporte sem efeito" (tpSemEfeito++ como hoje). Estado desconhecido (valor de `data-party-onde` fora de {comigo, outra, cidade, caca}) = "não confirmado": loga UMA vez por valor ("valor novo de party-onde: X") e trata como sem efeito. No maximo 1 clique em Teleport por 60 s por personagem. Manter o disjuntor existente (4 em 4 min) e o grupo escolhido pelo usuario nunca abandonado (espera 5 min). Manter `posAtual()` como fallback so se existir x/y (nao quebrar testes antigos). Nao clicar em Teleport quando a janela "Test build" estiver aberta (ver acima).

R2 **Veto de caçada propria** (`cfg.vetoCacadaPropria: { ativo: true, familias: [...semente de hunts-jogo.json: dragoes + lancadores + gargoyles] }`, ajustavel por `__uoAuto.set`). O script NUNCA abre caçada propria (fluxo "abriu grupo público", linha ~2049, e qualquer outro que abra grupo proprio) se: (a) o nome do monstro/area da hunt candidata casar com a lista (comparacao case-insensitive por substring; Terathan NAO esta na lista), ou (b) na janela da hunt escolhida, ANTES de confirmar, a lista de monstros que nascem contiver um termo vetado. Se vetada, escolher a proxima melhor hunt nao vetada; se nao houver, esperar/passar a vez como no fluxo semSolo. Isto NAO se aplica a: entrar em grupo de outros players (continua permitido), nem a grupo escolhido pelo usuario (absoluto), nem ao boss. Log: "veto: não abro caçada própria de X (familia Y)" (<=1x/10 min por familia).

R3 **Aprendizado por morte** (`cfg.vetoAprendeMorte: true`): morte em caçada PROPRIA (grupo aberto pelo script ou solo; o registro `mortes.hist.<nome>` ja guarda `grupo` e `solo`) para uma familia adiciona a familia a um veto POR PERSONAGEM por 12 h (`LS vetoFam.<nome>`), valido so para caçadas proprias abertas pelo script (nunca para grupos de terceiros nem do usuario). Log "veto aprendido: X morreu para Y; sem caçada própria de Y por 12 h".

R4 **Perfis por personagem** (`cfg.perfis`): objeto nome -> { papel: 'tank'|'mago'|'arqueiro'|'boss', podeSolo: bool, veto: [...extras], aceitaGrupoDesconhecido: bool }. Padrao: mago/arqueiro (classe lida do personagem ou de LS chars) NUNCA abrem caçada propria (mesmo fluxo do semSolo da v7.7, reaproveitar `semSoloNaCaca`/`soloProibido`); guerreiros so abrem caçada propria com dificuldade <= recomendada-5 niveis enquanto estiverem sozinhos (grupo < 3). Nao mudar grupos escolhidos pelo usuario. Stornhad permanece em semSolo. Sem perfil configurado = comportamento padrao acima (inferido pela classe).

R5 **Pausa pos-morte** (`cfg.pausaPosMorteMin: 2`): depois de uma morte, o personagem nao abre NOVA caçada propria por 2 min (nunca 10). Respeitar a pausa ja existente de 2 min dos logs ("pausa de 2 min") sem somar.

R6 **Modo observação** (`cfg.modoObservacao: true` na v8.1 por padrao; `__uoAuto.set({modoObservacao:false})` liga as regras R2/R3/R4/R5 de verdade): enquanto ligado, essas regras NAO agem; apenas logam "[obs] teria vetado X" / "[obs] teria esperado Y" (<=1x/10 min por motivo). R1 (teleporte validado) e as sentinelas (R7) agem sempre, sao correcoes.
Chaves liga/desliga individuais: `cfg.vetoCacadaPropria.ativo`, `cfg.perfisAtivo`, `cfg.vetoAprendeMorte`, `cfg.tpValidar`, `cfg.pausaPosMorteMin` (0 desliga).

R7 **Sentinelas de leitura** (`cfg.sentinelas: true`): a cada ciclo (nao a cada tick, ex. 1x/min) conferir que os elementos essenciais existem quando deveriam: cartoes de grupo `.party-slot-card` com `span.party-onde[data-party-onde]` (quando em grupo), lista de monstros da janela HUNT (quando aberta), energia `[data-party-energia]`. Se faltar por >=3 min seguidos, `log('ALERTA: leitura X falhou ...')` (<=1x/h por item, mesmo mecanismo de ALERTA/webhook existente) e `__uoAuto.saude()` devolve o estado de cada sentinela. Valores novos de `data-party-onde` logados como em R1.

R8 **Registro estruturado de mortes**: `LS mortes.v2` (lista, max 200) com {t, nome, familia, area, tamGrupo, propria(bool: grupo aberto pelo script ou solo), nivel, difRec, virtudesAtivas(bool), lider, grupoUsuario(bool)} gravado na deteccao da morte (reaproveitar o parse de "MORTE (log do jogo)"; a familia vem do texto "morreu para X"). Novo `__uoAuto.resumoMortes(dias=3)` devolve texto curto: total, por personagem, por familia, % em caçada propria vs terceiros, perda de XP somada.

R9 **Janela de teste "Test build"**: nunca clicar nela; se aberta, ver R1.

## Entregas
1. `uoidle-auto.user.js` v8.1 (mudancas cirurgicas; nao reescrever; comentarios `/* v8.1: ... */` junto ao trecho).
2. `tests/v81.js` (jsdom, mesmo padrao de tests/v80.js): usa `tests/fixtures/party-cards.html`. Casos minimos: teleporte com sucesso (cenario A -> B apos clique simulado), sem efeito (nao muda), valor desconhecido logado 1x, limite de 1 clique/60 s, janela Test build bloqueia clique; veto de caçada propria (hunts Drake/Gargoyle/Juka Mage vetadas, Terathan e Minotaur permitidas; grupo de terceiros e do usuario nao afetados); modo observação so loga; aprendizado por morte por personagem e 12 h; perfis (mago/arqueiro nunca abrem; guerreiro limitado); pausa pos-morte; sentinelas e `saude()`; `mortes.v2` e `resumoMortes()`; API antiga intacta (comparar com tests/api-v78.json).
3. `tests/api-v81.json` (chaves da API incl. novas).
4. CHANGELOG.md v8.1.
5. Nao fazer git push nem commit (o orquestrador verifica e faz).

## Verificacao que o orquestrador vai rodar (deve passar tudo)
- Lint: `/tmp/el/node_modules/.bin/eslint --no-eslintrc --env browser,es2022 --parser-options=ecmaVersion:2022 --rule no-undef:error --global GM_info,unsafeWindow uoidle-auto.user.js`
- Todos os testes: `NODE_PATH=/tmp/jt/node_modules node tests/vXX.js` (0 FAIL); `tests/cenarios/smoke2.js` e `v22.js` (FAIL=0). v64/v70/v73 podem falhar so na janela de boss hh:58–hh:03 BRT.
- `grep -n "@version" uoidle-auto.user.js` = 8.1 e `__uoAuto.version` = 8.1.
