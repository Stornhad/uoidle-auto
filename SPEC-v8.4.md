# SPEC v8.4 (de v8.3) — correções da auditoria completa

Versão SOMENTE 8.4 (@version, VERSAO, CHANGELOG '## v8.4 (20/12)'). Mudanças cirúrgicas `/* v8.4: ... */`, sem reescrever. Regras fixas das specs anteriores (SPEC-v8.1.md): nunca pontos de skill/stat/atributo; nunca vender/descartar/destruir itens nem 'Mark as spare'/'Destroy'/'Sell on the Auction/RMT'; sem banco automático; nunca clicar Test build/Restart session/Stop test; grupos escolhidos pelo usuário ABSOLUTOS.
Fonte dos achados: /home/claude/auditoria/parte1.md, parte2.md, parte3.md, parte4.md (releia cada achado citado antes de corrigir; confirme a linha no código atual, que mudou de lugar). Corrija SOMENTE o que o auditor marcou como seguro sem testar no jogo; o que ele disse que pede observação no jogo NÃO entra (liste em 'não feito').

## Decisões do dono (20/12 22:5x)
D1 Grupo escolhido pelo usuário é ABSOLUTO: remova a saída por 'parado 15 min' (parte3 A4, ~2362-2366) para grupos do usuário; em vez de sair, registre ALERTA 1x/30 min 'grupo escolhido parado há N min (mantenho)'.
D2 O veto fixo de caçada própria passa a valer DE VERDADE já nesta versão, independente de modoObservacao: lista fixa de famílias (drake/dragon/wyrm/wyvern, lançadores/magos, gargoyle; Terathan NÃO). Só R3 (aprendido por morte), R4 (perfis) e R5 (pausa) continuam sob modoObservacao. O veto vale em melhorCaca E na confirmação de spawn (parte3 C1, ~2085, 2127-2141, 2261, 2289-2295; parte1 C2). Não afeta grupo de terceiros nem grupo/caçada do usuário nem fallback Terathan (que já tem o seu veto).

## Requisitos, em ordem de prioridade
B (BOSS — prioridade máxima; é por isso que o boss das 16h foi perdido)
B1 parte4 A1: a saída da caçada antes do boss deve começar em s>=25 (:59:25), não :59:40; o cuidarBoss usa `sairDaCacaEsperar` (confirma 'Leave in') em vez de só clicar `.hunt-stop`; NÃO contar `tentBoss` enquanto `cacando()` (ainda na caçada); limite por tempo, não só por contagem: ao menos 1 clique a cada 2 s e só com botão não `disabled` (parte2 A2). Teste: janelaBoss aberta em :59:30 com personagem caçando não consome as 6 tentativas.
B2 parte2 A1: nível ilegível/null logo após login não grava tentBoss=99; espere releitura (até N ciclos) em vez de bloquear a janela.
B3 parte2 A3(a): `tentBoss`/`reentradas` zeram na troca de personagem; `forcar` só é apagado depois que a entrada se confirma (não antes).
B4 parte2 A4: diálogo de tickets só é tratado como Dark Father se a hora for horaDF() (00h); botão disabled nunca faz pular a janela das outras horas.
B5 parte3 M2 (~2505/2522): `energiaMin() ?? 0` -> `?? Infinity` (energia ilegível não tira o personagem do boss; confira todos os usos semelhantes). parte1 'energiaMin devolve 0 para texto que não entende': formatos '45m', '∞', 'Full' viram valores válidos ou null (nunca 0).
B6 parte4 M1: perto do boss (de :56 até o fim da janela) nenhuma rotina longa roda (guilda, juntarMeus, coleta, reabastecer, correio, Prey, diária): reaproveite o helper que já existe (`pertoDoBossTp`/`emPausa`) numa checagem única no início de cada rotina longa.
B7 parte4 A4: `esperarVisivel` com janela escondida nunca segura mais que 60 s perto do boss.
B8 parte2 A5/A6 (virtudes): painel de virtudes achado por regex que casa com o chat: restrinja ao gump; aguarde até 4 s pelo painel; busca do botão Character aceita 'Personagem'. Também M: botão OK de morte só dentro do gump de morte (parte2, médio sobre 'Death').
B9 parte3 M3 + parte1: `ticketsDF` com idade (campo `t`): 5/5 com mais de 20 h é tratado como desconhecido (não como 5/5); atributo vazio nunca vira 0.

G (GRUPO DO USUÁRIO — todas contra regra do dono)
G1 `sairDoGrupo()` ganha trava própria: se `grupoDoUsuario()` (ou caçada solo `cacaSoloDoUsuario()`) e o motivo não for a pausa explícita do usuário, boss ou o fim real do grupo (líder saiu, grupo desfeito), NÃO sai e loga 'mantenho o grupo escolhido por você (motivo)' 1x/10 min. Audite TODOS os chamadores: parte2 C1 (~1206/1211: 2 mortes em 10 min: nunca apague grupoUsuario nem ignore o líder do grupo do usuário), parte2 C2 (~1625 falta de equipamento confirmada), parte2 C3 (~1737 Accept de convite com grupo do usuário: não aceita convite que troque de grupo se `grupoDoUsuario()`), parte4 C1 (juntarAmigos ~2870-2883), parte4 C2 (guilda sozinho ~2821 e juntarMeus ~2793-2818 largam caçada solo do usuário), parte4 C3 (focarMissoes), parte3 e parte1 (sairDoGrupo em ~1758, 2708, 2729).
G2 parte3 A3: compare nomes de líder sempre com `semTag` dos dois lados (herdarGrupo, grupoUsuario, reavaliarGrupo, detectarEscolhaUsuario).
G3 parte3 A2 + parte4 M2: depois de morte (travaLider) e nos caminhos de missão/guilda, grave `pedidos`/`ultimoGrupo` de modo que o grupo em que o PRÓPRIO script entrou/que matou o personagem nunca vire 'escolhido por você' (detectarEscolhaUsuario).
G4 parte3 A1 (~2308): `LS.set('proprioAberto.'+nome,...)` está em comentário; descomente/corrija; e ajuste o R3/disjuntor v7.3 que dependem dela (morte em caçada própria com 2+ pessoas deve contar como própria).

S (SEGURANÇA / REGRAS DO DONO)
S1 parte1 C1: o mago NÃO compra bandagem em nenhum caminho (listaDeCompras0 incluída); `usaBandagem`/classe compara por regex case-insensitive que cubra 'mage', 'mago', e classes compostas (ex.: 'Mage/...'), e se a classe for desconhecida NÃO compra bandagem.
S2 parte1 A1/parte3/parte4 A3: o teleporte de volta ao grupo (linhas ~851, ~2335, ~2738) passa pelas MESMAS travas do tratarPrompts: janela Test build, perto do boss, virtudes pendentes depois de morte, e confirmação `tpValidar`. Crie um único helper `podeTeleportar()` e use nos 3 lugares.
S3 parte1 A2/A3/A4: leitura de suprimentos vazia/falha NUNCA compra estoque cheio (aborta a compra e loga 1x/h); sem saldo ou preço legível a loja não compra; o clique em `.city-shop-action` só se o texto do botão for Buy/Comprar (nunca Sell/Vender); busca da aba de reparo não casa 'Repair all' sem checar os limites (se casar, aplique os limites do reparo normal).
S4 parte1 médio: compras de insumos respeitam a reserva de ouro das virtudes (`reservaOuro`): não gastam o ouro que Compassion/Spirituality precisam.

H (HIGIENE, baixo risco)
H1 `JSON.parse` da configuração e de LS críticas com try/catch (config corrompida cai nos DEFAULTS e loga); worker de timers apaga o mapa de timers concluídos (parte1 médio).
H2 Código morto confirmado pelos auditores: `checarMorte` e `cfg.ajusteMorte` (ninguém lê) — remova SÓ se a busca no arquivo e nos testes mostrar que nada depende; senão deixe e liste.
H3 parte4 A2: renove o selo de dono da aba (`souDono`) também dentro de awaits longos (antes de cada sleep > 5 s), para outra aba da mesma conta não assumir.
NÃO FAZER (precisam de observação no jogo ou decisão): limite por tempo de A2 além do descrito, parte2 A3(b), M11 da parte2, fatorMedido piso 0,5, paginação de acharCard, cliques em 'primeiro botão habilitado' do pedido de grupo, detecção de custo por texto, qualquer mudança em equipamento/virtudes além do que está acima.

## Entregas e verificação
uoidle-auto.user.js v8.4, CHANGELOG.md, tests/v84.js (jsdom, um bloco de testes por requisito B1-B9, G1-G4, S1-S4, H1-H3, com casos de borda: hora 0, :59:25, troca de personagem, tag no nome do líder, classe 'Mago'), tests/api-v84.json (api-v83 + novas, ex. `_podeTeleportar`). Ajuste testes antigos que dependiam do comportamento corrigido, explicando no relatório (não afrouxe teste para esconder regressão). Sem git commit/push e sem copiar para /home/claude/out.
Rode: lint (/tmp/el/node_modules/.bin/eslint --no-eslintrc --env browser,es2022 --parser-options=ecmaVersion:2022 --rule no-undef:error --global GM_info,unsafeWindow uoidle-auto.user.js), todos tests/v*.js com NODE_PATH=/tmp/jt/node_modules (0 FAIL; v64/v70/v73 podem falhar só dentro da janela de boss — reexecute após hh:03 antes de concluir), tests/cenarios/smoke2.js e v22.js. Faça mutação: aplique de propósito 5 bugs (ex.: voltar :59:40, tirar a trava de sairDoGrupo, `?? 0`, remover o `disabled`, comparar líder sem semTag) numa cópia e confirme que os testes pegam. Relate por requisito (feito/não feito/por quê), o que não foi testado no jogo real, e discordâncias.
