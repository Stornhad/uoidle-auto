# SPEC v8.2 (de v8.1) — exceção "Terathan easy" para magos

Pedido do usuário (20/12 08:08): "Se não tem uma hunt boa, ele pode abrir uma Terathan easy, isso ele aguenta sozinho. Magos aguentam isso sozinho, especialmente se chamar um char da conta suporte (ZeMarreta ou ZERO) junto."
Versão SOMENTE 8.2 (@version, VERSAO, CHANGELOG bloco '## v8.2 (20/12)'). Mudanças cirúrgicas com `/* v8.2: ... */`. Mesmas regras fixas da SPEC-v8.1.md (nunca pontos de skill/stat, nunca vender/descartar, nunca clicar Test build; grupos escolhidos pelo usuário absolutos).

## Requisito
R10 `cfg.fallbackTerathan = { ativo: true, personagens: ['mago','arqueiro'] (por classe, inclui os de semSolo como Stornhad), dif: 'easy', familia: 'terathan', esperaSuporteMin: 10 }`.
Quando um personagem proibido de caçar sozinho (perfil mago/arqueiro da R4 e/ou cfg.semSolo da v7.7) NÃO achou grupo público adequado (mesmo ponto onde hoje loga 'nenhum grupo público adequado' e passa a vez/espera, `semGrupoSemSolo`), em vez de esperar ele PODE abrir caçada própria, PÚBLICA, somente de Terathan (card/área do jogo, ex.: 'Terathan Drone ★ Khaldun') na dificuldade easy (a mais fácil disponível), se:
 - a família Terathan não estiver no veto aprendido por morte desse personagem (R3) e não estiver na lista de veto R2 (Terathan não está);
 - o nível do personagem for compatível (rec da hunt <= nível+? usar o mesmo critério já usado em melhorCaca; se o easy exigir nível maior que o personagem+5, não abre);
 - a janela de spawn (R2 b) não mostrar termo vetado (dragão/gargoyle/lançador); se mostrar, não abre e segue o fluxo antigo;
 - respeita pausa pós-morte (R5) e o disjuntor de morte solo da v7.7 (2 mortes em 30 min em caçada com <=1 pessoa => sem fallback por 60 min).
Enquanto a caçada de fallback estiver aberta e o grupo tiver 1 pessoa: o `semSoloNaCaca` NÃO deve expulsar o mago durante `esperaSuporteMin` (10 min) contados da abertura; depois disso, se continuar sozinho, volta ao fluxo antigo (sai e procura grupo). Se entrar mais alguém, segue normalmente.
Chamar o suporte: o script da conta Support já entra em grupos públicos de personagens do usuário; garantir que um grupo público de fallback do mago seja candidato prioritário para ZeMarreta/ZERO (mesma prioridade de grupo do próprio usuário/amigo já existente; só não entrar se estiverem em grupo escolhido pelo usuário ou em boss). Não criar comunicação entre abas.
Modo observação (R6): com `modoObservacao: true` só loga '[obs] teria aberto Terathan easy (fallback)' e mantém o fluxo antigo. O usuário já instalou a v8.1 em observação; a exceção segue a mesma chave (age quando modoObservacao false). Chave própria `cfg.fallbackTerathan.ativo`.
Log: 'fallback: sem grupo adequado; abro Terathan easy público (X, rec N)' (<=1x/10 min).
API: adicionar `_fallbackTerathan` (diagnóstico) em api-v82.json (todas as chaves de api-v81.json + novas).

## Entregas
uoidle-auto.user.js v8.2, CHANGELOG.md, tests/v82.js (jsdom; casos: abre quando não há grupo e mago sem solo; não abre para guerreiro; não abre se veto aprendido/disjuntor/pausa; modo observação só loga; 1 pessoa não expulsa em 10 min, expulsa depois; spawn vetado impede; Stornhad em semSolo coberto), tests/api-v82.json; ajustar testes antigos que checam versão exata. Sem git commit/push, sem copiar para /home/claude/out.
Rode você: lint (/tmp/el/node_modules/.bin/eslint --no-eslintrc --env browser,es2022 --parser-options=ecmaVersion:2022 --rule no-undef:error --global GM_info,unsafeWindow uoidle-auto.user.js), todos tests/v*.js com NODE_PATH=/tmp/jt/node_modules (0 FAIL; v64/v70/v73 só falham na janela de boss hh:58–hh:03 BRT), tests/cenarios/smoke2.js e v22.js. Relate por requisito, o que não foi testado no jogo real e discordâncias.
