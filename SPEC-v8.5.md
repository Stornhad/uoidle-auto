# SPEC v8.5 (base: v8.4, HEAD e01914f / main 52479731)

Regras fixas do projeto: versão 8.5 (sem terceira casa decimal); o script nunca vende, solta nem destrói itens; nunca clica em "Mark as spare", "Destroy", "Sell on the Auction/RMT", "Test build", "Restart session", "Stop test"; nunca distribui pontos de skill/stat/atributo; grupo escolhido pelo usuário é absoluto; pausa do usuário nunca é desfeita pelo script. Textos de log em português, no estilo atual.

## Contexto (21/12, achados reais)
- Stornhad (mago, nv 104) abriu Terathan easy (fallback); o "dificuldade ao vivo" (linha ~2977, `cfg.difAoVivo`) subiu para pesadelo com 5 no grupo e ele morreu. Usuário: "Mudar a dificuldade da caçada durante precisa ser vetado."
- Dos bosses de hoje, 4 saídas foram por pausa manual do usuário (Free e Support), 1 por jogo travado com janela escondida (VIP, 16h: saiu da caça às 15:59:25, vigia só recarregou às 16:05:13 por limite de 5 min e `ultimoReload` de 10 min) e 1 entrada sem ticket (VIP, 20h: "na arena do boss" 19:59:31, "boss terminou" 20:02:21, painel segue com 0 no slot 20:00).

## Itens

### 1. Veto de mudança de dificuldade com a caçada rodando (R-v85-1)
- Remover/neutralizar o bloco "DIFICULDADE AO VIVO" (v5.9.16, ~linhas 2977-2988): nenhum clique em `.hunt-niveis-vivos .hunt-nivel` durante a caçada, nem para subir nem para descer. `cfg.difAoVivo` passa a `false` por padrão e é ignorado (veto fixo, não configurável pela UI de config). A dificuldade é escolhida só ao abrir a caçada, como hoje.
- Garantir que nenhum outro caminho muda a dificuldade com a caçada em andamento (procurar outros usos de `hunt-nivel`); se houver, registrar e vetar também. Não mexer na escolha inicial da dificuldade ao abrir.
- Log único por sessão e por personagem: `veto: não mudo a dificuldade com a caçada em andamento (era <atual>)` na primeira vez que o bloco teria agido (modo registro, sem clicar). Sem spam (no máximo 1 por hora por personagem).

### 2. Aviso de pausa antes do boss (R-v85-2)
- Horas de boss: 0, 4, 8, 12, 16, 20 (as 6 janelas; a do Dark Father é lida do painel, mas a janela de aviso vale para todas).
- A partir de hh:50 de cada hora de boss, se o script estiver pausado pelo usuário (`estaPausado()`): (a) `log('ALERTA: script pausado e o boss das HH:00 começa em N min; retome para entrar')` uma vez por boss; (b) o badge fica vermelho com o mesmo texto até hh:05 ou até retomar. Se o webhook estiver configurado, enviar o alerta também (mesmo caminho dos outros ALERTAs).
- O script NUNCA retoma sozinho. Isso precisa rodar também com o script pausado (usar o mesmo mecanismo do diário/`amostra` por minuto que já roda pausado; conferir que o timer de boss/pausado permanece vivo na pausa).
- Pausa longa fora de boss: no badge pausado mostrar "pausado há Xh Ym". Sem log extra.

### 3. Recarga rápida quando o jogo trava no carregamento durante o boss (R-v85-3)
- No `vigia` (~linha 3085): durante a janela de boss (de hh:58 a hh:05 nas horas de boss), se `carregando` há mais de 45 s: recarregar mesmo que `ultimoReload` seja < 10 min (usar um limite próprio de 90 s entre recargas dentro da janela) e sem esperar os 5 min.
- Mantém a lógica de janela escondida: se já houve 2 "carregamento preso" na última hora (`carregPreso.n >= 2`), segue o comportamento atual (volta para tela de personagens e espera visibilidade); a recarga rápida só vale para n < 2.
- Após recarregar na janela do boss, o fluxo normal de entrada no boss (tela de boss visível, `clicou em Entrar no boss`) precisa continuar funcionando até hh:05 (hoje o ciclo de entrada é limitado por tentativas e horário; conferir e ajustar se necessário sem abrir caminho para entrar fora do horário).
- Log: `boss: jogo travado no carregamento, recarregando rápido (janela do boss)`.

### 4. Alerta de ticket que não subiu após entrar no boss (R-v85-4)
- Quando o script registra `na arena do boss` e depois `boss terminou`, guardar o horário do boss (hh) e o contador do slot daquele boss lido do painel `.boss-gauntlet` (função `lerPainelBoss`/`tickets`) antes de entrar (último valor conhecido).
- 90 s depois do `correio resgatado (tickets/prêmios)` (ou 3 min após `boss terminou` se não houver correio), reler o painel: se o slot do boss em que entrou não subiu (continua igual ou 0), `log('ALERTA: entrou no boss das HH:00 mas o ticket desse boss não subiu (painel: <texto curto do painel>)')` uma vez por boss, e atualizar `tickets` com a leitura nova. Se subiu, `log('ticket do boss das HH:00 recebido')`.
- Não mudar nenhuma decisão de entrada por causa disso (apenas alerta e registro); guardar `porHora` como hoje.

## Testes e entrega
- Novo `tests/v85.js` (jsdom, padrão dos v8x) cobrindo cada item; `tests/api-v85.json`; se necessário fixtures novas em `tests/fixtures/`.
- Mutações: provar que o teste do item 1 falha se o clique em `hunt-nivel` voltar; o do item 2 falha se o script retomar sozinho; o do item 3 falha se o limite de 10 min voltar na janela; o do item 4 falha se o alerta não sair.
- Todos os `tests/v*.js` anteriores continuam passando (v64, v70, v73 usam relógio real: rodar fora da janela de boss ou documentar). Lint com a linha do projeto. `smoke2.js` e `v22.js` com saída 0.
- CHANGELOG.md: bloco v8.5. Versão 8.5 em todos os pontos que hoje mostram 8.4. Cabeçalho `// ==UserScript==` com @version 8.5.
- Cópia final: `/home/claude/out/uoidle-auto-v8.5.user.js` (cmp idêntica ao arquivo do repo).
- NÃO fazer push nem tag; comitar localmente na branch v5.8-dev com a mensagem `v8.5: veto de dificuldade ao vivo, aviso de pausa antes do boss, recarga rápida no boss, alerta de ticket`. Quem verifica e publica é o planejador.
- Hand-back: lista curta do que mudou, o que NÃO foi feito e por quê, e qualquer dúvida de comportamento que você tenha resolvido por conta própria.
