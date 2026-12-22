# SPEC v8.7 (base: v8.6, HEAD 3cbd2fd na v5.8-dev; main 040416e)

Regras fixas do projeto: versão 8.7 (sem terceira casa decimal); o script nunca vende, solta nem destrói itens; nunca clica em "Mark as spare", "Destroy", "Sell on the Auction/RMT", "Test build", "Restart session", "Stop test"; sem banco automático; não distribui pontos de skill/stat/atributo; grupos escolhidos pelo usuário são absolutos; nada que mude a dificuldade com a caçada em andamento; as regras R3/R4/R5 e o fallback Terathan-easy ficam em modo observação (`cfg.modoObservacao: true`, não mexer). O usuário cola o script no Tampermonkey; o arquivo final vai para `/home/claude/out/uoidle-auto-v8.7.user.js`.

## O que aprendemos do código do cliente do jogo (22/12) e por que a v8.7 existe

- Boss: os 5 bosses de sala NÃO pedem ticket para entrar; só o Dark Father (5 tickets, gastos ao entrar). O ticket de cada boss vai para a METADE de cima em dano (mínimo top 50), e cai no banco. Todo mundo que entra ganha ouro e XP. Baús só para o top 5 em dano. Chance de artefato sobe conforme o lugar em dano.
- Tela de vitória do jogo: "Your place: #N of M", "Your damage: X", "Damage by player".
- Virtude Valor: +10% de dano só contra o boss do Doom, dura 24 h, sobrevive à morte. Justice: +10% na chance de artefato do Doom. Compassion e Spirituality acabam na morte em caçada.
- Na manhã de 22/12 só a Elentari (guerreira) pegou ticket; Stornhad (mago) e ZeMarreta não: é ranking de dano, não falha de entrada.
- Verificação já feita na auditoria: as virtudes pós-morte (Compassion/Spirituality) já funcionam inclusive quando a morte só aparece no log do jogo (`MORTE (log do jogo)`, linha ~1412), então o retorno automático nativo do VIP já é coberto. NÃO mexer nesse trecho.
- Dúvida aberta (não decidir por conta própria): o texto do jogo diz que o boss automático nativo exige "5 de energia (cerca de 36 min de caça)". Não sabemos se a entrada manual também exige. O script hoje trata `energiaMin() <= 5` (minutos) como "sem energia" para o boss. Por isso o item 4 só REGISTRA, sem mudar o limite.

## Itens

### 1. Valor diário para quem pode ir ao boss (R-v87-1)
- Adicionar `'Valor'` à lista de virtudes mantidas (`cfg.virtudesNomes` padrão e `ORDEM_VIRT`), DEPOIS de Justice. Prioridade continua Compassion, Spirituality, Honesty, Justice, Valor.
- Só manter o Valor de personagens candidatos ao boss: `cfg.boss` ligado, nível >= `cfg.nivelMinBoss`, fora de `foraRotacao`. Para os demais, ignorar a virtude Valor (não comprar, não logar falha).
- Respeitar `reservaOuro`, `virtudesOuroMax` e a regra de "sem ouro" já existentes. Falta de ouro para o Valor NUNCA segura a caçada nem entra em `semProtecao()` (só Compassion/Spirituality seguram).
- Se o painel de virtudes não tiver "Valor" (nome em outro idioma), logar uma vez `virtude Valor não encontrada no painel` e seguir.
- Cuidado com a renovação: a rotina atual renova virtude ativa com menos de 35 min restantes; para Valor só renovar se faltar menos de 35 min E houver boss nas próximas 6 h (sempre há; manter simples: mesma regra das outras virtudes de 24 h).

### 2. Registrar o lugar e o dano em cada boss (R-v87-2)
- Em `registrarVitoria` (v8.6) extrair do texto `Your place: #N of M` (ou `Seu lugar`/`Sua posição` se for pt) e `Your damage: X`. Tolerar o texto que o jogo trouxer: se não casar, só deixa de registrar (nunca atrapalha o clique no OK).
- Gravar em `uoAuto.bossLugar.<nome>` um array com as últimas 20 entradas `{t, h, pos, total, dano}` (h = hora do boss em BRT). Adicionar `bossLugar` ao `RE_CHAVE_CHAR` para a limpeza de chaves inválidas continuar funcionando.
- Estender a linha de resumo `boss HH:00: ...` (v8.6 item 7) com `lugar #N/M, dano X` quando houver, e `ticket esperado: sim/não (metade de cima = lugar <= M/2)`.
- API: `__uoAuto.bossLugares(nome?)` devolve o array do personagem (ou de todos).

### 3. Personagem do boss escolhido também pelo desempenho (R-v87-3)
- Em `personagemDoBoss()` e `candidatoBossTickets()` (mesma regra nas duas): dentre os candidatos elegíveis pelas regras atuais (energia, nível mínimo, parado, sem equip, 5/5 no Dark Father), se `cfg.personagemGauntlet` está definido ele continua mandando. Senão:
  - métrica = média de `pos / total` das últimas 6 entradas de `bossLugar.<nome>` (menor é melhor); só vale com >= 3 entradas.
  - se pelo menos 2 candidatos têm métrica válida, escolher o de menor métrica, DESDE QUE seja melhor que o de maior nível por >= 0,15 (15 pontos percentuais); senão manter a regra atual (maior nível). Sem dados suficientes = regra atual.
  - logar uma vez por boss: `boss: escolhi <A> por desempenho (média #x% contra <B> y%)` ou nada se igual à regra de nível.
- Chave `cfg.bossPorDesempenho` (padrão true) para desligar. Nunca trocar o personagem no meio da janela (a escolha só vale para quem ainda não entrou).

### 4. Diagnóstico de energia nas horas de boss (R-v87-4) — SÓ REGISTRO
- Às hh:55 de cada hora de boss, e também quando o botão Entrar fica desligado ou o aviso do jogo (`[data-boss-aviso]`) aparece, logar uma linha `boss HH:00: energia de <nome> <min> min (<fonte: barra|estimada>), nível <n>, tickets <x>`. Máximo 1 vez por boss por personagem.
- Incluir a energia lida na linha-resumo do boss e no ALERTA de ticket.
- NÃO mudar nenhum limite de energia. É para descobrirmos se os bosses perdidos coincidem com energia baixa.

### 5. Explicar o ALERTA de ticket com o lugar no ranking (R-v87-5)
- No alerta `entrou no boss das HH mas o ticket desse boss não subiu`, acrescentar o texto: `(regra do jogo: só a metade de cima em dano recebe; seu lugar: #N de M)` usando o item 2; sem dado, escrever `lugar não lido`.
- Corrigir os textos errados que dizem que "entrar nesse boss dá o ticket": linha do log `tickets de boss de ...: faltam ...` (~448) e o comentário do R2/R3 (~2019). Novo texto: `o ticket vai para a metade de cima em dano`.

### 6. Penalidade de XP do grupo (R-v87-6) — CAUTELOSO
- Os cartões de grupo mostram uma penalidade `−X% XP & ouro` quando o nível do personagem está muito abaixo do líder. Se existir um ponto simples na escolha AUTOMÁTICA de grupos onde o texto do cartão (`innerText`) já é lido, extrair com `/[−-]\s*(\d+)\s*%/` perto de `XP` e multiplicar o valor esperado por `(1 - pct/100)`.
- Se não houver esse ponto simples, só LOGAR uma vez por grupo e hora `penalidade de nível no grupo de <líder>: −X%`. Nunca aplicar em grupo escolhido pelo usuário, em grupo de guilda/amigo/meu, nem mudar o veto de famílias.
- Se qualquer dúvida sobre o seletor, escolher a opção só-log e dizer no hand-back.

### 7. `ehMeu` com tag de guilda (R-v87-7)
- `ehMeu` (e quem o usa: teleporte, regras de morte, aceitar pedidos) deve comparar o nome sem a tag de guilda (`[SA] Elentari` = `Elentari`), igual ao que a v8.6 fez em `liderRuim`. Reaproveitar a função de normalização da v8.6.

## Auditoria: remover ou ajustar (R-v87-8)
Fazer com cuidado e provar com teste que nada muda de comportamento onde não está listado.
1. **Veto de dificuldade ao vivo**: confirmar com busca que nenhum caminho do código ainda CLICA para mudar a dificuldade com a caçada em andamento. Se `vetarDifAoVivo` só calcula e loga (linhas ~2889–2910), simplificar para apenas o log do veto (sem o cálculo de `ok`/`recEfetivo` que não tem efeito), mantendo `_vetoDif` na API para os testes (ajustar `tests/v85.js` se necessário). `cfg.difAoVivo = false` forçado continua.
2. **Chaves de `cfg` sem uso**: varrer todas as chaves do bloco de configuração; as que não são lidas em nenhum outro ponto do arquivo, listar no hand-back e remover SÓ as que forem claramente mortas (não remover chave que um usuário pode ter salva e que o código ainda lê com `??`).
3. **Comentários desatualizados**: o cabeçalho do arquivo (linhas ~1–48) e o README devem descrever a v8.7 e as regras atuais (ticket por dano; Valor; bossLugar). Remover frases sobre regras que não existem mais (ex.: ticket por entrada, dificuldade ao vivo ativa).
4. **Duplicidades**: `candidatoBossTickets` e `personagemDoBoss` repetem os filtros `semEnergia/parado/semEq`; extrair uma função única `elegivelBoss(c)` usada pelas duas (sem mudar o resultado; coberto por teste).
5. **Constantes**: confirmar que `tetoConsumo` de munição (3000/h) continua só como proteção; não mudar.
6. NÃO tocar: modo observação (R3/R4/R5), fallback Terathan-easy, regras de morte, reposição, rotação de energia, compra de munição, entrada/reentrada no boss, selo de pausa.

## Testes (obrigatórios)
- `tests/v87.js` + `tests/api-v87.json` no mesmo estilo de `v86.js`/`api-v86.json`: casos felizes e de borda de cada item (Valor só para elegível; extração de lugar com texto bom, ruim e vazio; escolha por desempenho com 0, 2 e 5 amostras, empate, diferença < 0,15, `personagemGauntlet` definido, `bossPorDesempenho: false`; energia só registra; alerta com e sem lugar; `ehMeu` com `[SA] Elentari`; `elegivelBoss` igual ao comportamento antigo em todos os filtros).
- Pelo menos UMA mutação por item (R-v87-1 a 8) provando que o teste pega a mudança.
- Rodar: lint (comando do projeto), todos os `tests/v*.js` (procurar FAIL; `v64`, `v70`, `v73` usam o relógio real e podem falhar só dentro de janela de boss: re-rodar fora dela), cenários `smoke2.js` e `v22.js` (código de saída).
- Atualizar `@version` para 8.7, a constante VERSAO e o CHANGELOG (bloco v8.7).

## Entrega
Commit na `v5.8-dev` (NÃO fazer push; eu verifico e faço o push), cópia final em `/home/claude/out/uoidle-auto-v8.7.user.js` e hand-back curto: o que mudou por item, resultados (lint, testes ok/falhas, mutações pegas), chaves de cfg removidas, o que não foi feito e por quê, decisões tomadas sozinho.
