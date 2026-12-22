// ==UserScript==
// @name         UO Idle — Auto (Gauntlet + grupo público por nível)
// @namespace    uoidle-auto
// @version      9.0
// @description  Boss do Doom Gauntlet, grupo público por nível, reabastecimento por quantidade fixa e troca de personagem quando a energia acaba.
// @match        https://uoidle.com/jogar*
// @run-at       document-idle
// @grant        none
// ==/UserScript==

(() => {
  'use strict';
  /* UO Idle — Auto: userscript (Tampermonkey) para o UO Idle (https://uoidle.com/jogar). Joga sozinho na aba do jogo: entra nos bosses do Doom Gauntlet,
     caça em grupo público pelo nível do personagem, reabastece e conserta, cuida das virtudes e do equipamento e troca de personagem quando a energia acaba.
     Instalar/atualizar: Tampermonkey > Criar novo script (ou abrir o script instalado), colar este arquivo inteiro no lugar e salvar. Uma cópia só por navegador.
     Histórico de mudanças: CHANGELOG.md no repositório (https://github.com/Stornhad/uoidle-auto/blob/main/CHANGELOG.md).
     Metas: 1) subir de nível o mais rápido possível (grupo público, XP medido, morrendo pouco);
            2) ficar abastecido de itens e armadura (reagentes, poções, bandagens, conserto e vestir da mochila);
            3) entrar em todo boss do Doom Gauntlet com o personagem de maior nível da conta que tenha energia (ou com o que fica melhor colocado em dano, v8.7).
     Boss (regra do jogo): entrar é livre e dá ouro e XP; o ticket de cada boss vai para a metade de cima em dano; só o Dark Father (00:00) pede 5 tickets, gastos ao entrar.
     Regras fixas: nunca vende, joga fora ou destrói itens; sem banco automático; nunca distribui pontos de skill/stat/atributo.
     Console: window.__uoAuto (version, set, pausar, retomar, resumo, resumoHoras, resumoMortes, saude, diag, testarWebhook, tick, simularMorte, lerMortes, lerEquipamento...).
     v8.1: regras de caçada própria (veto, perfis, pausa pós-morte, aprendizado por morte) em MODO OBSERVAÇÃO por padrão: __uoAuto.set({ modoObservacao: false }) liga.
     v8.2: exceção 'Terathan easy' (mago/arqueiro sem grupo abre caçada própria pública só de Terathan easy; mesma chave do modo observação) e reavaliação imediata ao recuperar a proteção.
     v8.3: o Dark Father é o boss das 00:00 (hora lida do painel do Doom Gauntlet, item 'N/5'); os bosses das 04/08/12/16/20h entram sempre, sem exigir tickets.
     v8.4: correções da auditoria completa (boss: saída às :59:25, tentativas que não se gastam caçando, nível/energia ilegíveis não tiram do boss; grupo escolhido por você
           absoluto também nas saídas que faltavam; veto fixo de caçada própria contra dragões/lançadores/gargoyles vale de verdade; mago não compra bandagem; teleporte com travas).
     v8.5: a dificuldade é escolhida só ao abrir a caçada (veto fixo); aviso quando o script está pausado perto do boss; recarga rápida se o jogo travar no carregamento na janela
           do boss; alerta se o ticket do boss em que entrou não subiu.
     v8.6: nome lido durante o carregamento não grava nada; munição só com arco/besta na mão; teto de consumo; personagem seu que não aceita fica 20-40 min sem pedidos;
           tela de vitória, resumo por boss e painel de antes no log; 'retomar agora' no aviso de pausa.
     v8.7: virtude Valor (+10% de dano no boss do Doom, 24 h) mantida em quem pode ir ao boss; lugar e dano de cada boss guardados (bossLugares()) e usados na escolha do personagem
           do boss; energia registrada em cada boss (só registro); alerta de ticket explica a regra do dano; '[TAG] Nome' vale como personagem seu.
     v8.8: na conta VIP o script não sai da caçada para comprar nem para coletar (o jogo repõe: Hunting bot > VIP auto restock); só avisa se algo estiver acabando e só sai para
           comprar se um item essencial ficar zerado por mais de 10 min (vipNaoSaiParaReabastecer: false volta ao comportamento anterior).
     v8.9: reabastecimento por quantidade fixa: cada item tem meta (unidades depois de comprar) e gatilho (abaixo disto sai para comprar) em estoqueFixo; a compra segue
           a ordem de prioridade e só pede o que cabe no peso livre, relido depois de cada item. Ex.: __uoAuto.set({ estoqueFixo: { arrow: { meta: 800, gatilho: 200 } } }).
     v9.0: vigia de ociosidade (ALERTA com o motivo quando a conta passa de 25 min sem caçar, ou 30 min pausada), aviso já na 1ª janela escondida e diag(). Só avisa: não muda a caçada.
           Versão congelada: só correções de falha comprovada no log.
     Índice de seções (banners "===== NOME =====" ao longo do arquivo, na ordem em que aparecem):
       CONFIGURAÇÃO · LEITURA DO JOGO (bestiário e XP esperado) · UTILITÁRIOS · LEITURA DO JOGO (janelas e menus) · REPARO / REABASTECIMENTO ·
       ROTINAS (correio, diária, Prey) · LEITURA DO JOGO (guilda) · TROCA DE PERSONAGEM · LEITURA DO JOGO (wiki) · MORTE E PROMPTS ·
       EQUIPAMENTO (leitura do corpo) · VIRTUDES · EQUIPAMENTO (vestir, conserto, verificação) · MORTE E PROMPTS (continuação) · BOSS · CAÇA ·
       TICK (dono da aba) · LEITURA DO JOGO (XP/h) · LEITURA DO JOGO (autochecagem) · BOSS (personagem do boss e aviso de ticket) ·
       TICK (janelas do script e entrada do usuário) · TICK · TICK (selo, vigia e amostra do diário) · AVISOS / WEBHOOK (diário em texto e aviso externo) · API window.__uoAuto */
  const VERSAO = (typeof GM_info !== 'undefined' && GM_info?.script?.version) || '9.0';
  const cmpVer = (a, b) => { const x = String(a || '0').split('.').map(n => parseInt(n, 10) || 0), y = String(b || '0').split('.').map(n => parseInt(n, 10) || 0);
    for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d > 0 ? 1 : -1; } return 0; };
  const avisoDuplicada = m => { try { console.warn('[uoAuto] ' + m); const k = 'uoAuto.log', a = JSON.parse(localStorage.getItem(k) || '[]'), d = new Date();
    a.push(d.toLocaleDateString('pt-BR').slice(0, 5) + ' ' + d.toLocaleTimeString('pt-BR') + ' ' + m); while (a.length > 6000) a.shift(); localStorage.setItem(k, JSON.stringify(a)); } catch {} };
  if (window.__uoAuto) {
    const vOutra = String(window.__uoAuto.version || '0');
    if (cmpVer(vOutra, VERSAO) >= 0) { if (window.__uoAutoDupAviso !== VERSAO + '|' + vOutra) { window.__uoAutoDupAviso = VERSAO + '|' + vOutra; const m = `outra cópia do script já está ativa (v ${vOutra}): esta cópia (v ${VERSAO}) não inicia — remova a duplicada no Tampermonkey`; if (typeof window.__uoAuto._log === 'function') window.__uoAuto._log(m); else avisoDuplicada(m); } return; }
    try { window.__uoAuto.stop(); } catch {}
  }
  let encerrado = false; // v7.1: stop() marca; o ciclo em andamento desta cópia aborta na próxima espera

  /* ===== CONFIGURAÇÃO ===== */
  // =====================================================================
  // CONFIGURAÇÃO (pode mudar pelo console: __uoAuto.set({ margem: 5 }))
  // =====================================================================
  const KEY = 'uoAuto.cfg';
  const DEFAULTS = {
    boss: true,            // entrar em todo boss do Gauntlet
    grupoPublico: true,    // caçar sempre em grupo público
    margemSolo: -3,        // v5.8.10: grupo próprio (guerreiro): nível recomendado máx = seu nível - 3 (era +0: um guerreiro nv 24 morreu sozinho em rec 23)
    margemGrupo: 10,       // grupo de outros: aceita até seu nível + margem (grupo protege)
    esperaPedido: 60,      // segundos esperando o líder aceitar
    tentativasAntesDeAbrir: 1, // sem grupo público bom na 1ª tentativa: abre o próprio
    recarregarSeAtualizar: true,
    difMaxSolo: 'medio',    // dificuldade máxima ao abrir o próprio grupo
    // níveis extras exigidos por dificuldade (grupos maiores, mais fortes/elites)
    penalidadeDif: { trivial: 0, facil: 0, medio: 3, desafiador: 8, dificil: 12, pesadelo: 18, inferno: 25 },
    reabastecer: true,      // compra insumos nos NPCs
    folgaPeso: 0.15,        // deixa 15% do peso máximo para loot (teto da compra)
    trocarPersonagem: true, // energia zerada -> troca para outro personagem da conta
    energiaMinimaVoltar: 60,// min de energia para voltar a caçar com um personagem que estava zerado
    amigos: ['Kxota', 'KillJoy', 'Death-Knight', 'Death Mago', 'Yuri KC', 'Elentari', 'MinamotonoTame', 'Stornhad', 'HahmedHasheed', 'MagoMerDin', 'Juggernaut', 'ZERO', 'ZeMarreta'], // prioridade (inclui seus personagens)
    ouroMinimo: 5000,       // não compra se o ouro ficar abaixo disso
    reparar: true,          // repara o equipamento no Blacksmith a cada ida à loja
    resgatarCorreio: true, diaria: true, prey: true,
    autoRecarregar: true,   // recarrega a página se travar
    guildaPrioridade: true, // grupos de membros da guilda têm prioridade (como amigos)
    focarMissoes: false,    // v6.0: XP sempre primeiro (true = volta a preferir as caçadas das missões da guilda)
    coletarWorkers: true,   // coleta mina/fazenda/couro/madeira (sem VIP a coleta é manual)
    // Treino de ofício com o ouro que sobrar acima da reserva (aprovado pelo jogador)
    liderGuilda: ['Stornhad', 'Elentari'], // por guilda: o primeiro desta lista que estiver na guilda do personagem lidera as missões // quem puxa a caçada de missão; os outros da guilda seguem o grupo dele
    cacaFixa: null,         // ex.: { monstro: 'ratman', dif: 'facil' } — força a caçada (null = escolha automática)
    personagemGauntlet: null, // nome do personagem que faz os bosses nesta conta (null = o de maior nível, ou por desempenho)
    bossPorDesempenho: true, // v8.7 R-v87-3: sem personagemGauntlet, vai ao boss quem fica melhor colocado em dano (3+ bosses registrados e 15 pontos melhor que o de maior nível); false = sempre o de maior nível
    lideresDupla: ['Elentari', 'Juggernaut'], // v5.9.20: guerreiros abrem a própria caçada para o parceiro de outra conta entrar (personagens seus têm prioridade na escolha de grupo)
    difAoVivo: false,       // v8.5 R-v85-1: VETO FIXO; esta chave é ignorada (não há como religar a troca de dificuldade com a caçada em andamento)
    liderRuimMeuMin: 20,    // v8.6: personagem seu que não aceitou o pedido fica sem novos pedidos por N min (o dobro no 3º não aceite seguido em 1 h)
    esperaGrupoUsuarioMin: 15, // v5.9.20: grupo escolhido por você parado: espera 15 min antes de sair (antes 5)
    meus: ['Stornhad', 'Elentari', 'MinamotonoTame', 'MagoMerDin', 'HahmedHasheed', 'Juggernaut', 'ZERO', 'ZeMarreta'], // seus personagens, em ordem de quem puxa o grupo (o 1º presente lidera; os outros entram no grupo dele)
    juntarMeus: true,
    soAtivas: true,         // v6.6: liga o filtro 'Apenas ativas' da lista de grupos públicos (grupos 'farm offline' pararam de aparecer)
    bonusMeu: 1.25,         // v6.1: grupo de personagem seu vale +25% no XP esperado (o outro personagem sobe junto, risco conhecido); não é mais prioridade absoluta
    bonusGuilda: 1.1,       // v5.9.26: grupo de guilda/amigo vale +10% no XP esperado (era 1,3)
    penMaxGrupo: 40,        // v5.9.26: não entra em grupo cuja penalidade do jogo (nível muito abaixo do maior) passe de N%
    faixaMinAbaixo: 25,     // v5.9.26: grupo próprio público só aceita pedidos de quem tem até N níveis abaixo (0 desliga)
    lerAmigos: true,        // v5.9.26: lê a lista de amigos (online, caçando onde) junto com a guilda
    fichaJogo: true,        // v5.9.26: confere o nível recomendado da ficha do jogo ('?') antes de abrir caçada própria
    nivelMinBoss: 25,       // v5.8.12: personagem abaixo deste nível não entra no boss (sem candidato = continua caçando)
    vipNaoSaiParaReabastecer: true, // v8.8 R-v88-1: conta VIP caçando não sai para comprar (o 'VIP auto restock' do jogo repõe); false = como na v8.7
    restockDoJogo: false,   // v5.8.8: true = poções e bandagem ficam com o reabastecimento VIP do jogo (só na conta VIP)
    /* v8.9 R-v89-1 ESTOQUE FIXO por item, em unidades: meta = quanto ter depois de comprar; gatilho = abaixo disto sai para comprar. 'reagente' vale para cada reagente; 'reagenteMaisUsado', para os de consumo medido
       >= 100/h (nenhum chega: os 4 maiores; conta VIP ou sem medição: Blood moss, Mandrake root, Nightshade e Black pearl). Greater Mana e Intelligence: todas as classes; Agility e Strength: menos mago. O set e a leitura
       do que está salvo mesclam por item e por campo; valor inválido (não número, <= 0, gatilho >= meta) = padrão do item, com aviso no log. */
    estoqueFixo: { reagente: { meta: 1500, gatilho: 100 }, reagenteMaisUsado: { meta: 2000, gatilho: 100 }, bandage: { meta: 150, gatilho: 40 }, arrow: { meta: 1000, gatilho: 250 }, bolt: { meta: 1000, gatilho: 250 },
      healPotion: { meta: 15, gatilho: 4 }, curePotion: { meta: 15, gatilho: 4 }, refreshPotion: { meta: 15, gatilho: 4 }, manaPotion: { meta: 15, gatilho: 4 }, greaterManaPotion: { meta: 250, gatilho: 100 },
      greaterIntelligencePotion: { meta: 20, gatilho: 5 }, greaterAgilityPotion: { meta: 20, gatilho: 5 }, greaterStrengthPotion: { meta: 20, gatilho: 5 } },
    virtudesPeriodoMin: 30, // v7.3: checagem periódica das virtudes (lê o painel; só compra a desligada)
    equipAposMorteMin: 8,   // v7.4: morte há menos de N min (ou fantasma): peça faltando ainda não é falta (o jogo devolve o equipamento sozinho)
    equipRecheckMin: 10,    // v7.4: falta real de equipamento: reconfere (e tenta vestir da mochila) a cada N min
    consertoVestirMin: 20,  // v7.5: falta real com peça na mochila/quebrada: no máx. 1 ciclo 'Repair all' + vestir a cada N min por personagem
    consertoVestirLongoMin: 30, // v7.5: falta há mais de 60 min: conserto+vestir a cada N min
    energiaMinimaSozinho: 15, // v7.5: sem outro personagem disponível na rotação, volta a caçar com N min de energia (com outro disponível vale energiaMinimaVoltar)
    mortesFamilia: 2,       // v7.5: mortes na mesma família em 12 h para evitá-la por 12 h (só caçadas escolhidas pelo script)
    semSolo: ['Stornhad'],  // v7.7: personagens que NUNCA caçam sozinhos (não abrem caçada própria; sem grupo: busca ampla, passa a vez ou espera). [] desliga
    disjSoloMortes: 2,      // v7.7: disjuntor de solo: N mortes em caçada com ≤1 pessoa em 30 min...
    disjSoloMin: 60,        // v7.7: ...= sem caçada própria por N min (mesmo fluxo do semSolo)
    adiarVirtudeSemGrupo: true, virtudesAdiar: ['Spirituality'], // v7.7: 2 mortes em 30 min e sem grupo: a virtude cara só é comprada ao entrar num grupo
    webhookUrl: '',         // v7.3: aviso externo (desligado = ''); Discord: URL do webhook; Telegram: https://api.telegram.org/bot<token>/sendMessage; genérico: POST de texto
    webhookTipo: 'discord', // v7.3: 'discord' | 'telegram' | 'generico'
    webhookChatId: '',      // v7.3: só Telegram
    lootDesligar: ['Hunt food', 'Leather'], // v7.1: desliga 'Take <item>' no painel da caçada (mago também 'Bandages'); [] desliga o recurso
    xpMinimoHora: 15,       // v5.8.22: abaixo disto por 1 h na mesma caçada, troca (0 desliga)
    juntarAmigos: true,     // v5.8: caçando sozinho (ou com estranhos), vai para o grupo público de amigo/guilda que caiba no nível
    abaixoMax: 8,           // caçada recomendada mais de N níveis abaixo do seu = fácil demais (missão e grupos de estranhos são ignorados)
    intervaloTroca: 3,
    nivelProtecao: 10,      // abaixo deste nível, só entra em grupos até a dificuldade abaixo (mesmo de amigos)
    difMaxProtegido: 'medio',      // minutos mínimos entre duas trocas de personagem
    amigosSemLimite: false, // v5.7: amigos também respeitam o limite de nível (+10)
    margemSoloFragil: -6,   // v5.7: mago/arqueiro: caçada própria com rec <= nível - 6
    pausaMorteMin: 2,      // v5.7: depois de morrer, fora da caça por N minutos
    reservaOuro: 30000,     // v5.7: virtudes só gastam o que passa dessa reserva
    manterVirtudes: true, checarEquipamento: true, vestirDaMochila: true, virtudesNomes: ['Compassion', 'Spirituality', 'Honesty', 'Justice', 'Valor' /* v8.7: só em quem pode ir ao boss */], virtudesOuroMax: 60000, durMinima: 0.15,
    /* v8.1: regras novas (cada uma com chave própria). modoObservacao: true = R2/R3/R4/R5 só registram '[obs] ...' (nada muda no jogo); __uoAuto.set({ modoObservacao: false }) liga de verdade.
       tpValidar (R1) e sentinelas (R7) agem sempre (são correções). */
    modoObservacao: true,   // v8.1 R6
    tpValidar: true,        // v8.1 R1: teleporte confirmado pelo data-party-onde dos cartões do grupo (líder 'comigo' e eu 'caca')
    vetoCacadaPropria: { ativo: true, familias: ['drake', 'dragon', 'wyrm', 'wyvern', 'mage', 'lich', 'daemon', 'shaman', 'necromancer', 'sorcerer', 'wizard', 'spectre', 'gargoyle'] }, // v8.1 R2: semente (dragões + lançadores + gargoyles; Terathan NÃO); substring sem diferenciar maiúsculas
    vetoAprendeMorte: true, // v8.1 R3: morte em caçada própria = família vetada por 12 h para esse personagem (só caçadas próprias abertas pelo script)
    perfisAtivo: true,      // v8.1 R4
    perfis: {},             // v8.1 R4: { Nome: { papel: 'tank'|'mago'|'arqueiro'|'boss', podeSolo: bool, veto: [...], aceitaGrupoDesconhecido: bool } }; sem perfil = inferido pela classe
    pausaPosMorteMin: 2,    // v8.1 R5: sem NOVA caçada própria por N min depois de morrer (0 desliga; não soma com a pausa de 2 min existente)
    sentinelas: true,       // v8.1 R7: confere 1x/min se as leituras essenciais existem; falha por 3+ min = ALERTA (1x/h por item)
    /* v8.2 R10: quem não caça sozinho (perfil mago/arqueiro ou cfg.semSolo) e não achou grupo público adequado pode abrir caçada própria PÚBLICA só de Terathan na dificuldade easy
       (age com modoObservacao false; observando, só '[obs] teria aberto ...'). personagens = papéis (mago/arqueiro) ou nomes; suporte = quem dá prioridade ao grupo de fallback;
       esperaSuporteMin = minutos sozinho na caçada de fallback antes do fluxo antigo (sair e procurar grupo); margemNivel: rec da caçada <= nível + N */
    fallbackTerathan: { ativo: true, personagens: ['mago', 'arqueiro'], dif: 'easy', familia: 'terathan', esperaSuporteMin: 10, margemNivel: 5, suporte: ['ZeMarreta', 'ZERO'] },
    reavaliaAoProteger: true, // v8.2 R11: virtudes confirmadas depois de 'sem grupo' por falta de proteção = reavalia os grupos no próximo ciclo (não espera os 2 min)
  };
  /* v8.4 H1 (parte1 M7): configuração corrompida (ex.: gravação truncada com o armazenamento cheio) não derruba mais o script na carga: cai nos DEFAULTS,
     guarda o texto ruim em uoAuto.cfg.corrompida e registra no log quando o log existir (cfgCorrompida). */
  let cfgCorrompida = null;
  const lerCfgSalva = () => { const t = localStorage.getItem(KEY); try { const o = JSON.parse(t || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
    catch (e) { cfgCorrompida = String(e?.message || e).slice(0, 120); try { localStorage.setItem(KEY + '.corrompida', String(t).slice(0, 20000)); } catch {} try { console.warn('[uoAuto] configuração corrompida: usando os padrões'); } catch {} return {}; } };
  let cfg = { ...DEFAULTS, ...lerCfgSalva() };
  /* v8.9 R-v89-1: devolve um mapa novo com base + novo, por item e por campo, só com valores válidos; o que foi recusado vai para avisos */
  const mesclarEstoque = (base, novo, avisos) => { const pad = DEFAULTS.estoqueFixo, obj = x => !!x && typeof x === 'object' && !Array.isArray(x), out = {};
    if (!obj(novo)) { avisos.push('estoqueFixo inválido: uso os padrões'); base = pad; novo = {}; }
    const n = v => typeof v === 'number' && Number.isFinite(v) && v > 0;
    for (const k of Object.keys(pad)) { const v = novo[k], e = { ...pad[k], ...base[k], ...(obj(v) ? v : {}) };
      const ok = (v === undefined || obj(v)) && n(e.meta) && n(e.gatilho) && e.gatilho < e.meta;
      if (!ok) avisos.push(`estoqueFixo.${k} inválido (${JSON.stringify(v)}): uso o padrão (meta ${pad[k].meta}, gatilho ${pad[k].gatilho})`);
      out[k] = ok ? { meta: e.meta, gatilho: e.gatilho } : { ...pad[k] }; }
    for (const k of Object.keys(novo)) if (!Object.prototype.hasOwnProperty.call(pad, k)) avisos.push(`estoqueFixo.${k}: item desconhecido, ignorado (itens: ${Object.keys(pad).join(', ')})`);
    return out; };
  const avisosEstoque = []; // valores inválidos já salvos: registrados quando o log existir
  cfg.estoqueFixo = mesclarEstoque(DEFAULTS.estoqueFixo, cfg.estoqueFixo, avisosEstoque);
  if (avisosEstoque.length) salvarCfg(); // grava já corrigido: o aviso sai 1 vez
  cfg.difAoVivo = false; // v8.5: veto fixo (um 'true' salvo por versão antiga não vale)
  if (!Array.isArray(cfg.amigos)) cfg.amigos = DEFAULTS.amigos;
  cfg.amigos = [...new Set([...cfg.amigos, ...DEFAULTS.amigos, 'MagoMerDin'])];
  if (cfg.liderGuilda === 'Stornhad') cfg.liderGuilda = ['Stornhad', 'Elentari']; // migração v5.0.16
  if (!cfg.mig514) { cfg.mig514 = true; cfg.tentativasAntesDeAbrir = 1; if ((cfg.abaixoMax ?? 12) === 12) cfg.abaixoMax = 8; if (Array.isArray(cfg.meus) && !cfg.meus.includes('MagoMerDin')) cfg.meus.splice(3, 0, 'MagoMerDin'); } // migração v5.1.4
  const ehAmigo = nome => cfg.amigos.some(a => a.toLowerCase() === String(nome || '').trim().toLowerCase());
  const save = () => salvarCfg();
  if (!cfg.mig592) { cfg.mig592 = true; if ((cfg.xpMinimoHora ?? 15) === 15) cfg.xpMinimoHora = 30; salvarCfg(); } // v5.9.2: Elentari ficou 2 h a 25%/h sozinha
  if (!cfg.mig593) { cfg.mig593 = true; if (cfg.xpMinimoHora === 30) cfg.xpMinimoHora = 15; for (const n of ['Yuri KC', 'Juggernaut', 'MagoMerDin']) if (Array.isArray(cfg.amigos) && !cfg.amigos.includes(n)) cfg.amigos.push(n); if (Array.isArray(cfg.meus) && !cfg.meus.includes('Juggernaut')) cfg.meus.push('Juggernaut'); salvarCfg(); } // v5.9.3
  if (!cfg.mig600) { cfg.mig600 = true; cfg.focarMissoes = false; salvarCfg(); } // v6.0: XP sempre primeiro, missão da guilda não decide mais a caçada
  if (!cfg.mig5926) { cfg.mig5926 = true; if (cfg.bonusGuilda === 1.3) cfg.bonusGuilda = 1.1; if (Array.isArray(cfg.lideresDupla)) cfg.lideresDupla = cfg.lideresDupla.filter(n => n !== 'ZERO' && n !== 'ZeMarreta'); salvarCfg(); } // v5.9.26
  if (!cfg.mig5919) { cfg.mig5919 = true; for (const k of ['meus', 'amigos']) { if (!Array.isArray(cfg[k])) continue; for (const n of (k === 'meus' ? ['Juggernaut', 'ZERO', 'ZeMarreta'] : ['ZERO', 'ZeMarreta'])) if (!cfg[k].includes(n)) cfg[k].push(n); } salvarCfg(); } // v5.9.19: guerreiros da conta de suporte (e o Juggernaut faltava em 'meus')
  if (!cfg.mig5918) { cfg.mig5918 = true; cfg.difMaxSolo = 'facil'; cfg.rotacaoMenorNivel = false; if (!Array.isArray(cfg.foraRotacao)) cfg.foraRotacao = ['HahmedHasheed']; salvarCfg(); } // v5.9.18: solo só até fácil (5 mortes solo em médio); principal (maior nível) joga primeiro; Hasheed fora
  if (!cfg.mig5822) { cfg.mig5822 = true; cfg.durMinima = 0.15; salvarCfg(); } // v5.8.22: reparo só no fim da peça
  if (!cfg.mig5817) { cfg.mig5817 = true; cfg.pausaMorteMin = 2; salvarCfg(); } // v5.8.17
  if (!cfg.mig5815) { cfg.mig5815 = true; salvarCfg(); try { const k = 'uoAuto.ajusteMorte', am = JSON.parse(localStorage.getItem(k) || '{}'); for (const n of Object.keys(am)) if ((am[n]?.v ?? 0) >= 30) delete am[n]; localStorage.setItem(k, JSON.stringify(am)); } catch {} } // v5.8.15: folga +30 = mortes antigas relidas de uma vez (bug corrigido na v5.8.11)
  if (!cfg.mig75) { cfg.mig75 = true; if ((cfg.mortesFamilia ?? 3) === 3) cfg.mortesFamilia = 2; if (!(+cfg.energiaMinimaSozinho > 0)) cfg.energiaMinimaSozinho = 15; salvarCfg(); } // v7.5: família evitada na 2ª morte
  /* v8.7 R-v87-1: a lista fica gravada na configuração e venceria o padrão novo: acrescenta 'Valor' uma vez, só se a lista salva for a padrão antiga (lista personalizada fica como está) */
  if (!cfg.mig87) { cfg.mig87 = true; if (Array.isArray(cfg.virtudesNomes) && cfg.virtudesNomes.map(v => String(v).toLowerCase()).sort().join() === 'compassion,honesty,justice,spirituality') cfg.virtudesNomes = [...cfg.virtudesNomes, 'Valor']; salvarCfg(); }
  { let salvo = {}; try { salvo = JSON.parse(localStorage.getItem(KEY) || '{}') || {}; } catch { salvo = { semSolo: cfg.semSolo }; /* v8.4 H1: cfg corrompida: o semSolo já veio dos padrões (o texto ruim ficou em uoAuto.cfg.corrompida) */ } if (!Object.prototype.hasOwnProperty.call(salvo, 'semSolo')) { cfg.semSolo = [...DEFAULTS.semSolo]; salvarCfg(); } } // v7.7: só acrescenta se a chave não existir no cfg salvo
  if (!cfg.mig5810) { cfg.mig5810 = true; cfg.margemSolo = Math.min(cfg.margemSolo ?? 0, -3); salvarCfg(); } // v5.8.10: config antiga salva sobrescreve o padrão novo, então migra

  /* ===== LEITURA DO JOGO (bestiário e XP esperado) ===== */
  // =====================================================================
  // TABELA DO BESTIÁRIO (wiki do jogo) — família -> criaturas
  // dif = a partir de qual dificuldade aparece; rec = nível recomendado (mínimo da faixa)
  // =====================================================================
  const DIFS = ['trivial', 'facil', 'medio', 'desafiador', 'dificil', 'pesadelo', 'inferno'];
  const DIF_RE = [/trivial/i, /easy|f[áa]cil/i, /medium|m[ée]dio/i, /challenging|desafiador/i, /hard|dif[íi]cil/i, /nightmare|pesadelo/i, /inferno/i];
  const difDeTexto = t => { const i = DIF_RE.findIndex(re => re.test(t || '')); return i < 0 ? null : DIFS[i]; };
  const slug = s => String(s).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  // Montado lendo a wiki do jogo (Progress > Wiki > Bestiary) e guardado por 7 dias.
  const BKEY = 'uoAuto.bestiario';
  let BESTIARIO = (() => { try { const c = JSON.parse(localStorage.getItem(BKEY) || 'null'); return c && Date.now() - c.ts < 7 * 864e5 ? c.dados : {}; } catch { return {}; } })();
  const bestiarioPronto = () => Object.keys(BESTIARIO).length >= 10;

  // Nível recomendado efetivo de uma caçada (família + dificuldade):
  // o maior entre as criaturas que aparecem até essa dificuldade.
  /* v5.9.16: a penalidade da dificuldade representa a leva inteira batendo (até 7 monstros, 3 elite no inferno). Em grupo, a leva se divide:
     com n pessoas vale 2/n da penalidade (sozinho/dupla: inteira; 6 pessoas: 1/3). */
  const fatorPenalidade = n => Math.min(1, 2 / Math.max(1, n || 1));
  const recEfetivo = (familia, dif, n) => {
    const f = BESTIARIO[familia]; if (!f) return null;
    const di = DIFS.indexOf(dif);
    const recs = f.criaturas.filter(c => DIFS.indexOf(c.dif) <= di).map(c => c.rec);
    return recs.length ? Math.max(...recs) + Math.round(((cfg.penalidadeDif || {})[dif] || 0) * fatorPenalidade(n)) + ajusteChar() : null;
  };
  const semArtigo = n => String(n || '').trim().replace(/^(a|an|the|um|uma|o)\s+/i, '').toLowerCase();
  const familiaDoMonstro = nome => Object.keys(BESTIARIO).find(k => BESTIARIO[k].criaturas.some(c => semArtigo(c.nome) === semArtigo(nome)));

  // XP medido: caçada (família) que rendeu bem abaixo das outras do personagem é evitada.
  // solo = grupos de até 2 (o que o personagem consegue sozinho); grupo = 3+. Só conta com 15+ min medidos, últimos 4 dias.
  const taxasXP = (solo) => {
    const nome = nomePersonagem(), lim = Date.now() - 4 * 864e5, g = {};
    for (const h of LS.get('xp.hist', [])) { if (h.nome !== nome || h.ts < lim || !BESTIARIO[h.fam] || (solo ? h.grupo > 2 : h.grupo < 3)) continue; g[h.fam] = g[h.fam] || { min: 0, ganho: 0 }; g[h.fam].min += h.min; g[h.fam].ganho += h.ganho; }
    const t = {}; for (const [f, v] of Object.entries(g)) if (v.min >= 15) t[f] = v.ganho / v.min * 60; return t;
  };
  const rendeBaixo = (fam, solo) => { if (morreuEm(fam)) return true; const t = taxasXP(solo), v = Object.values(t); if (t[fam] == null || v.length < 2) return false; return t[fam] < Math.max(...v) * (cfg.fatorXPRuim ?? 0.5); };
  /* v5.9 XP ESPERADO: o "?" (Details) de cada card de caçada mostra o XP/h das sessões (último e recorde, solo e party).
     Valor de uma caçada = XP/h medido (último) ajustado pela dificuldade; sem medição, XP médio por kill do bestiário x calibração.
     O medido fica limitado entre 1/3 e 3x da estimativa (recordes estranhos, ex.: Rat a 721K/h). Só ordena dentro do teto seguro. */
  /* v5.9.16: estrutura de cada dificuldade (lida do '?' de dificuldade em 05/12; relida 1x/dia): monstros por leva, fortes, elite, segundos até a próxima */
  const DIF_INFO_PADRAO = { trivial: [1, 0, 0, 50], facil: [2, 0, 0, 53], medio: [3, 1, 0, 56], desafiador: [4, 2, 0, 59], dificil: [5, 3, 1, 62], pesadelo: [6, 3, 2, 65], inferno: [7, 3, 3, 68] };
  const difInfo = dif => { const d = (LS.get('difInfo', null)?.dados || DIF_INFO_PADRAO)[dif] || DIF_INFO_PADRAO[dif] || [1, 0, 0, 50]; return { leva: d[0], fortes: d[1], elite: d[2], volta: d[3] }; };
  /* XP de uma leva = comuns × XP da criatura comum (trivial) + fortes × XP da forte (a que entra no médio) + elite × XP da elite (a que entra no difícil) */
  const xpLeva = (fam, dif, card) => { const f = BESTIARIO[fam]; if (!f) return 0; const pc = LS.get('mobsCard', {})[card || f.card];
    const xpDe = nome => (f.criaturas.find(z => semArtigo(z.nome) === semArtigo(nome)) || {}).xp || 0;
    const lista = (pc && pc.length ? pc.map(c => ({ dif: c.dif, xp: xpDe(c.nome) })) : f.criaturas.map(c => ({ dif: c.dif, xp: c.xp }))).filter(c => c.xp > 0);
    const media = arr => arr.length ? arr.reduce((a, c) => a + c.xp, 0) / arr.length : 0;
    const com = media(lista.filter(c => c.dif === 'trivial')) || media(lista), forte = media(lista.filter(c => c.dif === 'medio')) || com, eli = media(lista.filter(c => c.dif === 'dificil')) || forte;
    const i = difInfo(dif); return Math.max(0, i.leva - i.fortes - i.elite) * com + i.fortes * forte + i.elite * eli; };
  const lerDifInfo = async () => { // lê o '?' de cada dificuldade (tela de dificuldade ou caçada ativa); 1x por dia
    const atual = LS.get('difInfo', null); if (atual && Date.now() - atual.ts < 24 * 36e5) return;
    const dados = {};
    for (const a of qa('.hunt-nivel-dica')) { const nv = a.querySelector('.hunt-nivel')?.dataset.nivel, b = a.querySelector('.hunt-mob-tip-btn'); if (!nv || !b) continue;
      b.click(); let t = ''; for (let i = 0; i < 6 && !t; i++) { await sleep(120); t = qa('.dica-dificuldade-bloco').map(e => e.innerText).find(x => /per group|por grupo/i.test(x)) || ''; }
      if (b.getAttribute('aria-expanded') === 'true') b.click(); await sleep(80);
      const m = t.match(/(\d+)\s*(?:per group|por grupo)[^\d]*(\d+)\s*s/i); if (!m) continue;
      const fo = t.match(/(\d+)\s*(?:strong|fortes?)/i), el = t.match(/(\d+)\s*elite/i);
      dados[nv] = [+m[1], fo ? +fo[1] : 0, el ? +el[1] : 0, +m[2]]; }
    if (Object.keys(dados).length >= 5) { LS.set('difInfo', { ts: Date.now(), dados }); log(`dificuldades lidas: ${Object.entries(dados).map(([k, v]) => `${k} ${v[0]}/${v[1]}f/${v[2]}e`).join(', ')}`); }
  };
  const sessoesDe = (nome = nomePersonagem()) => LS.get('sessoesMob.' + nome, null)?.dados || {};
  const xpHora = (fam, dif, party) => {
    const base = xpLeva(fam, dif) * 60 / difInfo(dif).volta; if (!base) return 0; // v5.9.16: XP da leva inteira por minuto de ciclo (antes: média de um monstro)
    const s = sessoesDe(), lado = party ? 'party' : 'solo', rs = [];
    for (const [f, v] of Object.entries(BESTIARIO)) { const m = v.card && s[v.card]?.[lado]?.ult, k = xpLeva(f, 'trivial') * 60 / difInfo('trivial').volta; if (m && k) rs.push(m / k); }
    rs.sort((a, b) => a - b); const K = rs.length >= 3 ? rs[rs.length >> 1] : 1000, est = base * K;
    const med = s[BESTIARIO[fam]?.card]?.[lado]?.ult, k0 = (xpLeva(fam, 'trivial') * 60 / difInfo('trivial').volta) || base;
    return med ? Math.min(med * base / k0, est * 3) : est; // v5.9.2: medido baixo vale como medido (antes era elevado a est/3)
  };
  const faixaXP = v => v > 0 ? Math.round(Math.log(v) / Math.log(1.2)) : -99; // diferença menor que ~20% conta como empate
  /* v5.9: caçada solo (própria ou grupo de até 2) nunca com elementais nem criaturas que lançam magia, para qualquer classe
     (2 das 3 mortes da VIP em 02/12 foram elementais). Usa as criaturas do card (lidas no "?"); sem elas, a família inteira (mais conservador). */
  const CASTER = () => new RegExp(cfg.soloEvitar || 'mage|magi\\b|lich|elemental|efreet|daemon|demon|wraith|spectre|matriarch|shaman|sorcer|necromanc|evil', 'i');
  const soloEvita = (fam, dif, card) => {
    const di = DIFS.indexOf(dif || 'trivial'), porCard = card && LS.get('mobsCard', {})[card];
    const lista = porCard || BESTIARIO[fam]?.criaturas || []; const re = CASTER();
    if (new RegExp(cfg.soloProibidas || 'orc', 'i').test(String(fam || '') + ' ' + String(card || ''))) return true; // v5.9.18: orcs nomeados/paragon (Kog, Hibub, Rugorim) e o elemental invocado mataram 4 vezes em solo
    return re.test(String(fam || '')) || lista.some(c => DIFS.indexOf(c.dif) <= (di < 0 ? 0 : di) && re.test(c.nome));
  };
  /* v5.9.26 (jogo 10/12): ficha oficial de cada criatura por dificuldade (o '?' da lista): nível recomendado do jogo e 'indisponível'.
     Pedida ao servidor pelo próprio componente da tela de caça (obterFicha/pedirFicha). Guardada 3 dias; caçada própria acima do teto é pulada. */
  const fichaCache = () => LS.get('fichaRec', {});
  const fichaRecDe = (card, dif) => { const v = fichaCache()[card + '|' + dif]; return v && Date.now() - v.ts < 3 * 864e5 ? v : null; };
  const fichaAlta = (card, dif, nivel) => { if (cfg.fichaJogo === false || !card) return false; const v = fichaRecDe(card, dif); if (!v) return false; if (v.indisp) return true;
    return v.rec + ((cfg.penalidadeDif || {})[dif] || 0) + ajusteChar() > tetoSolo(nivel); };
  const propsCaca = () => { const el = document.querySelector('.hunt-card[data-monstro]'); if (!el) return null; const k = Object.keys(el).find(x => x.startsWith('__reactFiber')); let f = k && el[k];
    for (let i = 0; i < 15 && f; i++, f = f.return) { const pr = f.memoizedProps; if (pr && typeof pr.obterFicha === 'function' && typeof pr.pedirFicha === 'function') return pr; } return null; };
  const lerFicha = async (card, dif) => {
    if (cfg.fichaJogo === false || !card || !dif) return null; const c = fichaRecDe(card, dif); if (c) return c;
    const pr = propsCaca(); if (!pr) return null;
    let r = null; try { r = pr.obterFicha(card, false, dif); if (!r) { pr.pedirFicha(card, false, dif); for (let i = 0; i < 20 && !r; i++) { await sleep(150); r = (propsCaca() || pr).obterFicha(card, false, dif); } } } catch { return null; }
    if (!r || !Number.isFinite(+r.nivelRec)) return null;
    const v = { rec: +r.nivelRec, indisp: !!r.indisponivel, ts: Date.now() }; const all = fichaCache(); all[card + '|' + dif] = v; LS.set('fichaRec', all); return v; };
  // Melhor caçada própria para o nível: v5.9: maior XP esperado com nível recomendado <= nível + margem
  const melhorCaca = (nivel, semRegras = false) => {
    /* v8.1 R2/R3/R4: com as regras agindo (modo observação desligado) pula caçadas vetadas e, para tank com grupo < 3, rec acima de nível - 5. semRegras = escolha antiga (comparação/registro) */
    const nmR = nomePersonagem(), filtra = !semRegras && regrasAgem(), tp = filtra ? tetoPerfil(nivel, nmR) : Infinity;
    /* v8.4 D2 (parte1 C2, parte3 C1): o veto FIXO (dragões/drakes/wyrms/wyverns, lançadores de magia, gargoyles; Terathan não) vale sempre, com ou sem modo observação.
       Só R3 (aprendido por morte), R4 (perfis) e R5 (pausa) seguem a chave modoObservacao. semRegras = escolha antiga (comparação/registro): sem filtro nenhum. */
    const fixo = !semRegras;
    const barrada = (fam, card, dif, rec) => (fixo && !!vetoFixo(fam, card, dif, nmR)) || (filtra && (!!motivoVeto(fam, card, dif, nmR) || (rec != null && rec > tp)));
    if (cfg.cacaFixa?.monstro) { const fam = familiaDoMonstro(cfg.cacaFixa.monstro) || familiaDoMonstro(cfg.cacaFixa.monstro.replace(/([a-z])([A-Z])/g, '$1 $2')); return { fam: fam || cfg.cacaFixa.monstro, card: slug(cfg.cacaFixa.monstro), dif: cfg.cacaFixa.dif || 'facil', rec: fam ? recEfetivo(fam, cfg.cacaFixa.dif || 'facil') : 0, fixa: true }; }
    // 1º: caçada de missão aberta da guilda que caiba no nível (card com o nome de uma criatura da missão)
    const cards = [...document.querySelectorAll('.hunt-card[data-monstro]')].map(c => c.dataset.monstro);
    let bestM = null;
    for (const cr of (nivel >= (cfg.nivelMinMissaoSolo ?? 30) ? criaturasMissao() : [])) { // v5.9.21: abaixo do 30, missão só em grupo (ZeMarreta abria Ratman trivial sozinho)
      const card = slug(cr); if (cards.length && !cards.includes(card)) continue;
      const fam = familiaDoMonstro(cr); if (!fam) continue;
      for (const dif of difsSolo()) {
        const rec = recEfetivo(fam, dif); if (rec == null || rec > tetoSolo(nivel) || soloEvita(fam, dif, card) || fichaAlta(card, dif, nivel) || barrada(fam, card, dif, rec)) continue; // v8.1: barrada
        if (!bestM || DIFS.indexOf(dif) > DIFS.indexOf(bestM.dif)) bestM = { fam, card, dif, rec, missao: true };
      }
    }
    if (bestM) return bestM; // v5.9.7: missão aberta vem antes do XP, mesmo fácil (a guilda precisa dela para subir de nível)
    let best = null;
    for (const [fam, f] of Object.entries(BESTIARIO)) {
      if (!f.card || rendeBaixo(fam, true) || LS.get('famFraca.' + nomePersonagem(), {})[fam] > Date.now() - 60 * 60e3 || semProprioFam(fam)) continue; // rendeu menos da metade da melhor caçada medida (ex.: Troll a 8%/h); v5.8.22: ou abaixo do mínimo na última hora
      for (const dif of difsSolo()) {
        const rec = recEfetivo(fam, dif); if (rec == null || soloEvita(fam, dif, f.card) || fichaAlta(f.card, dif, nivel) || barrada(fam, f.card, dif, rec)) continue; // v8.1: barrada
        const xph = cfg.prioridadeXP === false ? rec : xpHora(fam, dif, false);
        const noPiso = rec >= nivel - (cfg.abaixoSolo ?? 15); // v5.9.15: Minamoto 48 abriu Brigand trivial (rec 20) a 12%/h
        if (rec <= tetoSolo(nivel) && (!best || (noPiso && !best.noPiso) || (noPiso === !!best.noPiso && (xph > best.xph || (xph === best.xph && rec > best.rec)))))
          best = { fam, card: f.card, dif, rec, xph, noPiso };
      }
    }
    if (!best) { /* v5.8.12: teto abaixo de toda a tabela (nível baixo + margem -3 + folga de morte) travava o personagem em loop 'sem caçada adequada'. Cai para a caçada mais fácil que existir. */
      for (const [fam, f] of Object.entries(BESTIARIO)) { if (!f.card || soloEvita(fam, DIFS[0], f.card)) continue; const rec = recEfetivo(fam, DIFS[0]); if ((filtra && motivoVeto(fam, f.card, DIFS[0], nmR)) || (fixo && vetoFixo(fam, f.card, DIFS[0], nmR))) continue; /* v8.4 D2 */ /* v8.1: o piso (a mais fácil que existir) respeita o veto, não o teto do perfil (senão nível baixo trava) */ if (rec != null && (!best || rec < best.rec)) best = { fam, card: f.card, dif: DIFS[0], rec, piso: true }; }
      if (best && Date.now() - LS.get('t.logPiso', 0) > 10 * 60e3) { LS.set('t.logPiso', Date.now()); log(`nenhuma caçada no teto do nível ${nivel}: usando a mais fácil (${best.fam}/${best.dif}, rec ${best.rec})`); }
    }
    return best;
  };

  /* ===== UTILITÁRIOS ===== */
  // =====================================================================
  // UTILITÁRIOS
  // =====================================================================
  // Timers num Web Worker: o navegador não desacelera workers quando a aba/janela fica em segundo plano
  const TW = (() => {
    try {
      /* v8.4 H1 (parte1 M3): o mapa de timers do worker apaga o timeout que disparou e o que foi cancelado (antes crescia sem limite: milhares de chaves por hora) */
      const src = 'const t={};onmessage=e=>{const d=e.data;if(d.c==="s")t[d.i]=setTimeout(()=>{delete t[d.i];postMessage(d.i)},d.ms);else if(d.c==="i")t[d.i]=setInterval(()=>postMessage(d.i),d.ms);else{clearTimeout(t[d.i]);clearInterval(t[d.i]);delete t[d.i];}}';
      const w = new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' })));
      const cb = {}; let n = 0;
      w.onmessage = e => { const f = cb[e.data]; if (f) { if (f.once) delete cb[e.data]; f.fn(); } };
      // Usa o worker E o timer normal juntos: o que disparar primeiro vale (se o worker falhar, nada trava)
      const nativos = {};
      return {
        timeout: (fn, ms) => { const i = ++n; let feito = false; const f = () => { if (feito) return; feito = true; clearTimeout(nativos[i]); delete cb[i]; delete nativos[i]; fn(); };
          cb[i] = { fn: f, once: true }; w.postMessage({ c: 's', i, ms }); nativos[i] = setTimeout(f, ms); return i; },
        interval: (fn, ms) => { const i = ++n; let ult = 0; const f = () => { const t = Date.now(); if (t - ult < ms * 0.6) return; ult = t; fn(); };
          cb[i] = { fn: f, once: false }; w.postMessage({ c: 'i', i, ms }); nativos[i] = setInterval(f, ms); return i; },
        clear: i => { delete cb[i]; w.postMessage({ c: 'x', i }); clearTimeout(nativos[i]); clearInterval(nativos[i]); delete nativos[i]; },
      };
    } catch { return { timeout: setTimeout.bind(window), interval: setInterval.bind(window), clear: i => { clearTimeout(i); clearInterval(i); } }; }
  })();
  /* v5.8.20: pausa de verdade: gravada no navegador (sobrevive a recarga) e toda espera interna aborta a ação em andamento */
  const estaPausado = () => { try { return JSON.parse(localStorage.getItem('uoAuto.pausado') || 'false') === true; } catch { return false; } };
  /* v8.4 H3 (parte4 A2, parte3 M7): o selo de dono da aba era renovado só no começo do ciclo; uma rotina de mais de 20 s (sairDaCacaEsperar, juntarMeus, coleta…)
     deixava outra aba da mesma conta assumir. Agora toda espera do ciclo renova o selo (no máx. 1x a cada 5 s), só se esta aba ainda for a dona. */
  const sleep = ms => { try { renovarDono(); } catch {} return new Promise((r, j) => TW.timeout(() => (estaPausado() || encerrado ? j(new Error('pausado')) : r()), ms)); }; // v7.1: cópia encerrada também aborta
  /* v7.6: elemento flutuante (position:fixed, ex.: menu do item da mochila) tem offsetParent null mesmo visível: vale o tamanho na tela */
  const vis = el => !!el && (el.offsetParent !== null || (() => { try { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; } catch { return false; } })());
  /* v7.6: clique completo (confirmado no jogo real): o item da mochila só abre o menu com a sequência inteira de eventos de ponteiro/mouse; click() simples não abre */
  const hoverPendente = new Set(); // v7.8: elementos que receberam hover do script e ainda não receberam o 'leave'
  const cliqueReal = el => {
    if (!el || typeof el.dispatchEvent !== 'function') return false;
    hoverPendente.add(el); if (hoverPendente.size > 50) hoverPendente.delete(hoverPendente.values().next().value);
    let r = null; try { r = el.getBoundingClientRect(); } catch {} const x = r ? (r.left || 0) + (r.width || 0) / 2 : 0, y = r ? (r.top || 0) + (r.height || 0) / 2 : 0;
    const PE = typeof PointerEvent === 'function' ? PointerEvent : MouseEvent;
    for (const tipo of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click']) {
      const o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, screenX: x, screenY: y, button: 0, buttons: tipo === 'pointerup' || tipo === 'mouseup' ? 0 : 1 };
      el.dispatchEvent(tipo.startsWith('pointer') ? new PE(tipo, { ...o, pointerId: 1, pointerType: 'mouse', isPrimary: true }) : new MouseEvent(tipo, o));
    }
    return true;
  };
  const q = s => [...document.querySelectorAll(s)].find(vis);
  const qa = s => [...document.querySelectorAll(s)].filter(vis);
  /* v7.8: tira o mouse do elemento (pointerout, pointerleave, mouseout, mouseleave), sem clicar em nada: fecha o tooltip que o hover/cliqueReal abriu */
  const soltarHover = el => {
    hoverPendente.delete(el); if (!el || typeof el.dispatchEvent !== 'function') return;
    let r = null; try { r = el.getBoundingClientRect(); } catch {} const x = r ? (r.left || 0) + (r.width || 0) / 2 : 0, y = r ? (r.top || 0) + (r.height || 0) / 2 : 0;
    const PE = typeof PointerEvent === 'function' ? PointerEvent : MouseEvent;
    for (const tipo of ['pointerout', 'pointerleave', 'mouseout', 'mouseleave']) { const o = { bubbles: true, cancelable: true, composed: true, view: window, clientX: x, clientY: y, relatedTarget: document.body };
      try { el.dispatchEvent(tipo.startsWith('pointer') ? new PE(tipo, { ...o, pointerId: 1, pointerType: 'mouse', isPrimary: true }) : new MouseEvent(tipo, o)); } catch {} }
  };
  /* v7.8: antes de ler o corpo: solta todo hover pendente (itens da mochila, bolsa, slots) e espera o tooltip aberto sumir (até ~0,6 s); nunca clica */
  const fecharTooltips = async () => {
    for (const el of [...hoverPendente]) soltarHover(el);
    for (const el of qa('.item-tooltip-anchor, .container-slot-filled, .gump-slot-filled, .item-tooltip')) soltarHover(el);
    for (let i = 0; i < 6 && q('.item-tooltip'); i++) await sleep(100);
  };
  const btnTxt = re => qa('button').find(b => re.test(b.innerText.trim()));
  // Log guardado no navegador (sobrevive a recarregar a página): __uoAuto.logs
  const logs = (() => { try { return JSON.parse(localStorage.getItem('uoAuto.log') || '[]'); } catch { return []; } })();
  /* v5.9: DIÁRIO persistente, um registro por dia (14 dias), que o limite do log não apaga:
     minutos por estado (script x manual), por personagem (minutos caçando, % de nível ganho com o script e na mão, mortes) e eventos-chave */
  const LSD = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('uoAuto.' + k)) ?? d; } catch { return d; } }, set: (k, v) => { try { localStorage.setItem('uoAuto.' + k, JSON.stringify(v)); } catch {} } };
  const hoje = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const diaGet = (k = hoje()) => LSD.get('dia.' + k, null) || { dia: k, min: {}, chars: {}, eventos: [] };
  const DIAS_DIARIO = 30; // v7.3: 30 dias (eram 14)
  const podarDiario = () => { try { const lim = (() => { const d = new Date(); d.setDate(d.getDate() - (DIAS_DIARIO - 1)); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); })();
      for (const k of Object.keys(localStorage)) { const m = k.match(/^uoAuto\.dia\.(\d{4}-\d{2}-\d{2})$/); if (m && m[1] < lim) localStorage.removeItem(k); }
      const ds = LSD.get('dias', []).filter(x => x >= lim && localStorage.getItem('uoAuto.dia.' + x) != null).sort(); LSD.set('dias', ds.slice(-DIAS_DIARIO)); } catch {} };
  const diaSet = d => { LSD.set('dia.' + d.dia, d); const ds = LSD.get('dias', []); if (!ds.includes(d.dia)) { ds.push(d.dia); ds.sort(); while (ds.length > DIAS_DIARIO) localStorage.removeItem('uoAuto.dia.' + ds.shift()); LSD.set('dias', ds); podarDiario(); } };
  const charDia = (d, n) => { const c = d.chars[n] ??= { min: 0, minManual: 0, ganho: 0, ganhoManual: 0, mortes: 0 }; c.alertas ??= 0; c.virtudes ??= 0; c.reposicoes ??= 0; return c; };
  /* v7.3: contadores do diário por personagem (mortes, alertas, virtudes reativadas, reposições) */
  const diaContar = (nome, campo, n = 1, extra) => { try { if (!nome) return; const d = diaGet(), c = charDia(d, nome); c[campo] = (c[campo] || 0) + n; if (extra) extra(d, c); diaSet(d); } catch {} };
  const EVENTOS = [[/MORTE \(log do jogo\)/, 'morte'], [/PERDA DE XP/, 'perda'], [/recarregando|ciclo travado/, 'recarga'], [/pausado pelo usuário/, 'pausa'], [/retomado pelo usuário/, 'retomada'], [/clicou em Entrar no boss|boss terminou|fora do boss|saindo da caça para entrar/, 'boss'], [/trocando para|entrou com|rotação|energia zerada/i, 'troca'], [/rendimento baixo|busca ampla|grupo parado|nenhum grupo público|sem grupo:|não caça sozinho|disjuntor de solo/, 'caçada'], [/pediu grupo de|abriu grupo público/, 'grupo'], [/conexão caiu|fila do servidor/, 'servidor'], [/virtudes pendentes|protegido de novo|sem ouro/, 'virtude'], [/reparou|reabastec/, 'loja'], [/config atualizada|ativo$/, 'script']];
  const diaEvento = m => { try { const e = EVENTOS.find(([re]) => re.test(m)); if (!e) return; const d = diaGet(); d.eventos.push(new Date().toLocaleTimeString('pt-BR').slice(0, 5) + ' ' + e[1] + ': ' + String(m).slice(0, 160)); if (d.eventos.length > 400) d.eventos.splice(0, d.eventos.length - 400);
    const mm = m.match(/MORTE \(log do jogo\): (\S+) morreu/); if (mm) { const c = charDia(d, mm[1]); c.mortes = (c.mortes || 0) + 1; }
    diaSet(d); } catch {} };
  /* v7.3: log maior (6000 linhas). Armazenamento cheio: corta o log pela metade e tenta de novo (até 3 vezes); se ainda falhar, poda o histórico e segue sem derrubar nada. */
  const LOG_MAX = 6000;
  const gravarLog = () => { for (let i = 0; i < 4; i++) { try { localStorage.setItem('uoAuto.log', JSON.stringify(logs)); return true; } catch { if (i === 2) podarArmazenamento(); logs.splice(0, Math.ceil(logs.length / 2)); } } return false; };
  const log = m => {
    const d = new Date(); const s = d.toLocaleDateString('pt-BR').slice(0, 5) + ' ' + d.toLocaleTimeString('pt-BR') + ' ' + m;
    logs.push(s); if (logs.length > LOG_MAX) logs.splice(0, logs.length - LOG_MAX); diaEvento(m); // v7.3: 6000 linhas (eram 1500)
    gravarLog();
    if (/ALERTA/.test(m)) { try { diaContar(nomePersonagem() || '-', 'alertas', 1, d => { (d.alertas ??= []).push(s.slice(6, 14) + ' ' + String(m).slice(0, 200)); if (d.alertas.length > 100) d.alertas.splice(0, d.alertas.length - 100); }); } catch {} try { avisarAlerta(m); } catch {} } // v7.3
    console.log('[uoAuto] ' + s); badge(m);
  };

  const nivelPersonagem = () => {
    const n = parseInt(q('.chrome-portrait-wrap')?.innerText, 10);
    return Number.isFinite(n) ? n : null;
  };
  const brt = () => {
    const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).formatToParts(new Date());
    const g = t => +p.find(x => x.type === t).value;
    return { h: g('hour') % 24, m: g('minute'), s: g('second') };
  };
  const HORAS_BOSS = [0, 4, 8, 12, 16, 20];
  /* v8.3: o Dark Father é o boss das 00:00, não das 16h (painel DOOM GAUNTLET em 20/12 20:25: "Server time: 20:25 GMT-3 Artifact chance: 3.08% ? 04:00 1 08:00 5 12:00 1 16:00 0
     20:00 1 00:00 4/5"; log de 17/12 23:59:31 'entrando no Dark Father'). Com HORA_DF = 16 o script exigia 5/5 às 16h, ninguém entrava no boss das 16h e o ticket das 16h nunca vinha.
     Agora a hora vem do painel: o item com valor 'N/5' é o Dark Father; os outros ('HH:00 N') são os tickets que o personagem tem de cada boss.
     Sem o painel na tela: último valor lido (LS bossDF.hora); sem ele, 0 (meia-noite). Cuidado: 0 é hora válida (nada de '||' nem teste de falsy). */
  const HORA_DF_PADRAO = 0;
  const textoComEspacos = el => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), p = []; let n; while ((n = w.nextNode())) p.push(n.nodeValue); return p.join(' ').replace(/\s+/g, ' ').trim(); }; // v8.3: '04:00' e '1' em elementos vizinhos não grudam ('04:001')
  const lerPainelBoss = () => { // v8.3: { dfHora, dfN, porHora: { '4': 1, '8': 5, ... } } ou null
    const cands = [...document.querySelectorAll('.boss-gauntlet, .boss-aviso, [data-boss-aviso], [class*="boss-gauntlet"], .boss-info, .boss-acoes, .boss-gump')];
    { const g = document.querySelector('[data-boss-df-tickets]')?.closest('.gump-frame'); if (g) cands.push(g); }
    let melhor = null;
    for (const el of cands) {
      const tx = textoComEspacos(el), mdf = /(?:^|\D)(\d{1,2}):00\s+(\d+)\s*\/\s*5(?!\d)/.exec(tx); if (!mdf) continue;
      const dfHora = +mdf[1]; if (!HORAS_BOSS.includes(dfHora)) continue;
      const porHora = {}; const re = /(?:^|\D)(\d{1,2}):00\s+(\d+)(?![\d\s]*\/)/g; let m;
      while ((m = re.exec(tx))) { const h = +m[1]; if (HORAS_BOSS.includes(h) && h !== dfHora) porHora[h] = +m[2]; }
      const r = { dfHora, dfN: +mdf[2], porHora: Object.keys(porHora).length ? porHora : null };
      if (!melhor || Object.keys(r.porHora || {}).length > Object.keys(melhor.porHora || {}).length) melhor = r;
    }
    return melhor;
  };
  const horaDF = () => { // v8.3: hora do Dark Father (0–23)
    let p = null; try { p = lerPainelBoss(); } catch {}
    if (p && Number.isInteger(p.dfHora)) { const ant = LS.get('bossDF.hora', null); if (ant !== p.dfHora) { LS.set('bossDF.hora', p.dfHora); log(`Dark Father: hora lida do painel do boss = ${String(p.dfHora).padStart(2, '0')}:00${ant == null ? '' : ` (antes ${String(ant).padStart(2, '0')}:00)`}`); } return p.dfHora; }
    const v = LS.get('bossDF.hora', null); return Number.isInteger(v) && v >= 0 && v < 24 ? v : HORA_DF_PADRAO;
  };
  const foraRotacao = c => (cfg.foraRotacao || []).includes(c?.nome || c);
  /* v8.4 B9 (parte3 M3, parte1 M10, parte2 M2): 5/5 lido há mais de 20 h é desconhecido (os tickets podem ter sido gastos no Dark Father e o personagem não foi relido).
     Valor sem hora de leitura (t) fica como está (não dá para saber a idade). Valor que não é número = desconhecido. */
  const TICKETS_VALIDADE_MS = 20 * 36e5;
  const ticketsDF = nome => { const t = (LS.get('tickets', {}) || {})[nome]; if (!t || !Number.isFinite(+t.df) || t.df === null || t.df === '') return null;
    if (+t.df >= 5 && Number.isFinite(+t.t) && +t.t > 0 && Date.now() - +t.t > TICKETS_VALIDADE_MS) return null; return +t.df; };
  /* v8.3 R5: continua lendo [data-boss-df-tickets] (prioridade); sem ele, o 'N/5' do painel. Guarda também o vetor por hora (04/08/12/16/20) em tickets[nome].porHora
     (com tPorHora). Hora de boss com 0 ticket: linha informativa 1x/h por personagem (não é ALERTA): é o que falta para o Dark Father. */
  const lerTickets = () => {
    const e = document.querySelector('[data-boss-df-tickets]'), n = nomePersonagem(); if (!n) return;
    let p = null; try { p = lerPainelBoss(); } catch {}
    if (p) horaDF(); // v8.3: grava a hora do Dark Father lida do painel
    let v = e && /^\s*\d+\s*$/.test(e.getAttribute('data-boss-df-tickets') || '') ? +e.getAttribute('data-boss-df-tickets') : NaN; /* v8.4 B9: atributo vazio não vira 0 */ if (!Number.isFinite(v) && p && Number.isFinite(p.dfN)) v = p.dfN;
    const ph = p && p.porHora; if (!Number.isFinite(v) && !ph) return;
    const tk = LS.get('tickets', {}), ant = tk[n] || {}, novo = { ...ant };
    if (Number.isFinite(v)) { if (ant.df !== v) log(`tickets do Dark Father de ${n}: ${v}/5`); novo.df = v; novo.t = Date.now(); }
    if (ph) { novo.porHora = ph; novo.tPorHora = Date.now(); }
    tk[n] = novo; LS.set('tickets', tk);
    if (ph) { const falta = Object.keys(ph).map(Number).filter(h => ph[h] < 1).sort((a, b) => a - b);
      if (falta.length && Date.now() - (+LS.get('t.ticketsFaltam.' + n, 0) || 0) >= 36e5) { LS.set('t.ticketsFaltam.' + n, Date.now()); const hdf = horaDF();
        log(`tickets de boss de ${n}: faltam ${falta.length} (${falta.map(h => String(h).padStart(2, '0') + ':00').join(', ')}); o ticket vai para a metade de cima em dano. Dark Father às ${String(hdf).padStart(2, '0')}:00${Number.isFinite(novo.df) ? ` com ${novo.df}/5` : ''}`); } }
  };
  const proximoBossH = () => { const { h, m } = brt(); return HORAS_BOSS.includes(h) && m < 58 ? h : (h + 1) % 24; };
  const janelaBoss = () => {
    const { h, m, s } = brt();
    if (HORAS_BOSS.includes(h) && m < 58) return true;
    if (HORAS_BOSS.includes((h + 1) % 24) && m === 59 && s >= 30) return true;
    return false;
  };
  const hhBoss = h => String(h).padStart(2, '0') + ':00';
  /* v8.5 R-v85-2 AVISO DE PAUSA ANTES DO BOSS: de hh:50 até hh:05 de cada hora de boss, com o script pausado por você: 1 ALERTA por boss (log + webhook, só antes de começar) e o selo
     vermelho. Só avisa: NUNCA retoma. Roda na pausa pelo tick (5 s) e pela amostra do diário (1 min). */
  const textoPausaBoss = () => { if (!cfg.boss || !estaPausado()) return null; const { h, m } = brt();
    if (HORAS_BOSS.includes((h + 1) % 24) && m >= 50) return { h: (h + 1) % 24, antes: true, tx: `ALERTA: script pausado e o boss das ${hhBoss((h + 1) % 24)} começa em ${60 - m} min; retome para entrar` };
    if (HORAS_BOSS.includes(h) && m < 5) return { h, antes: false, tx: `ALERTA: script pausado e o boss das ${hhBoss(h)} já começou${m ? ` há ${m} min` : ''}; retome para entrar` };
    return null; };
  const badgePausado = () => { const a = textoPausaBoss(); if (a) { badge(a.tx, true); return; }
    const t = +(LS.get('pausaEstado', null) || {}).t || 0, min = t > 0 ? Math.floor((Date.now() - t) / 60e3) : 0;
    badge(min >= 1 ? `⏸ pausado há ${Math.floor(min / 60)}h ${min % 60}m (clique para retomar)` : '⏸ pausado (clique para retomar)'); };
  const avisoPausaBoss = () => { if (encerrado) return false; const a = textoPausaBoss(); if (!a) return false;
    const u = LS.get('avisoPausaBoss', null), novo = a.antes && !(u && u.h === a.h && Date.now() - u.t < 2 * 36e5);
    if (novo) { LS.set('avisoPausaBoss', { h: a.h, t: Date.now() }); log(a.tx); }
    badge(a.tx, true); return novo; };
  /* v8.5 R-v85-4 TICKET QUE NÃO SUBIU: guarda por personagem (ticketBoss.<nome>) o boss em que entrou e o contador desse horário antes de entrar; depois do boss relê o painel.
     Só alerta e registro: nenhuma decisão de entrada usa isto. O Dark Father fica de fora: ele gasta os tickets, não dá um. */
  let slotAntes = null; // { nome, h, v, tx }: contador (e texto do painel, v8.6) lido logo antes do clique em Entrar
  const elPainelBoss = () => [...document.querySelectorAll('.boss-gauntlet')].find(e => /\d{1,2}:00/.test(e.textContent || '')) || null;
  const textoPainelBoss = () => { const e = elPainelBoss(); return e ? textoComEspacos(e).slice(0, 160) : ''; };
  /* v8.6 R-v86-7 RESUMO POR BOSS: resumoBoss.<nome> = { h, t, entrou, mortes, reentradas } (sobrevive à recarga). Só registro. Morte = fora da arena sem vitória (mesmo critério da reentrada). */
  let mortoNoBoss = false, tMorteNoBoss = 0, reentrando = false; // reentrada só conta quando a arena aparece de novo (vários cliques em Entrar = 1)
  const resumoBoss = campo => { try { const nome = nomePersonagem(), h = proximoBossH(), k = 'resumoBoss.' + nome; if (!nome) return; let r = LS.get(k, null);
    if (!r || r.h !== h || Date.now() - r.t > 2 * 36e5) r = { h, t: Date.now(), entrou: false, mortes: 0, reentradas: 0 };
    if (campo === 'entrou') r.entrou = true; else r[campo]++; LS.set(k, r); } catch {} };
  const morteNoBoss = () => { if (mortoNoBoss) return; mortoNoBoss = true; tMorteNoBoss = Date.now(); resumoBoss('mortes'); }; // 1x por saída da arena
  const logResumoBoss = () => { try { const nome = nomePersonagem(), r = LS.get('resumoBoss.' + nome, null), tk = LS.get('ticketBoss.' + nome, null); mortoNoBoss = false; reentrando = false; if (!nome) return;
    const vale = r && Date.now() - r.t < 2 * 36e5, h = vale ? r.h : proximoBossH(), t = tk && tk.h === h && Date.now() - tk.t < 2 * 36e5 ? tk : null;
    log(`boss ${hhBoss(h)}: entrou ${vale && r.entrou ? 'sim' : 'não'}, mortes ${vale ? r.mortes : 0}, reentradas ${vale ? r.reentradas : 0}, ticket ${t && t.ok && t.antes != null ? 'recebido' : t && t.alertou ? 'não subiu' : '?'}${(() => { /* v8.7 R-v87-2/4 */ const de = Date.now() - 2 * 36e5, l = lugarDoBoss(nome, h, de), e = energiaDoBoss(nome, h, de);
      return (l ? `, lugar #${l.pos}/${l.total}${l.dano != null ? `, dano ${l.dano}` : ''}${h === horaDF() ? '' /* gasta tickets, não dá */ : `, ticket esperado: ${l.pos <= l.total / 2 ? 'sim' : l.pos <= 50 ? 'talvez' : 'não'} (metade de cima = lugar <= M/2; o jogo cita 'pelo menos o top 50': entre M/2 e 50 é incerto)`}` : '') + (e ? `, energia ${e}` : ''); })()}`); } catch {} };
  /* v8.7 R-v87-2 LUGAR E DANO: lidos da tela de vitória ('Your place: #N of M', 'Your damage: X') e guardados em bossLugar.<nome> (últimos 20: { t, h, pos, total, dano }).
     Texto que não casa = não registra. */
  const numeroJogo = t => { const m = String(t || '').trim().match(/^([\d.,]*\d)\s*([kmb])?$/i); if (!m) return null; let n = m[1]; // '12,345' e '12.345' = milhar; '1.2K' = 1200
    if (/^\d{1,3}([.,]\d{3})+$/.test(n) && !m[2]) n = n.replace(/[.,]/g, ''); else { const i = Math.max(n.lastIndexOf('.'), n.lastIndexOf(',')); if (i >= 0) n = n.slice(0, i).replace(/[.,]/g, '') + '.' + n.slice(i + 1); }
    const v = parseFloat(n) * ({ k: 1e3, m: 1e6, b: 1e9 }[(m[2] || '').toLowerCase()] || 1); return Number.isFinite(v) ? Math.round(v) : null; };
  const lerLugar = tx => { const t = String(tx || ''), m = t.match(/(?:your\s+(?:place|position|rank)|(?:seu\s+lugar|sua\s+(?:posi[çc][ãa]o|coloca[çc][ãa]o)))\s*:?\s*#?\s*(\d+)\s*[ºª]?\s*(?:of|de|\/)\s*#?\s*(\d+)/i);
    if (!m || !(+m[1] >= 1) || !(+m[2] >= +m[1])) return null;
    const d = t.match(/(?:your\s+damage|seu\s+dano)\s*:?\s*(\d[\d.,]*(?:\s?[kmb](?![a-z]))?)/i); return { pos: +m[1], total: +m[2], dano: d ? numeroJogo(d[1].replace(/[.,]+$/, '')) : null }; };
  const horaBossAtual = nome => { const r = LS.get('resumoBoss.' + nome, null); if (r && r.entrou && Date.now() - r.t < 2 * 36e5) return r.h; const { h } = brt(); return janelaBoss() ? proximoBossH() : h - h % 4; };
  const bossLugares = nome => { if (nome) { const l = LS.get('bossLugar.' + nome, []); return Array.isArray(l) ? l : []; }
    const o = {}; for (const k of Object.keys(localStorage)) if (k.startsWith('uoAuto.bossLugar.')) { const n = k.slice(17); o[n] = bossLugares(n); } return o; };
  const registrarLugar = (nome, tx) => { const g = nome && lerLugar(tx); if (!g) return null;
    const e = { t: Date.now(), h: horaBossAtual(nome), ...g }, l = bossLugares(nome), u = l[l.length - 1];
    if (u && u.h === e.h && e.t - u.t < 2 * 36e5) l.pop(); // a mesma tela lida de novo não conta duas vezes
    l.push(e); LS.set('bossLugar.' + nome, l.slice(-20)); return e; };
  const lugarDoBoss = (nome, h, desde) => bossLugares(nome).filter(x => x && x.h === h && x.t >= desde).pop() || null;
  /* v8.7 R-v87-4 ENERGIA NAS HORAS DE BOSS: SÓ REGISTRO (nenhum limite usa isto). energiaBoss.<nome> = { h, t, min, fonte, logou, clicou }: 1 linha por boss e personagem; a leitura
     guardada é a última antes do 1º clique em Entrar (vai para a linha-resumo e para o ALERTA de ticket). */
  const anotarEnergiaBoss = (nome, { clicou = false, logar = true } = {}) => { try { const h = proximoBossH(); if (!nome || !HORAS_BOSS.includes(h)) return false;
    const k = 'energiaBoss.' + nome, agora = Date.now(); let r = LS.get(k, null); if (!r || r.h !== h || agora - r.t > 2 * 36e5) r = { h, t: agora, min: null, fonte: 'estimada' };
    if (!r.clicou) { const b = nome === nomePersonagem() ? energiaMin() : null, e = b ?? energiaEstimada(nome); if (e != null) { r.min = e; r.fonte = b != null ? 'barra' : 'estimada'; } r.clicou = clicou; }
    const sai = logar && !r.logou; if (sai) r.logou = true; LS.set(k, r);
    if (sai) { const nv = (nome === nomePersonagem() ? nivelPersonagem() : null) ?? (LS.get('chars', []) || []).find(c => c && c.nome === nome)?.nivel;
      log(`boss ${hhBoss(h)}: energia de ${nome} ${r.min ?? '?'} min (${r.fonte}), nível ${nv ?? '?'}, tickets ${ticketsDF(nome) ?? '?'}/5`); }
    return sai; } catch { return false; } };
  const energiaDoBoss = (nome, h, desde) => { const r = LS.get('energiaBoss.' + nome, null); return r && r.h === h && r.t >= desde && r.min != null ? `${r.min} min (${r.fonte})` : ''; };
  const contadorSlot = (h, p) => { const v = p && p.porHora ? p.porHora[h] : null; return Number.isFinite(v) ? v : null; };
  const guardarSlotAntes = () => { anotarEnergiaBoss(nomePersonagem(), { clicou: true, logar: false }); /* v8.7 R-v87-4: só guarda */ try { const h = proximoBossH(), nome = nomePersonagem(), v = contadorSlot(h, lerPainelBoss()), tx = textoPainelBoss(); if (nome && (v != null || tx)) slotAntes = { nome, h, v, tx }; } catch {} };
  const ticketEntrou = () => { try { const h = proximoBossH(), nome = nomePersonagem(); if (!nome || h === horaDF()) return;
    const r = LS.get('ticketBoss.' + nome, null);
    if (r && r.h === h && Date.now() - r.t < 2 * 36e5) { LS.set('ticketBoss.' + nome, { ...r, fim: 0 }); return; } // reentrada ou recarga no mesmo boss: mantém o contador de antes
    const sl = slotAntes && slotAntes.nome === nome && slotAntes.h === h ? slotAntes : null, antes = sl?.v ?? contadorSlot(h, (LS.get('tickets', {}) || {})[nome]);
    LS.set('ticketBoss.' + nome, { h, antes, painelAntes: sl?.tx || '', /* v8.6 R-v86-9 */ t: Date.now(), fim: 0 }); } catch {} };
  const ticketFim = () => { const k = 'ticketBoss.' + nomePersonagem(), r = LS.get(k, null); if (r && !r.fim) LS.set(k, { ...r, fim: Date.now() }); };
  const conferirTicketBoss = async () => {
    const nome = nomePersonagem(), k = 'ticketBoss.' + nome; let r = nome ? LS.get(k, null) : null; if (!r || r.ok || noBoss) return;
    const agora = Date.now(); if (agora - r.t > 20 * 36e5) { LS.set(k, null); return; }
    if (!r.fim) { ticketFim(); return; } // a página recarregou antes do 'boss terminou'
    const co = LS.get('t.correioResgatado', 0), quando = co > r.fim ? co + 90e3 : r.fim + 3 * 60e3;
    if (agora < quando || (r.alertou && !(co > r.alertou))) return; // já alertou: só relê se o correio for resgatado depois
    let p = lerPainelBoss(), abri = false;
    if (contadorSlot(r.h, p) == null) { // painel fechado: abre (como o cuidarBoss), lê e fecha; no máx. 1x/min e 5 vezes
      if (agora - (r.tentT || 0) < 60e3) return;
      r = { ...r, tentT: agora, tent: (r.tent || 0) + 1 }; LS.set(k, r);
      if (!q('.boss-acoes') && !q('.boss-info')) { q('.chrome-id-boss')?.click(); abri = true; await sleep(600); p = lerPainelBoss(); } }
    const v = contadorSlot(r.h, p), painel = elPainelBoss(), tx = painel ? textoPainelBoss() : `${hhBoss(r.h)} ${v}`;
    if (v == null) { if (r.tent >= 5) { LS.set(k, null); log(`ticket do boss das ${hhBoss(r.h)}: não consegui ler o painel do boss, não dá para conferir`); } return; } // ilegível não é 'não subiu'
    lerTickets(); LS.set('t.tickets', Date.now()); if (abri) fecharGump(painel);
    if (v > 0 && (r.antes == null || v > r.antes)) { LS.set(k, { ...r, ok: true }); log(r.antes == null ? `ticket do boss das ${hhBoss(r.h)}: painel mostra ${v} (sem leitura de antes para comparar)` : `ticket do boss das ${hhBoss(r.h)} recebido`); if (r.antes != null) log(`boss ${hhBoss(r.h)}: ticket recebido`); /* v8.6 R-v86-7 */ return; }
    if (r.alertou) { LS.set(k, { ...r, alertou: agora }); return; }
    LS.set(k, { ...r, alertou: agora });
    log(`ALERTA: entrou no boss das ${hhBoss(r.h)} mas o ticket desse boss não subiu (painel: ${tx})${(() => { /* v8.6 R-v86-9 */ const vi = LS.get('bossVitoria.' + nome, null); return ` | painel antes de entrar: ${r.painelAntes || (r.antes != null ? `${hhBoss(r.h)} ${r.antes}` : 'não lido')}${vi && vi.t >= r.t ? ` | tela de vitória: ${String(vi.texto).slice(0, 400)}` : ''}`; })()}${(() => { /* v8.7 R-v87-5/4 */ const l = lugarDoBoss(nome, r.h, r.t), e = energiaDoBoss(nome, r.h, r.t - 2 * 36e5);
      return ` (regra do jogo: só a metade de cima em dano recebe; ${l ? `seu lugar: #${l.pos} de ${l.total}` : 'lugar não lido'})${e ? ` | energia antes de entrar: ${e}` : ''}`; })()}`);
    log(`boss ${hhBoss(r.h)}: ticket não subiu`); // v8.6 R-v86-7
  };

  /* ===== LEITURA DO JOGO (janelas e menus) ===== */
  // =====================================================================
  // JANELAS DO JOGO
  // =====================================================================
  // Nomes do menu em inglês e português
  const MENU = { Hunt: /^(Hunt|Caça)$/i, Progress: /^(Progress|Progresso)$/i, Wiki: /^Wiki$/i, Social: /^Social$/i, Mail: /^(Mail|Correio)$/i, Daily: /^(Daily|Di[áa]ria)$/i, Prey: /^Prey$/i, Guild: /^(Guild|Guilda)$/i, Friends: /^(Friends|Amigos)$/i };
  const menuItem = async (fam, nome) => {
    const reFam = MENU[fam] || new RegExp('^' + fam + '$', 'i');
    const reItem = MENU[nome] || new RegExp('^' + nome + '$', 'i');
    const achar = () => qa('button.chrome-icon').find(b => !b.classList.contains('chrome-familia') && reItem.test(b.innerText.trim()));
    let it = achar();
    if (!it) { const f = qa('button.chrome-familia').find(b => reFam.test(b.innerText.replace(/[▾\s]+$/, '').trim())); f && f.click(); await sleep(400); it = achar(); }
    if (it) { it.click(); await sleep(900); return true; }
    return false;
  };
  const abrirCaca = async () => {
    if (q('[data-hunt-abas]') || q('.hunt-stop')) return true;
    await menuItem('Hunt', 'Hunt');
    return !!(q('[data-hunt-abas]') || q('.hunt-stop'));
  };
  const painelGrupoAberto = () => !!q('.party-sair') || qa('p,span,div').some(e => e.childElementCount === 0 && /^(You are not in a party\.?|Você não está em um grupo\.?)$/i.test(e.textContent.trim()));
  const abrirGrupo = async () => {
    if (painelGrupoAberto()) return;
    const b = qa('button.chrome-icon').find(x => /(^|\n)\s*(Party|Grupo)$/.test(x.innerText.trim()));
    if (!b) { const f = qa('button.chrome-familia').find(x => /^Social/i.test(x.innerText.trim())); f?.click(); await sleep(400); }
    const b2 = b || qa('button.chrome-icon').find(x => /(^|\n)\s*(Party|Grupo)$/.test(x.innerText.trim()));
    if (b2) { b2.click(); await sleep(700); }
  };
  // Caçando/em grupo sem depender de a janela estar aberta
  const cacando = () => !!q('.hunt-stop') || !!document.querySelector('[data-hunt-ativo="true"]');
  // número de membros: lê o selo do menu (funciona com o menu fechado) ou a janela do grupo
  /* v5.9.5: membros lidos do DOM sem exigir a janela visível (recolhida/fechada dava 'grupo de 1' e fazia o script se achar líder dentro do grupo de outro) */
  const cardsGrupo = () => [...document.querySelectorAll('.party-slot-card')].filter(c => !/^\s*(locked|bloqueado)\s*$/i.test(c.textContent || '') && c.querySelector('strong'));
  const nomeCard = c => (c.querySelector('strong')?.textContent || '').replace(/★/g, '').trim();
  const tamanhoGrupo = () => {
    { const cs = cardsGrupo(); if (cs.length) return cs.length; }
    for (const b of document.querySelectorAll('button.chrome-icon')) { const m = (b.textContent || '').replace(/\s+/g, ' ').trim().match(/^(\d+)\s*(Party|Grupo)$/); if (m) return +m[1]; }
    const m2 = (q('.party-sair')?.closest('.gump-frame')?.innerText || '').match(/(\d+)\s*\/\s*\d+/); return m2 ? +m2[1] : 0;
  };
  const emGrupo = () => !!q('.party-sair') || tamanhoGrupo() > 1;
  /* v5.7 helpers */
  let tpHist = [], tpSemEfeito = 0; // v5.8.3: faltava (disjuntor de teleporte); v7.0: cliques sem efeito
  /* v7.0: coordenadas na base da tela ("x 72 y 127"): primeiro um elemento cujo texto é só a coordenada (não pega linha de chat), senão o texto da página */
  const posAtual = () => { const re = /\bx\s*(\d+)\s*y\s*(\d+)\b/i; const el = qa('div,span,p,small,b,strong').find(e => /^x\s*\d+\s*y\s*\d+$/i.test((e.textContent || '').replace(/\s+/g, ' ').trim()));
    const m = (el ? el.textContent : document.body?.innerText || '').match(re); return m ? `${m[1]},${m[2]}` : ''; };
  /* v8.1 R1: o jogo não mostra mais 'x N y N' (posAtual() devolve '' sempre; o teleporte era contado como entrada mesmo sem efeito: 5x em 40 s na Free em 19/12).
     Lugar de cada membro: span.party-onde[data-party-onde] do cartão (visto de quem olha): 'comigo' = mesma área que eu, 'outra' = outra área, 'cidade' = na cidade;
     no MEU cartão (.party-eu), 'caca' = estou caçando. Teleporte confirmado = líder 'comigo' e eu 'caca'. posAtual() fica só como alternativa quando o jogo mostrar x/y. */
  const ONDE_CONHECIDOS = ['comigo', 'outra', 'cidade', 'caca'];
  const ondeDoCard = c => { const e = c && c.querySelector('[data-party-onde]'); return e ? String(e.getAttribute('data-party-onde') || '').trim() : null; };
  const lerOnde = () => { const cs = [...document.querySelectorAll('.party-slot-card')];
    const ld = cs.find(c => c.classList.contains('is-lead') || c.querySelector('.party-estrela')), eu = cs.find(c => c.classList.contains('party-eu'));
    return { lider: ondeDoCard(ld), eu: ondeDoCard(eu), n: cs.length, comSpan: cs.filter(c => c.querySelector('span.party-onde[data-party-onde]')).length }; };
  /* valor fora de {comigo, outra, cidade, caca}: registra UMA vez por valor (fica gravado) */
  const ondeNovo = v => { if (v == null || v === '' || ONDE_CONHECIDOS.includes(v)) return false; const vs = LS.get('pondeNovos', []) || [];
    if (!vs.includes(v)) { vs.push(v); LS.set('pondeNovos', vs.slice(-50)); log(`valor novo de party-onde: ${v}`); } return true; };
  const verificarOndes = () => { for (const e of document.querySelectorAll('.party-slot-card [data-party-onde]')) ondeNovo(String(e.getAttribute('data-party-onde') || '').trim()); };
  /* v8.1 R9: janela de teste de DPS 'Test build' (botões 'Restart session' / 'Stop test'): o script nunca clica nela nem a fecha; com ela aberta não clica em Teleport */
  const janelaTestBuild = () => qa('.gump-frame').find(g => /test build/i.test(g.querySelector('.gump-frame-title, .gump-frame-header')?.textContent || '')
    || [...g.querySelectorAll('button')].some(b => /^(Restart session|Stop test)$/i.test((b.textContent || '').trim()))) || null; // o BOTÃO 'Test build' (que abre a janela) não conta: fica em outra janela
  const dentroTestBuild = el => { const g = el && el.closest && el.closest('.gump-frame'); return !!g && g === janelaTestBuild(); };
  const emPausa = () => LS.get('pausa.' + nomePersonagem(), 0) > Date.now(); // v5.8.3: faltava (usada em tratarPrompts desde a v5.7.0)
  const ouroAtual = () => { const t = (q('.chrome-id-moeda')?.innerText || '').replace(/[^\d]/g, ''); return t ? +t : null; };
  const classeEfetiva = () => { const n = nomePersonagem(); return classeAtual() || ((LS.get('chars', []).find(c => c.nome === n) || {}).classe || '').toLowerCase() || 'mage'; };
  const ehFragilClasse = c => /mage|mago|ranger|archer|arqueiro/.test(String(c || '').toLowerCase());
  /* v5.8.22: fila do servidor ("In the hunt queue — N of M"): esperar, sem recarregar nem trocar de grupo/personagem */
  const emFila = () => { const f = document.querySelector('[data-hunt-fila]'); if (f) { LS.set('t.fila', Date.now()); return (f.innerText || f.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'na fila'; } return null; };
  const filaRecente = () => Date.now() - LS.get('t.fila', 0) < 3 * 60e3;
  /* v5.8.22: perto do boss não aceita teleporte para o líder (à meia-noite o teleporte puxou o Minamoto de volta para a caçada 3 vezes) */
  const pertoDoBossTp = () => { const { h, m } = brt(); return (HORAS_BOSS.includes((h + 1) % 24) && m >= 58) || (HORAS_BOSS.includes(h) && m < 3); };
  /* v8.4 B6 (parte4 M1): ZONA DE SILÊNCIO DO BOSS. De hh:56 (antes de uma hora de boss) até o fim da janela do boss nenhuma rotina longa roda (guilda, amigos, juntarMeus,
     guilda sozinho, coleta, reabastecer, correio, Prey, diária): às 15:59:2x o ciclo ficava preso numa delas e a saída pré-boss não acontecia. Reaproveita pertoDoBossTp()/janelaBoss().
     Acaba antes se o boss desta janela já terminou para este personagem (t.bossFim desde o começo da janela, ou tentativas esgotadas) e nunca vale fora do cfg.boss. */
  const quietoBoss = () => { if (!cfg.boss) return false; const { h, m } = brt();
    if (!((HORAS_BOSS.includes((h + 1) % 24) && m >= 56) || pertoDoBossTp() || janelaBoss())) return false;
    if (noBoss) return true; if (janelaBoss() && tentBoss >= 6) return false;
    const dentroDaJanela = HORAS_BOSS.includes(h) && m < 58; return !(dentroDaJanela && Date.now() - LS.get('t.bossFim', 0) < (m + 4) * 60e3); };
  const logQuieto = rotina => { if (Date.now() - LS.get('t.logQuieto', 0) > 5 * 60e3) { LS.set('t.logQuieto', Date.now()); log(`boss perto: ${rotina} fica para depois do boss`); } return true; };
  /* v8.4 G1 (parte1 M8, parte2 C1/C2, parte3/parte4): trava própria. Com grupo escolhido por você (grupoDoUsuario) ou caçada sua (cacaSoloDoUsuario), só sai por
     'usuario' (pedido explícito seu), 'boss' ou 'fim' (líder saiu/grupo desfeito); qualquer outro motivo = fica e registra 'mantenho o grupo escolhido por você (motivo)' 1x/10 min. */
  const SAIDA_LIVRE = ['usuario', 'boss', 'fim'];
  const grupoProtegido = () => { try { return grupoDoUsuario() || cacaSoloDoUsuario(); } catch { return false; } };
  const mantenhoGrupo = motivo => { if (Date.now() - LS.get('t.logMantenho', 0) > 10 * 60e3) { LS.set('t.logMantenho', Date.now()); log(`mantenho o grupo escolhido por você (${motivo || 'sem motivo'})`); } return false; };
  const sairDoGrupo = async (motivo = '') => { if (!SAIDA_LIVRE.includes(motivo) && grupoProtegido()) return mantenhoGrupo(motivo); try { await abrirGrupo(); } catch (e) {} for (let i = 0; i < 3 && (q('.party-sair') || emGrupo()); i++) { q('.party-sair')?.click(); await sleep(900); } return !q('.party-sair'); };
  const ajusteChar = () => { const a = LS.get('ajusteMorte', {})[nomePersonagem()]; if (!a) return 0; return Math.max(0, a.v - 5 * Math.floor((Date.now() - a.t) / (3 * 36e5))); };
  const semProprioFam = (fam, nome = nomePersonagem()) => ((LS.get('semProprioFam.' + nome, {}) || {})[fam] || 0) > Date.now(); // v7.5: saiu de grupo por 2 mortes em 10 min: sem grupo próprio nessa família por 60 min
  const morreuEm = fam => { const m = (LS.get('mortes', {})[nomePersonagem()] || {})[fam]; return !!m && m > Date.now() - 12 * 36e5; };
  const tetoSolo = nivel => nivel + (ehFragilClasse(classeEfetiva()) ? (cfg.margemSoloFragil ?? -6) : cfg.margemSolo) - (semProtecao() ? 5 : 0); // v5.8.20: sem Compassion/Spirituality, 5 níveis mais fácil
  const difsSolo = () => DIFS.slice(0, Math.min(DIFS.indexOf(cfg.difMaxSolo), semProtecao() ? DIFS.indexOf('facil') : 99) + 1);
  const energiaZerada = () => { const e = q('.chrome-id-energia-tempo'); if (!e) return false; const t = e.innerText.trim(); return /^0\s*(min|h)?$/i.test(t) || /^0\s*h\s*0\s*min$/i.test(t) || /sem energia|no energy|out of energy/i.test(t); };
  /* v8.4 B5 (parte1 M6, parte3 M2): texto que não é 'Xh Ymin' dava 0 ('45m', 'Full', '∞', '59s', '1d 2h') e tirava o personagem do boss e da rotação.
     Agora entende d/h/min/m/s; '∞' (VIP) e 'Full/Cheia/Max' = 1440 (24 h: valor finito, porque Infinity não sobrevive ao JSON do energiaChars); texto que não entende = null (desconhecida). */
  const ENERGIA_CHEIA = 1440;
  const energiaMin = () => { const t = String(q('.chrome-id-energia-tempo')?.innerText || '').trim(); if (!t) return null;
    if (/∞|infinit|^(full|cheia|max|m[áa]x(ima)?)$/i.test(t)) return ENERGIA_CHEIA;
    const g = re => { const x = t.match(re); return x ? +x[1] : null; }, d = g(/(\d+)\s*d(?:ias?|ays?)?\b/i), h = g(/(\d+)\s*h/i), m = g(/(\d+)\s*m(?:in(?:utos?)?)?\b/i), sg = g(/(\d+)\s*s(?:eg)?\b/i);
    if (d == null && h == null && m == null && sg == null) return /^0+$/.test(t) ? 0 : null;
    return (d || 0) * 1440 + (h || 0) * 60 + (m || 0) + (sg ? Math.ceil(sg / 60) : 0); };
  /* v8.6 R-v86-1 NOME INVÁLIDO: durante o carregamento o retrato mostrou 'in world' ('Placing X in the world') e isso virou nome de personagem (uoAuto.consumo.in world).
     nomePersonagem() devolve '' (sem personagem) para texto de carregamento ou fora do padrão (letras/dígitos, 3 a 20). Nome com espaço ou hífen só vale se já for conhecido
     (tela de personagens, cfg.meus, cfg.amigos). LS.set recusa chave terminada em '.' (chave por personagem sem nome). */
  const RE_CARREGANDO_NOME = /in (the )?world|no mundo|placing|colocando|reading the map|lendo o mapa/i;
  const nomeConhecido = n => [...(LS.get('chars', []) || []).map(c => c && c.nome), ...(cfg.meus || []), ...(cfg.amigos || [])].some(x => String(x || '').trim().toLowerCase() === String(n).toLowerCase());
  const nomeValido = n => !!n && !RE_CARREGANDO_NOME.test(n) && (/^[\p{L}\p{N}]{3,20}$/u.test(n) || nomeConhecido(n));
  const logNomeInvalido = n => { try { if (Date.now() - LS.get('t.logNomeInvalido', 0) < 36e5) return; LS.set('t.logNomeInvalido', Date.now()); log(`ignorando nome inválido ("${n.slice(0, 60)}"): carregando`); } catch {} };
  const nomePersonagem = () => { const n = (q('.chrome-portrait-wrap')?.parentElement?.innerText.split('\n')[1] || '').trim(); if (!n || nomeValido(n)) return n; logNomeInvalido(n); return ''; };
  /* v8.6 R-v86-1: chaves já gravadas com nome inválido. Só famílias de chave por personagem (ou texto de carregamento em qualquer chave); um nome desconhecido com espaço, hífen, ' ou _
     (existem no jogo: 'Yuri KC', 'Death-Knight') NÃO é apagado. */
  const RE_CHAVE_CHAR = /^uoAuto\.(alertaEquip|amigosOnline|arma|bossLugar|bossVitoria|compraInt|consertando|consumo|disjSolo|energiaBoss|equip|equipBom|equipEspera|faltaEp|faltaEquip|famFraca|fbUlt|guilda|mortes\.(?:hist|sig|lido)|parado|paradoProprio|pausa|pausaSair|perdas|pesado|pesoUn|pisoGat|portao|prog|proprioAberto|resumoBoss|semEquip|semGrupoEspera|semGrupoProtecao|semProprio|semProprioFam|semSoloProx|sessoesMob|snapEquip|ticketBoss|vestiuOk|vetoFam|vetoSpawn|vipSup|virtMorte\.[^.]+|virtPend|virtTodas)\.(.*)$/;
  const limparNomesInvalidos = () => { const fora = [];
    for (const k of Object.keys(localStorage)) { if (!k.startsWith('uoAuto.')) continue; const m = RE_CHAVE_CHAR.exec(k), n = m ? m[2] : k.slice(k.lastIndexOf('.') + 1);
      if (n && !RE_CARREGANDO_NOME.test(n) && nomeConhecido(n)) continue;
      if (k.endsWith('.') || RE_CARREGANDO_NOME.test(k) || (m && !/^[\p{L}\p{N} '_-]{3,20}$/u.test(n))) { localStorage.removeItem(k); fora.push(k.slice(7)); } }
    if (fora.length) log(`nomes inválidos: ${fora.length} chave(s) removida(s) do navegador (${fora.slice(0, 5).join(', ')}${fora.length > 5 ? '…' : ''})`);
    return fora.length; };
  /* v5.9.5: gravação protegida. Com o armazenamento do navegador cheio (~5 MB, dividido com o jogo), cada gravação dava erro e derrubava o ciclo (virtudes, pausa, boss).
     Agora: poda o que é histórico (log, diários antigos, XP, mortes vistas) e tenta de novo; se ainda falhar, avisa no selo e segue sem derrubar nada. */
  function podarArmazenamento() { try {
      const lg = JSON.parse(localStorage.getItem('uoAuto.log') || '[]'); if (lg.length > 400) localStorage.setItem('uoAuto.log', JSON.stringify(lg.slice(-Math.max(400, Math.floor(lg.length / 2))))); // v7.3: corta pela metade (era: 400 linhas)
      const ds = JSON.parse(localStorage.getItem('uoAuto.dias') || '[]'); while (ds.length > 10) localStorage.removeItem('uoAuto.dia.' + ds.shift()); localStorage.setItem('uoAuto.dias', JSON.stringify(ds));
      const xh = JSON.parse(localStorage.getItem('uoAuto.xp.hist') || '[]'); if (xh.length > 150) localStorage.setItem('uoAuto.xp.hist', JSON.stringify(xh.slice(-150)));
      for (const k of Object.keys(localStorage)) if (/^uoAuto\.(mortes\.sig|perdas|mortes\.hist)\./.test(k)) localStorage.removeItem(k);
    } catch {} }
  // v5.9.5: configuração gravada sem derrubar a inicialização quando o armazenamento está cheio
  function salvarCfg() { try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch { podarArmazenamento(); try { localStorage.setItem(KEY, JSON.stringify(cfg)); } catch {} } }
  let avisoCheio = 0;
  const LS = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('uoAuto.' + k)) ?? d; } catch { return d; } },
    set: (k, v) => { if (String(k).endsWith('.')) return false; /* v8.6 R-v86-1: chave por personagem sem nome */ const val = JSON.stringify(v); try { localStorage.setItem('uoAuto.' + k, val); return true; } catch {
      podarArmazenamento(); try { localStorage.setItem('uoAuto.' + k, val); return true; } catch {
        if (Date.now() - avisoCheio > 10 * 60e3) { avisoCheio = Date.now(); try { console.warn('[uoAuto] armazenamento do navegador cheio: não gravei ' + k); badge('⚠ armazenamento do navegador cheio (veja __uoAuto.espaco())'); } catch {} }
        return false; } } } };

  /* ===== REPARO / REABASTECIMENTO ===== */
  // =====================================================================
  // SUPRIMENTOS E REABASTECIMENTO
  // =====================================================================
  // chave do jogo -> [NPC, item da loja, peso por unidade, essencial?]
  const LOJA = {
    arrow: ['carpenter', 'arrow', 0.1, true], bolt: ['carpenter', 'bolt', 0.1, true],
    bandage: ['reagents', 'bandage', 0.1, false],
    healPotion: ['alchemist', 'heal', 1, false], curePotion: ['alchemist', 'cure', 1, false], refreshPotion: ['alchemist', 'refresh', 1, false],
    manaPotion: ['alchemist', 'mana', 1, false],
    greaterManaPotion: ['alchemist', 'greatermana', 1, false], greaterIntelligencePotion: ['alchemist', 'greaterintelligence', 1, false], // v8.9: ids conferidos no código do jogo
    greaterAgilityPotion: ['alchemist', 'greateragility', 1, false], greaterStrengthPotion: ['alchemist', 'greaterstrength', 1, false],
  };
  const REAG = ['blackPearl', 'bloodMoss', 'garlic', 'ginseng', 'mandrakeRoot', 'nightshade', 'spidersSilk', 'sulfurousAsh', 'batWing', 'graveDust', 'daemonBlood', 'noxCrystal', 'pigIron'];
  const ehReag = k => REAG.includes(k) || /silk|pearl|moss|garlic|ginseng|mandrake|nightshade|sulfurous/i.test(k);
  /* v8.9 R-v89-1: estoque fixo do item (os reagentes dividem 'reagente' e 'reagenteMaisUsado') */
  const ehReagente = k => ehReag(k) || (k !== 'bandage' && lojaDe(k)?.[0] === 'reagents');
  const estoqueDe = k => { const i = !ehReagente(k) ? k : reagMaisUsados().has(idReag(k)) ? 'reagenteMaisUsado' : 'reagente'; return cfg.estoqueFixo?.[i] || DEFAULTS.estoqueFixo[i]; };
  const idReag = k => normReag(String(k).replace(/Root$/i, '')); // 'mandrakeRoot' = 'mandrake', 'spidersSilk' = 'spiderSilk'
  /* v8.9: a taxa de consumo subestima em conta VIP com restock do jogo (ele repõe durante a caça e esconde a queda: 12 poções de mana/h medidas, ~127 reais): com VIP vale a ordem fixa */
  const reagMaisUsados = () => { const tx = temVip() ? {} : taxas(), l = Object.keys(tx).filter(k => tx[k] > 0 && ehReagente(k)).sort((a, b) => tx[b] - tx[a]), muito = l.filter(k => tx[k] >= 100);
    return new Set((muito.length ? muito : l.length ? l.slice(0, 4) : ['bloodMoss', 'mandrakeRoot', 'nightshade', 'blackPearl']).map(idReag)); };
  /* v8.9 QUANTIDADE DE UM ITEM. O painel do jogo omite o que está em zero (bandagem e poções): ausente = 0. As poções Greater dividem a linha com as mais fracas (manaPotion, agilityPotion,
     strengthPotion) e a de inteligência não aparece nele: com a mochila aberta conta pelo nome do item; senão vale a linha do painel. Inteligência sem leitura = 0, menos o que este
     personagem comprou há pouco (2/h de uso: a Greater dura 30 min, texto 'alchemist.dica' do jogo): sem isso compraria a meta inteira a cada ida. */
  const GREATER = { greaterManaPotion: ['manaPotion', /mana/i], greaterAgilityPotion: ['agilityPotion', /agili/i], greaterStrengthPotion: ['strengthPotion', /strength|for[çc]a/i], greaterIntelligencePotion: [null, /intell?ig/i] };
  const contarNaMochila = re => qa('.inventory-gump .container-slot-filled').reduce((a, e) => { const n = e.querySelector('[aria-label]')?.getAttribute('aria-label') || '';
    return /greater|maior/i.test(n) && /potion|po[çc][ãa]o/i.test(n) && re.test(n) ? a + (parseInt((e.querySelector('.container-item-amount')?.textContent || '').replace(/\D/g, ''), 10) || 1) : a; }, 0);
  const qtdSup = (sup, k) => { const g = GREATER[k]; if (!g) return sup?.[k]?.qtd ?? 0;
    const m = contarNaMochila(g[1]); if (m) return m; if (g[0]) return sup?.[g[0]]?.qtd ?? 0;
    const c = LS.get('compraInt.' + nomePersonagem(), null); return c ? Math.max(0, Math.round(c.n - 2 * (Date.now() - c.t) / 36e5)) : 0; };
  /* v8.9 R-v89-3: abaixo disto o item puxa para a loja; nos 20 min depois de reabastecer vale a metade (evita ida e volta) */
  const compraRecente = () => Date.now() - LS.get('t.reab', 0) < 20 * 60e3;
  const limiteBaixo = k => estoqueDe(k).gatilho / (compraRecente() ? 2 : 1);
  /* v7.3 PISO DE REAGENTE (mago): independe da taxa medida. v8.9: cada reagente de magia abaixo do gatilho fixo (estoqueFixo.reagente) dispara a reposição, seja qual for o peso livre;
     zero com a mochila pesada (v7.1). Chaves do painel de suprimentos (data-suprimento) e nomes como o jogo escreve. */
  const REAG_MAGO = [['blackPearl', 'Black pearl'], ['mandrakeRoot', 'Mandrake root'], ['sulfurousAsh', 'Sulfurous ash'], ['bloodMoss', 'Blood moss'], ['nightshade', 'Nightshade'], ['spidersSilk', "Spider's silk"], ['garlic', 'Garlic'], ['ginseng', 'Ginseng']];
  const normReag = x => String(x || '').toLowerCase().replace(/[^a-z]/g, '').replace(/s/g, '');
  const chaveReag = (sup, k, nomeJ) => { if (!sup) return null; if (sup[k]) return k; const nk = normReag(k), nn = normReag(nomeJ); return Object.keys(sup).find(x => { const n = normReag(x); return n === nk || n === nn || n === normReag(k.replace(/Root$/, '')); }) || null; };
  const magoConfirmado = () => /mage|mago/i.test(classeAtual() || (LS.get('chars', []).find(c => c.nome === nomePersonagem()) || {}).classe || ''); // classe desconhecida não conta como mago aqui
  const reagDeMagia = k => REAG_MAGO.some(([r, nome]) => chaveReag({ [k]: 1 }, r, nome));
  const pisoReag = () => !magoConfirmado() || pesadoAtivo(nomePersonagem()) ? 0 : cfg.estoqueFixo.reagente.gatilho / (compraRecente() ? 2 : 1);
  const reagAbaixoPiso = sup => { if (!sup) return []; if (!pisoReag()) return [];
    return REAG_MAGO.filter(([k]) => !jogoCuida(k) && !falhouNaLoja(k))
      .map(([k, nome]) => { const ch = chaveReag(sup, k, nome); return { k: ch || k, nome, qtd: ch ? (sup[ch]?.qtd ?? 0) : 0, piso: limiteBaixo(k) }; }).filter(x => x.qtd < x.piso); };
  const falhouNaLoja = k => [lojaDe(k)?.[1], lojaDe(k)?.[1] + '.' + nomePersonagem()].some(x => LS.get('falhaItem.' + x, 0) > Date.now() - 6 * 36e5); // a loja não tinha o item, ou ele está bloqueado para este personagem: 6 h sem tentar
  const lojaDe = k => LOJA[k] || (REAG.includes(k) || /silk|pearl|moss|garlic|ginseng|mandrake|nightshade|ash|wing|dust|blood|crystal|iron/i.test(k)
    ? ['reagents', k.toLowerCase().replace(/root$/, ''), 0.1, true] : null);

  /* v5.8.8: na conta VIP o jogo tem reabastecimento próprio (Hunting bot > VIP auto restock: bandagem e poções). Com restockDoJogo ligado, o script deixa poções e bandagem para o jogo e continua cuidando de reagentes, flechas, reparo e virtudes. */
  /* v5.9.3: munição pela arma na mão (lida no equipamento): besta = só bolts; arco = só arrows */
  /* v8.6 R-v86-2: a munição só vale com a arma certa na mão (a Elentari, de machado, comprou 3.472 flechas em 5 min): arrow = arco, bolt = besta; outra arma ou arma desconhecida = inútil */
  const municaoInutil = k => (k === 'arrow' || k === 'bolt') && municaoDaArma() !== k;
  let ignoraRestock = false; // v8.8 R-v88-2: true só dentro de semRestockDoJogo (rede de segurança do VIP: o item que o jogo devia repor e não repôs)
  const semRestockDoJogo = f => { ignoraRestock = true; try { return f(); } finally { ignoraRestock = false; } };
  const jogoCuida = k => !ignoraRestock && cfg.restockDoJogo === true && temVip() && (/potion/i.test(k) || ehReag(k)); // v5.9.3: o restock VIP compra reagentes e poções sem sair da caçada; bandagem e munição continuam com o script
  const lerSuprimentos = async () => {
    const b = q('.chrome-suprimentos-botao'); if (!b) return null;
    const aberto = b.getAttribute('aria-expanded') === 'true';
    if (!aberto) { b.click(); await sleep(400); }
    for (let i = 0; i < 8 && !document.querySelector('[data-suprimento]'); i++) await sleep(200); // v8.4 S3 (parte1 A2): o painel pode demorar a montar (até ~2 s)
    const l = {}; document.querySelectorAll('[data-suprimento]').forEach(e => l[e.dataset.suprimento] = { qtd: +e.dataset.qtd || 0, pouco: e.classList.contains('is-pouco') });
    if (!aberto) b.click();
    return l;
  };
  // Consumo por hora de cada item, medido enquanto caça (guardado por personagem)
  /* v8.6 R-v86-3 TETO DE CONSUMO (por hora): acima disto a leitura está errada (consumo.Elentari: 8.145 flechas/h, pico 21.747, dados de outro personagem) */
  const tetoConsumo = k => /^(arrow|bolt)s?$/i.test(k) ? 3000 : /potion|^bandages?$/i.test(k) ? 600 : ehReag(k) || lojaDe(k)?.[0] === 'reagents' ? 1500 : 2000;
  const logConsumoAbsurdo = (k, taxa) => { if (Date.now() - LS.get('t.logConsumoAbs.' + k, 0) < 36e5) return; LS.set('t.logConsumoAbs.' + k, Date.now()); log(`consumo absurdo descartado: ${k} ${Math.round(taxa)}/h`); };
  const registrarConsumo = (sup) => {
    const nome = nomePersonagem(); if (!nome || !sup) return;
    const h = LS.get('consumo.' + nome, { ult: null, taxa: {} });
    const agora = Date.now();
    h.uso ??= {}; h.pico ??= {};
    for (const o of [h.taxa, h.pico]) for (const k of Object.keys(o)) if (o[k] > tetoConsumo(k)) o[k] = tetoConsumo(k); // v8.6: valores absurdos gravados por versões antigas
    if (h.ult && cacando()) {
      const dt = (agora - h.ult.t) / 36e5;
      if (dt > 0.05 && dt < 2) for (const [k, v] of Object.entries(sup)) {
        const antes = h.ult.q[k] ?? v.qtd, gasto = antes - v.qtd;
        /* v7.3: com o estoque zerado não há o que gastar: não mede (o MagoMerDin ficou com Black pearl 0, a taxa caiu a ~0 e o reabastecimento nunca disparou).
           Só mede tempo caçando (h.ult é zerado fora da caçada) e, com uso nas últimas 48 h, a taxa não cai abaixo de 1/4 do pico recente. */
        if (gasto < 0 || antes <= 0) continue;
        if (gasto / dt > tetoConsumo(k) || (gasto > antes * 0.9 && dt * 60 < 10 && !(LS.get('t.loja', 0) >= h.ult.t))) { logConsumoAbsurdo(k, gasto / dt); continue; } // v8.6 R-v86-3
        const nova = (h.taxa[k] ?? 0) * 0.7 + (gasto / dt) * 0.3; // média móvel
        if (gasto > 0) { const recente = agora - (h.uso[k] || 0) < 48 * 36e5; h.pico[k] = Math.max(gasto / dt, recente ? (h.pico[k] || 0) * 0.98 : 0); h.uso[k] = agora; }
        const piso = agora - (h.uso[k] || 0) < 48 * 36e5 ? (h.pico[k] || 0) * 0.25 : 0;
        h.taxa[k] = Math.max(nova, piso);
      }
    }
    if (!h.ult || agora - h.ult.t > 3 * 60e3 || !cacando()) h.ult = { t: agora, q: Object.fromEntries(Object.entries(sup).map(([k, v]) => [k, v.qtd])) };
    LS.set('consumo.' + nome, h);
  };
  const taxas = () => Object.fromEntries(Object.entries(LS.get('consumo.' + nomePersonagem(), { taxa: {} }).taxa || {}).map(([k, t]) => [k, Math.min(t, tetoConsumo(k))])); // v8.6 R-v86-3: limitada ao teto. v8.9: só diz se o item é usado; não define quantidade nem gatilho
  const peso = () => { const p = qa('[role=progressbar]').find(e => /Weight|Peso/i.test(e.getAttribute('aria-label') || '')); if (p) return { atual: +p.getAttribute('aria-valuenow'), max: +p.getAttribute('aria-valuemax') };
    const m = (document.querySelector('.inventory-gump')?.textContent || '').match(/(?:Backpack|Mochila)\s*\|?\s*(\d+)\s*\/\s*(\d+)/i); return m ? { atual: +m[1], max: +m[2] } : null; }; // v5.9.15: a barra de peso saiu do topo (jogo 04/12); lê da mochila
  /* v7.1 TRAVA DE MOCHILA PESADA (12/12: Stornhad ficou ~1 h com 384/380 e 'Mochila cheia ou pesada demais' na janela de caça, abrindo e largando a mesma caçada própria).
     Com peso >= 95% do máximo, ou a mensagem do jogo na tela, marca pesado.<nome>: não abre nem entra em caçada, não reabastece e passa a vez a outro personagem livre.
     A marca vale 30 min (a rotação volta a testar depois) e é apagada quando o peso cai abaixo de 90%. O script não vende, não guarda no banco e não destrói nada: quem esvazia é o usuário. */
  const RE_MOCHILA_CHEIA = /mochila cheia ou pesada demais|backpack (is )?(full|too heavy)/i;
  const msgMochilaCheia = () => qa('div,span,p,small,strong,b,li,em').find(e => { const t = e.textContent || ''; return t.length < 200 && RE_MOCHILA_CHEIA.test(t) && !e.closest('[class*=chat]'); }) || null;
  const pesadoAtivo = nome => !!nome && LS.get('pesado.' + nome, 0) > Date.now() - 30 * 60e3;
  /* devolve { pesado, atual, max, msg }; pesado = este personagem não deve caçar agora */
  const checarPeso = () => {
    const nome = nomePersonagem(); if (!nome) return { pesado: false };
    const pz = peso(), ok = !!pz && pz.max > 0 && Number.isFinite(pz.atual), msg = !!msgMochilaCheia();
    const cheio = (ok && pz.atual >= 0.95 * pz.max) || (msg && !(ok && pz.atual < 0.9 * pz.max)); // v7.1: mensagem velha na tela não vale se o peso já caiu abaixo de 90%
    const txt = ok ? `${pz.atual}/${pz.max}` : '?/?';
    if (cheio) {
      LS.set('pesado.' + nome, Date.now());
      if (Date.now() - LS.get('t.logPesado.' + nome, 0) > 30 * 60e3) { LS.set('t.logPesado.' + nome, Date.now()); log(`ALERTA: ${nome} com a mochila pesada (${txt}${msg ? ', aviso do jogo na tela' : ''}): não abro caçada até liberar peso`); }
      return { pesado: true, atual: pz?.atual, max: pz?.max, msg };
    }
    if (LS.get('pesado.' + nome, 0)) {
      if (ok && pz.atual < 0.9 * pz.max) { LS.set('pesado.' + nome, 0); LS.set('t.logPesado.' + nome, 0); log(`${nome}: mochila liberada (${txt}): volto a caçar`); return { pesado: false, atual: pz.atual, max: pz.max }; }
      if (pesadoAtivo(nome)) return { pesado: true, atual: pz?.atual, max: pz?.max, msg }; // v7.1: entre 90% e 95%, a marca segue até vencer (30 min)
    }
    return { pesado: false, atual: pz?.atual, max: pz?.max };
  };
  /* v7.1: no ciclo. Pesado e caçando normalmente (abaixo do máximo, sem aviso do jogo): termina a caçada atual sem abrir outra.
     Caçada impossível (aviso do jogo, peso no máximo ou fora da caçada): sai da caçada e do grupo (o escolhido por você fica) e passa a vez como o 'semEquip';
     sem outro personagem livre (ou conta com um só), fica parado com o selo, sem entrar e sair em loop. */
  const tratarPesado = async nome => {
    const st = checarPeso(); if (!st.pesado) return false;
    const txt = st.atual != null && st.max ? `${st.atual}/${st.max}` : '?/?';
    const impossivel = !cacando() || st.msg || (st.atual != null && st.max > 0 && st.atual >= st.max);
    if (!impossivel) { badge(`mochila pesada (${txt}): termino esta caçada e não abro outra`); return true; }
    if (cacando()) await sairDaCacaEsperar();
    if (emGrupo() && !grupoDoUsuario()) await sairDoGrupo('mochila pesada');
    const chars = LS.get('chars', []), zs = LS.get('zerados', {});
    const livre = c => c.nome !== nome && !foraRotacao(c) && !(zs[c.nome] > Date.now() - cfg.energiaMinimaVoltar * 60e3 * 3) && !semEnergiaParaVoltar(c.nome) && !pesadoAtivo(c.nome) // v8.0: energia conhecida
      && !semEquipAtivo(c.nome) && !(LS.get('parado.' + c.nome, 0) > Date.now() - 3 * 36e5); // v7.4: semEquip 10 min (antes 2 h)
    if (cfg.trocarPersonagem !== false && chars.length > 1 && chars.some(livre) && Date.now() - LS.get('ultimaTroca', 0) > (cfg.intervaloTroca || 3) * 60e3) {
      log(`${nome} com a mochila pesada (${txt}): passo a vez a outro personagem (volto a testar em ~30 min)`);
      LS.set('escolher', true); LS.set('ultimaTroca', Date.now()); await sairDoPersonagem(); return true;
    }
    badge(`⚠ ${nome}: mochila pesada (${txt}) — esvazie a mochila; sem caçar até lá`); return true;
  };
  /* v7.1 FILTRO DE LOOT: o painel da caçada (aba Hunt > 'Take loot') tem um interruptor 'Take <item>' por item que o monstro dá. Comida de caçada e couro só pesam
     (o Stornhad tinha ~178 Hunt food na mochila). Desliga os itens de cfg.lootDesligar (mago também 'Bandages'). Não navega pelos menus: só age com o painel já aberto.
     Não se sabe se o jogo guarda a escolha entre caçadas, então reaplica no máximo a cada 5 min por personagem e só registra quando mudou algo. */
  const lootAlvos = () => { const l = Array.isArray(cfg.lootDesligar) ? cfg.lootDesligar.filter(Boolean).map(String) : ['Hunt food', 'Leather']; if (!l.length) return [];
    if (!usaBandagem() && !l.some(x => /^bandages?$/i.test(x.trim()))) l.push('Bandages');
    if (cfg.lootPocoes !== false) l.push('*potion'); // v7.2: poções do loot pesam e quase não são usadas (Stornhad, 13/12); as necessárias o reabastecimento compra. '*texto' = qualquer item que contenha o texto
    return l; };
  const normLoot = s => String(s || '').trim().toLowerCase().replace(/\s+/g, ' ').replace(/s$/, '');
  const ajustarLoot = async (forcar) => {
    const nome = nomePersonagem(), alvos = lootAlvos(); if (!nome || !alvos.length) return null;
    let sec = q('[data-hunt-loot-filtro]'), abaAntes = null;
    if (!sec) { // painel aberto em outra aba (Session / Hunting bot): passa para a aba Hunt e depois volta
      const abas = qa('.hunt-ativo-toggle'); if (!abas.length) return null;
      if (!forcar && Date.now() - LS.get('t.loot.' + nome, 0) < 5 * 60e3) return null;
      const hunt = abas.find(b => /^(Hunt|Caça|Caca)$/i.test((b.innerText || b.textContent || '').trim()));
      if (!hunt || hunt.classList.contains('is-on')) { LS.set('t.loot.' + nome, Date.now()); return null; }
      abaAntes = abas.find(b => b.classList.contains('is-on')) || null; hunt.click(); await sleep(400); sec = q('[data-hunt-loot-filtro]');
      if (!sec) { LS.set('t.loot.' + nome, Date.now()); abaAntes?.click(); return null; }
    } else if (!forcar && Date.now() - LS.get('t.loot.' + nome, 0) < 5 * 60e3) return null;
    LS.set('t.loot.' + nome, Date.now());
    const cab = sec.querySelector('.hunt-expansivel-cabeca');
    if (cab && (!sec.classList.contains('is-aberta') || cab.getAttribute('aria-expanded') === 'false') && !sec.querySelector('[role=switch]')) { cab.click(); await sleep(400); }
    else if (cab && cab.getAttribute('aria-expanded') === 'false') { cab.click(); await sleep(400); }
    const quer = new Set(alvos.filter(a => !a.startsWith('*')).map(normLoot)), contem = alvos.filter(a => a.startsWith('*')).map(a => normLoot(a.slice(1))), feitos = [];
    for (const row of sec.querySelectorAll('[title]')) {
      const m = (row.getAttribute('title') || '').match(/^(?:Take|Pegar|Coletar)\s+(.+)$/i); if (!m || !(quer.has(normLoot(m[1])) || contem.some(c => c && normLoot(m[1]).includes(c)))) continue;
      const sw = row.querySelector('[role=switch]'); if (!sw || sw.disabled || sw.getAttribute('aria-checked') !== 'true') continue;
      sw.click(); await sleep(250); feitos.push(m[1].trim());
    }
    if (abaAntes) { abaAntes.click(); await sleep(200); }
    if (feitos.length) log(`loot: desliguei ${feitos.join(', ')} (${nome})`);
    return feitos;
  };

  /* v5.9.18: a munição da arma na mão conta como usada mesmo sem medição (o Hasheed trocou arco por besta e ficou sem bolts: o consumo só existia para arrows) */
  const municaoDaArma = () => { const a = LS.get('arma.' + nomePersonagem(), ''); if (/crossbow|besta/i.test(a)) return 'bolt'; if (/bow|arco/i.test(a)) return 'arrow'; return null; };
  /* v8.9: itens que este personagem usa (chaves do painel), na ordem de prioridade da compra: reagentes (só mago: os 8 de magia e outro com consumo medido; os mais usados primeiro),
     munição da arma na mão, bandagem (menos mago), Greater Mana e Intelligence (todas as classes), Greater Agility e Strength (menos mago) e poções com consumo medido. Fora: o que o restock do jogo cuida e o que a loja negou há menos de 6 h. */
  const itensUsados = sup => {
    const tx = taxas(), ks = [];
    if (magoConfirmado()) { const mais = reagMaisUsados(), rs = [...REAG_MAGO.map(([k, nome]) => chaveReag(sup, k, nome) || k), ...Object.keys(tx).filter(k => tx[k] > 0 && ehReagente(k) && !reagDeMagia(k))];
      const ordem = [...mais]; ks.push(...rs.filter(k => mais.has(idReag(k))).sort((a, b) => ordem.indexOf(idReag(a)) - ordem.indexOf(idReag(b))), ...rs.filter(k => !mais.has(idReag(k)))); }
    ks.push(...['arrow', 'bolt'].filter(k => !municaoInutil(k)));
    if (usaBandagem()) ks.push('bandage');
    ks.push('greaterManaPotion', 'greaterIntelligencePotion', ...(usaBandagem() ? ['greaterAgilityPotion', 'greaterStrengthPotion'] : []), ...Object.keys(tx).filter(k => tx[k] > 1 && /potion/i.test(k)));
    return new Set(ks.filter(k => lojaDe(k) && estoqueDe(k) && !jogoCuida(k) && !falhouNaLoja(k)));
  };
  const pesoLegivel = () => { const pz = peso(); return pz && pz.max > 0 && Number.isFinite(pz.atual) ? pz : null; };
  /* v8.9 R-v89-2 COMPRA POR META FIXA: qtd = meta - estoque, em unidades, só a partir de 10; o consumo medido não muda a quantidade. Peso (máximo - folga - atual), nesta ordem:
     1) mínimo dos essenciais (reagentes, munição, bandagem): 2x o gatilho, ou o espaço dividido entre eles se não couber; 2) Greater Mana (o mago bebe ~127/h: a mana acaba antes dos reagentes);
     3) o resto dos essenciais, na proporção do que falta a cada um; 4) poções de atributo; 5) outras poções. A ida à loja segue a ordem de itensUsados (essenciais, mana, atributo, outras).
     pesoExtra = peso comprado que a tela ainda não mostrou; feitos = itens já tentados nesta ida. */
  const faixaCompra = k => lojaDe(k)[3] || k === 'bandage' ? 0 : k === 'greaterManaPotion' ? 1 : /^greater/.test(k) ? 2 : 3;
  /* divide 'livre' (peso) entre os itens da faixa: Map item -> peso */
  const dividirPeso = (itens, livre) => {
    const soma = (l, f) => l.reduce((a, x) => a + f(x), 0), falta = x => x.quer * x.pesoUn, minimos = soma(itens, x => x.min);
    if (soma(itens, falta) <= livre) return new Map(itens.map(x => [x, falta(x)]));
    if (minimos >= livre) return new Map(itens.map(x => [x, minimos ? x.min * livre / minimos : 0]));
    let prop = itens; // quem recebe na proporção; os outros ficam no mínimo garantido
    for (;;) { const f = (livre - soma(itens.filter(x => !prop.includes(x)), x => x.min)) / soma(prop, falta), menos = prop.filter(x => falta(x) * f < x.min);
      if (!menos.length) return new Map(itens.map(x => [x, prop.includes(x) ? falta(x) * f : x.min])); prop = prop.filter(x => !menos.includes(x)); } };
  const listaDeCompras = (sup, pesoExtra = 0, feitos = new Set()) => {
    const nome = nomePersonagem(), pz = pesoLegivel(); if (!pz || pesadoAtivo(nome)) return []; // sem peso legível ou com a mochila pesada (v7.1): nada de compras
    const itens = [...itensUsados(sup)].filter(k => !feitos.has(k)).map(k => { const [npc, id, pesoUn, ess] = lojaDe(k), { meta, gatilho } = estoqueDe(k), atual = qtdSup(sup, k), quer = meta - atual, essencial = ess || k === 'bandage';
      return { k, npc, id, pesoUn, essencial, atual, quer, gatilho, faixa: faixaCompra(k), min: essencial ? Math.max(0, Math.min(quer, 2 * gatilho - atual)) * pesoUn : 0 }; }).filter(x => x.quer >= 10);
    let livre = Math.max(0, pz.max * (1 - cfg.folgaPeso) - pz.atual - pesoExtra);
    const l = [], minimos = itens.reduce((a, x) => a + x.min, 0), mana = itens.find(x => x.faixa === 1);
    const paraMana = mana ? Math.min(mana.quer, Math.floor((livre - minimos) / mana.pesoUn + 1e-6)) : 0;
    const guardaMana = paraMana >= 10 ? paraMana * mana.pesoUn : 0; // guardado antes de encher os essenciais acima do mínimo
    for (const fx of [0, 1, 2, 3]) {
      const daFaixa = itens.filter(x => x.faixa === fx), parte = dividirPeso(daFaixa, fx === 0 ? livre - guardaMana : livre);
      for (const x of daFaixa) { const { k, npc, id, pesoUn, essencial, atual, quer, gatilho } = x; let qtd = Math.min(quer, Math.floor(parte.get(x) / pesoUn + 1e-6));
        // bandagem garantida (é o que mantém vivo): abaixo do gatilho usa também a folga do loot, sem chegar à marca de mochila pesada (95%)
        if (k === 'bandage' && qtd < 10 && atual < gatilho) qtd = Math.min(quer, Math.floor((pz.max * 0.94 - pz.atual - pesoExtra) / pesoUn + 1e-6));
        if (qtd < quer && Date.now() - LS.get(`t.logPeso.${k}.${nome}`, 0) > 30 * 60e3) { LS.set(`t.logPeso.${k}.${nome}`, Date.now());
          const falta = Math.ceil((quer - Math.max(0, qtd)) * pesoUn - 1e-6); log(`reabastecer: ${k} ${qtd < 10 ? 'não coube' : `coube em parte (${qtd} de ${quer})`}: faltam ${falta} de peso`); }
        if (qtd < 10) continue;
        l.push({ k, npc, id, pesoUn, qtd, essencial, atual }); livre = Math.max(0, livre - qtd * pesoUn); }
    }
    return l;
  };
  /* v8.9 R-v89-2: espera a tela mostrar o peso novo (até ~5 s) e registra 1x por item e personagem o peso medido por unidade. Devolve o peso comprado que a tela ainda não mostrou. */
  const conferirPeso = async (it, n, antes, pendente) => {
    for (let i = 0; i < 10; i++) { const pz = pesoLegivel(); if (!pz) break;
      if (pz.atual > antes.atual) { const nome = nomePersonagem(), m = LS.get('pesoUn.' + nome, {});
        if (!pendente && n > 0 && m[it.k] == null) { m[it.k] = +((pz.atual - antes.atual) / n).toFixed(3); LS.set('pesoUn.' + nome, m); log(`peso por unidade medido: ${it.k} ${m[it.k]}`); }
        return 0; }
      await sleep(500); }
    return pendente + n * it.pesoUn; };
  // bandagem acabando de vez também tira da caça (é a cura de ranger/guerreiro)
  /* v8.4 S1 (parte1 C1): regex sem diferenciar maiúsculas ('Mago', 'mage', 'Mage/…' composta); classe desconhecida = sem bandagem (classeEfetiva já cai em 'mage' quando não lê) */
  const usaBandagem = () => { const c = String(classeEfetiva() || '').trim(); return !!c && !/mage|mago/i.test(c); };
  /* v6.8: guarda qual item puxou o personagem para a loja (item, quantidade, limite) */
  let ultGatilho = '';
  /* v8.9 R-v89-3 GATILHO POR UNIDADES: item usado com menos que o gatilho fixo. O aviso 'pouco' do jogo só vale com menos da metade da meta (nunca para reagente, v5.8.19, nem nos
     20 min depois de comprar). Os 8 reagentes de magia ficam com reagAbaixoPiso (trava de 30 min, pisoGat). Devolve o motivo, ou '' se não está baixo. */
  const itemBaixo = (k, sup, soEssencial) => { const v = { qtd: qtdSup(sup, k), pouco: !!sup[k]?.pouco };
    if (reagDeMagia(k) || (soEssencial && !lojaDe(k)[3] && k !== 'bandage')) return '';
    const lim = limiteBaixo(k), { meta } = estoqueDe(k); if (v.qtd < lim) return `${k} ${v.qtd} < ${lim}`;
    return v.pouco && !ehReagente(k) && !compraRecente() && v.qtd < meta / 2 ? `${k} ${v.qtd} (aviso do jogo, menos da metade de ${meta})` : ''; };
  /* v5.9.18: sem munição da arma na mão, volta para comprar mesmo logo depois de reabastecer */
  const municaoMin = m => Math.min(30, estoqueDe(m).gatilho);
  const municaoBaixa = sup => { const m = municaoDaArma(); return m && sup && !jogoCuida(m) && !falhouNaLoja(m) && (sup[m]?.qtd ?? 0) < municaoMin(m) ? m : null; };
  const precisaRepor = (sup, soEssencial) => {
    { const ab = reagAbaixoPiso(sup), pg = LS.get('pisoGat.' + nomePersonagem(), {}), agora = Date.now(); // v7.3: piso de reagente do mago; o mesmo item não puxa de novo por 30 min (compra que falhou não vira loop)
      const novos = ab.filter(x => !(pg[x.k] > agora - 30 * 60e3));
      if (novos.length) { ultGatilho = `piso de reagente: ${novos.map(x => `${x.nome} ${x.qtd} < ${x.piso}`).join(', ')}`; for (const x of novos) pg[x.k] = agora; LS.set('pisoGat.' + nomePersonagem(), pg); return true; } }
    { const m = municaoBaixa(sup); if (m) { ultGatilho = `${m} ${sup[m]?.qtd ?? 0} (menos de ${municaoMin(m)}, munição da arma)`; return true; } } // v5.9.18: sem munição da arma na mão = volta para comprar
    if (!sup || !Object.keys(sup).length) return false; // painel não lido: nada vale como zero
    const pg = LS.get('pisoGat.' + nomePersonagem(), {}), agora = Date.now();
    return [...itensUsados(sup)].some(k => { const r = itemBaixo(k, sup, soEssencial); if (!r) return false;
      if (/potion/i.test(k)) { if (pg[k] > agora - 30 * 60e3) return false; pg[k] = agora; LS.set('pisoGat.' + nomePersonagem(), pg); } // v8.9: poção também não puxa de novo por 30 min (sem ouro ou guardando o das virtudes, a ida se repetiria a cada ciclo)
      ultGatilho = r; return true; });
  };

  /* v8.8 R-v88-2: itens do VIP zerados ou quase: essenciais e a poção de cura (só com consumo medido). v8.9: o limite do aviso é 1/4 do gatilho (reagente 25, munição 62, bandagem 10):
     o restock do jogo mantém ~50 de cada reagente, e com o gatilho inteiro o aviso sairia sempre. Devolve [{ k, nome, qtd }]. */
  const NOME_SUP = { bandage: 'bandagem', arrow: 'flecha', bolt: 'bolt', healPotion: 'poção de cura', ...Object.fromEntries(REAG_MAGO) };
  const acabandoVip = sup => semRestockDoJogo(() => !sup || !Object.keys(sup).length ? [] : [...itensUsados(sup)]
    .filter(k => k === 'healPotion' || k === 'bandage' || (lojaDe(k)[3] && !(reagDeMagia(k) && !pisoReag())))
    .map(k => ({ k, nome: NOME_SUP[k] || REAG_MAGO.find(([r]) => idReag(r) === idReag(k))?.[1] || k, qtd: qtdSup(sup, k) })).filter(x => x.qtd === 0 || x.qtd < estoqueDe(x.k).gatilho / 4));

  const motivoReab = pre => /^piso de reagente/.test(ultGatilho) ? ultGatilho : pre + ultGatilho; // v7.3: 'reabastecendo (piso de reagente: Black pearl 0 < 100)'
  let ultCompra = 0; // unidades da última compra
  const comprar = async (npc, id, qtd, essencial = false) => { // v8.4 S4: essencial (bandagem/munição/reagente) para a reserva das virtudes
    const abrirNpcs = async () => { if (q('[data-npc]')) return; const f = qa('button.chrome-familia').find(b => /^(Town|Cidade)/i.test(b.innerText.trim())); f?.click(); await sleep(400); qa('button.chrome-icon').find(b => /^NPCs?$/i.test(b.innerText.trim()))?.click(); await sleep(900); };
    await abrirNpcs();
    if (!q(`.city-shop-gump [data-loja-item="${id}"]`)) {
      q('[data-npcs-voltar]')?.click(); await sleep(300);
      q(`[data-npc="${npc}"]`)?.click(); await sleep(700);
      q(`[data-npc-ir="${npc}"]`)?.click();
      for (let i = 0; i < 60 && !q(`.city-shop-gump [data-loja-item="${id}"]`); i++) {
        await sleep(1000);
        if (i >= 6 && q('.city-shop-gump [data-loja-item]')) break; // v5.8.7: loja aberta mas sem o item: não espera 60 s
        if (i === 5 && /Leave the hunt|Saia da caça/i.test(q('.npcs-acoes')?.innerText || '')) { await sairDaCacaEsperar(); q(`[data-npc-ir="${npc}"]`)?.click(); }
      }
    }
    let cel = q(`.city-shop-gump [data-loja-item="${id}"]`);
    if (!cel && q('.city-shop-gump [data-loja-item]')) { /* v5.8.7: id diferente (ex.: spiderssilk x spidersilk): acha pelo nome sem letras repetidas/pontuação */
      const norm = x => String(x).toLowerCase().replace(/[^a-z]/g, '').replace(/s/g, ''), todos = qa('.city-shop-gump [data-loja-item]');
      cel = todos.find(c => norm(c.getAttribute('data-loja-item')) === norm(id));
      if (cel) { log(`loja de ${npc}: ${id} está como ${cel.getAttribute('data-loja-item')}`); id = cel.getAttribute('data-loja-item'); }
      else { log(`loja de ${npc}: sem o item ${id}; ids: ${todos.map(c => c.getAttribute('data-loja-item')).slice(0, 40).join(',')}`); LS.set('falhaItem.' + id, Date.now()); return false; }
    }
    if (!cel) { log(`loja de ${npc} não abriu`); LS.set('falhaItem.' + id, Date.now()); return false; }
    let ouro = parseInt((q('.city-shop-saldo')?.innerText || '').split('\n')[0].replace(/\D/g, ''), 10);
    if (!Number.isFinite(ouro)) { const oa = ouroAtual(); if (oa != null) ouro = oa; } // v8.4 S3 (parte1 A3): saldo da loja ilegível: usa o ouro do topo
    const semLeitura = m => { if (Date.now() - LS.get('t.logLojaIlegivel', 0) > 36e5) { LS.set('t.logLojaIlegivel', Date.now()); log(`loja de ${npc}: ${m}: não compro ${id}`); } return false; };
    if (!Number.isFinite(ouro)) return semLeitura('saldo de ouro ilegível'); // v8.4 S3: sem saldo legível a loja não compra
    /* v8.4 S4 (parte1 M2): com Compassion/Spirituality pendentes (semProtecao), item não essencial não gasta abaixo da reserva das virtudes (reservaOuro); o essencial segue com ouroMinimo */
    const pisoOuro = semProtecao() && !essencial ? Math.max(+cfg.ouroMinimo || 0, +cfg.reservaOuro || 0) : (+cfg.ouroMinimo || 0);
    const porReserva = pisoOuro > (+cfg.ouroMinimo || 0);
    if (ouro < pisoOuro) { if (porReserva && ouro >= (+cfg.ouroMinimo || 0)) { log(`${id}: guardo o ouro das virtudes (${ouro} gp, reserva ${pisoOuro} gp com Compassion/Spirituality pendentes): não compro este item agora`); return 'reserva'; }
      log(`ouro abaixo do mínimo (${ouro} gp): sem compras`); return 'sem-ouro'; }
    if (cel.classList.contains('is-locked')) { /* v8.9: bloqueado (Alchemy do alquimista, nível...): lê o motivo no detalhe do item (o clique só seleciona) e não tenta de novo por 6 h com este personagem */
      cel.click(); await sleep(500);
      const mot = [...new Set(qa('.city-shop-gump .city-shop-detail [data-loja-requisito], .city-shop-gump .city-shop-detail .city-shop-hint').map(e => (e.textContent || '').trim()).filter(Boolean))].join('; ').slice(0, 160);
      LS.set('falhaItem.' + id + '.' + nomePersonagem(), Date.now()); log(`${id}: bloqueado nessa loja (${mot || 'motivo não lido'}); não tento de novo por 6 h com ${nomePersonagem()}`); return false; }
    cel.click(); await sleep(500);
    const det = q('.city-shop-gump .city-shop-detail'); if (!det) return false;
    // não deixa a compra derrubar o ouro abaixo do mínimo
    const preco = parseInt((det.innerText.match(/(\d[\d,.]*)\s*\n?\s*(each|cada)/i) || [])[1]?.replace(/\D/g, ''), 10);
    if (!(preco > 0)) return semLeitura('preço ilegível'); // v8.4 S3 (parte1 A3): sem preço legível a trava de ouro não vale: não compra
    qtd = Math.min(qtd, Math.floor((ouro - pisoOuro) / preco));
    if (qtd < 10) { log(`${id}: ouro não dá para comprar acima do ${porReserva ? 'da reserva das virtudes' : 'mínimo'}`); return porReserva ? 'reserva' : 'sem-ouro'; }
    det.querySelector('[data-loja-passo="zerar"]')?.click(); await sleep(150);
    let falta = qtd - 1;
    /* v8.9: poções só têm o passo +10 (o clique num +100 que não existe era contado como comprado); o resto vai no botão '+', de 1 em 1 */
    for (const passo of [1000, 100, 10]) { const bp = () => det.querySelector(`[data-loja-passo="${passo}"]`); while (falta >= passo && bp()) { bp().click(); falta -= passo; await sleep(80); } }
    { const mais = () => [...det.querySelectorAll('.city-shop-qty button')].find(x => (x.textContent || '').trim() === '+'); while (falta > 0 && falta < 10 && mais()) { mais().click(); falta--; await sleep(80); } }
    const b = det.querySelector('.city-shop-action'); if (!b || b.disabled) { log(`não deu para comprar ${id} (ouro?)`); return false; }
    if (!/^(Buy|Comprar)\b/i.test((b.innerText || b.textContent || '').trim())) { log(`loja de ${npc}: o botão de ação diz '${(b.innerText || b.textContent || '').trim().slice(0, 40)}', não 'Buy/Comprar': não clico (nunca vender)`); return false; } // v8.4 S3 (parte1 A4)
    b.click(); await sleep(1500);
    LS.set('t.loja', Date.now()); /* v8.6 */ ultCompra = qtd - falta; log(`comprou ${ultCompra} ${id}`);
    return true;
  };

  /* v5.8.22: cada reparo tira 10% da durabilidade MÁXIMA de cada peça consertada (texto do jogo), e só existe 'Repair all'. Antes de clicar, lê na tela cada peça (dur/max) e só conserta se a média estiver em reparoMedia (35%) ou menos, ou alguma em reparoMin (15%) ou menos. */
  const valeReparar = txt => { const ps = [...String(txt).matchAll(/(\d+)\s*\/\s*(\d+)\s*→/g)].map(m => +m[1] / +m[2]).filter(r => r >= 0 && r <= 1.01); if (!ps.length) return null; const media = ps.reduce((a, r) => a + r, 0) / ps.length, min = Math.min(...ps); return { vale: media <= (cfg.reparoMedia ?? 0.35) || min <= (cfg.reparoMin ?? 0.15), media, min, n: ps.length }; };
  /* v5.9.3: a tela de reparo mostra só ícones (data-loja-item='reparar…'); a durabilidade está no tooltip de cada um ('durability 267 / 300') */
  const lerReparoTooltips = async () => { const ps = []; let anterior = '';
    const sumir = async () => { for (const el of qa('.item-tooltip-anchor, [data-loja-item], .paperdoll-slot')) for (const ev of ['pointerout', 'pointerleave', 'mouseout', 'mouseleave']) el.dispatchEvent(new (ev.startsWith('pointer') ? (window.PointerEvent || MouseEvent) : MouseEvent)(ev, { bubbles: true })); for (let i = 0; i < 8 && q('.item-tooltip'); i++) await sleep(80); };
    await sumir(); // v5.9.10: um tooltip velho (do arco lido no equipamento) foi lido como se fosse das 3 peças do Tailor e consertou peças a 99%
    for (const b of qa('.city-shop-gump [data-loja-item^=reparar]')) { const rc = b.getBoundingClientRect(), o = { bubbles: true, clientX: rc.x + rc.width / 2, clientY: rc.y + rc.height / 2 };
      for (const ev of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'mousemove']) b.dispatchEvent(new (ev.startsWith('pointer') ? (window.PointerEvent || MouseEvent) : MouseEvent)(ev, o));
      let t = ''; for (let i = 0; i < 8 && (!t || t === anterior); i++) { await sleep(120); t = q('.item-tooltip')?.innerText || ''; }
      if (t && t === anterior) { t = ''; } else anterior = t; // mesmo texto do item anterior = tooltip velho: não conta
      for (const ev of ['pointerout', 'pointerleave', 'mouseout', 'mouseleave']) b.dispatchEvent(new (ev.startsWith('pointer') ? (window.PointerEvent || MouseEvent) : MouseEvent)(ev, o));
      const m = t.match(/durab\w*\s*(\d+)\s*\/\s*(\d+)/i); if (m && +m[2] > 0) ps.push(+m[1] / +m[2]); await sleep(60); }
    if (!ps.length) return null; const media = ps.reduce((a, b) => a + b, 0) / ps.length, min = Math.min(...ps);
    return { vale: media <= (cfg.reparoMedia ?? 0.35) || min <= (cfg.reparoMin ?? 0.15), media, min, n: ps.length }; };
  const repararTudo = async (forcar, forcarTudo) => { // v5.9.2: forcar = peça conhecida no fim (lida no equipamento): conserta mesmo sem ler a tela; v7.5: forcarTudo = peça quebrada/na mochila: clica 'Repair all' sem olhar os limiares
    const res = { consertou: [], bloqueado: [], nada: [] }; LS.set('t.loja', Date.now()); // v8.6
    /* v5.5.3: cada ofício conserta só as próprias peças (Ferreiro: armas/armaduras de metal; Tailor: couro/tecido; Carpenter: arcos/madeira). Antes só o Ferreiro era visitado e o resultado nunca era registrado. */
    for (const npc of ['farmbuy', 'tailor', 'carpenter']) {
      try {
        q('.city-shop-gump .gump-frame-close')?.click(); await sleep(300);
        if (!q('[data-npc]')) { const f = qa('button.chrome-familia').find(b => /^(Town|Cidade)/i.test(b.innerText.trim())); f?.click(); await sleep(400); qa('button.chrome-icon').find(b => /^NPCs?$/i.test(b.innerText.trim()))?.click(); await sleep(900); }
        q('[data-npcs-voltar]')?.click(); await sleep(300);
        q(`[data-npc="${npc}"]`)?.click(); await sleep(700);
        q(`[data-npc-ir="${npc}"]`)?.click();
        for (let i = 0; i < 40 && !q('.city-shop-gump'); i++) await sleep(1000);
        /* v8.4 S3 (parte1 M1): a aba de reparo nunca é o 'Repair all' (que seria clicado sem conferir os limiares); com o 'Repair all' já na tela, não clica em aba nenhuma */
        if (!q('[data-loja-reparar-tudo]')) { const aba = qa('.city-shop-gump button').find(b => /^(Repair|Reparar|Consertar)/i.test(b.innerText.trim()) && !b.matches('[data-loja-reparar-tudo]') && !/\b(all|tudo|todos?)\b/i.test(b.innerText));
          if (!aba) { log(`reparo ${npc}: sem aba de reparo`); continue; }
          aba.click(); await sleep(800); }
        let tudo = q('[data-loja-reparar-tudo]'); for (let i = 0; i < 6 && !tudo; i++) { await sleep(500); tudo = q('[data-loja-reparar-tudo]'); } // v5.9.10: a aba do Carpenter demora a montar (arco do Minamoto a 28% ficou sem conserto)
        if (!tudo) { res.nada.push(npc); log(`reparo ${npc}: nada a consertar com este ofício`); }
        else if (tudo.disabled || tudo.getAttribute('aria-disabled') === 'true') { const tb = tudo.innerText.replace(/\s+/g, ' ').trim(); res.bloqueado.push({ npc, txt: tb }); log(`reparo ${npc}: BOTÃO BLOQUEADO (${tb}) — falta ouro ou material?`); }
        else if (forcarTudo) { const txt = tudo.innerText.replace(/\s+/g, ' ').trim(); tudo.click(); await sleep(1200); res.consertou.push(npc); log(`reparo ${npc}: ${txt} (forçado: peça quebrada ou fora do corpo)`); }
        else { const txt = tudo.innerText.replace(/\s+/g, ' ').trim(); const av = valeReparar(q('.city-shop-gump')?.innerText || '') || await lerReparoTooltips();
          if (!av && forcar) { tudo.click(); await sleep(1200); res.consertou.push(npc); log(`reparo ${npc}: ${txt} (tela ilegível, mas há peça no fim: consertei)`); }
          else if (!av) log(`reparo ${npc}: não consegui ler as peças na tela, não reparei (${txt})`);
          else if (!av.vale) log(`reparo ${npc}: ${av.n} peça(s), média ${Math.round(av.media * 100)}%, pior ${Math.round(av.min * 100)}%: ainda não vale (cada reparo custa 10% do máximo)`);
          else { tudo.click(); await sleep(1200); res.consertou.push(npc); log(`reparo ${npc}: ${txt} (média ${Math.round(av.media * 100)}%, pior ${Math.round(av.min * 100)}%)`); } }
        q('.city-shop-gump .gump-frame-close')?.click();
      } catch (e) { log('reparo falhou: ' + e.message); }
    }
    return res;
  };

  // Coleta dos workers: vai até cada NPC de ofício e clica em "Collect" se houver estoque
  const temVip = () => !!q('.chrome-vip-selo-vip');
  /* v5.9.8: a lista de NPCs (abre sem sair da caçada) mostra "ready to collect" em cada worker cheio: lê só a lista */
  const abrirListaNpcs = async () => { if (!q('[data-npc]')) { const f = qa('button.chrome-familia').find(b => /^(Town|Cidade)/i.test(b.innerText.trim())); f?.click(); await sleep(400); qa('button.chrome-icon').find(b => /^NPCs?$/i.test(b.innerText.trim()))?.click(); await sleep(900); } return !!q('[data-npc]'); };
  const workersProntos = async () => { if (!(await abrirListaNpcs())) return null; const r = ['mina', 'fazenda', 'couro', 'lenhador'].filter(k => /ready to collect|pronto para coletar|para coletar/i.test(q(`[data-npc="${k}"]`)?.innerText || '')); q('.npcs-gump .gump-frame-close')?.click(); return r; };
  const coletarWorkers = async (soEstes) => {
    if (!cfg.coletarWorkers || temVip()) return; // com VIP a coleta é automática
    if (quietoBoss() && logQuieto('coleta dos workers')) return; // v8.4 B6
    if (!soEstes) { const pr = await workersProntos(); if (pr && !pr.length) { LS.set('t.coleta', Date.now()); return; } if (pr) soEstes = pr; } // v5.9.18: só visita quem está pronto (14:40 e 18:00 visitou os 4 e coletou 0)
    for (const role of (soEstes && soEstes.length ? soEstes : ['mina', 'fazenda', 'couro', 'lenhador'])) {
      try {
        if (!q('[data-npc]')) { const f = qa('button.chrome-familia').find(b => /^(Town|Cidade)/i.test(b.innerText.trim())); f?.click(); await sleep(400); qa('button.chrome-icon').find(b => /^NPCs?$/i.test(b.innerText.trim()))?.click(); await sleep(900); }
        q('[data-npcs-voltar]')?.click(); await sleep(300);
        if (!q(`[data-npc="${role}"]`)) continue;
        q(`[data-npc="${role}"]`).click(); await sleep(700);
        const velhos = new Set(qa('button').filter(x => /^(Collect|Coletar|Harvest|Colher)\b/i.test(x.innerText.trim()))); // v5.9.4: não pegar o botão da janela anterior (fazendeiro pulado depois da mina)
        q(`[data-npc-ir="${role}"]`)?.click();
        let b = null;
        for (let i = 0; i < 45 && !b; i++) { await sleep(1000); b = qa('button').find(x => !velhos.has(x) && /^(Collect|Coletar|Harvest|Colher)\b/i.test(x.innerText.trim())); }
        const qtdCol = +((b?.innerText || '').match(/^(?:Collect|Coletar|Harvest|Colher)\s+(\d+)/i) || [])[1] || 0;
        if (b && !b.disabled && qtdCol > 0) { const txtCol = b.innerText.trim(); b.click(); await sleep(1200); log(`${role}: ${txtCol}`); } // v5.9.21: texto antes do clique (depois vira 'Collect 0')
        else log(`${role}: nada a coletar${b ? ` (${b.innerText.trim().slice(0, 40)}${b.disabled ? ', bloqueado' : ''})` : ' (botão não encontrado)'}`);
        b?.closest('[class*=gump],[class*=janela],[class*=mina],[class*=fazenda]')?.querySelector('.gump-frame-close')?.click(); await sleep(300);
      } catch (e) { log(`coleta ${role} falhou: ${e.message}`); }
    }
    q('.npcs-gump .gump-frame-close')?.click();
    LS.set('t.coleta', Date.now());
  };

  const sairDaCacaEsperar = async () => {
    if (!cacando()) return;
    await abrirCaca(); // o botão "Leave" só existe com a janela de caça aberta
    q('.hunt-stop')?.click(); await sleep(1000);
    btnTxt(/^(Leave in|Sair em)/i)?.click();
    for (let i = 0; i < 20 && cacando(); i++) await sleep(1000);
    await sleep(2000);
  };

  let comprando = false;
  /* v8.8 R-v88-1 VIP NÃO SAI DA CAÇADA PARA COMPRAR: o 'VIP auto restock' do jogo repõe sem sair. Vale para toda chamada de reabastecer() com o personagem caçando, menos a troca de
     personagem (vai sair de qualquer jeito) e o item essencial zerado há mais de 10 min (cuidarSupVip). Fora da caçada compra normalmente. */
  const vipFicaNaCacada = () => cfg.vipNaoSaiParaReabastecer !== false && temVip() && cacando();
  const reabastecer = async (motivo, { trocando = false, zerado = null } = {}) => {
    if (!cfg.reabastecer || comprando) return false;
    if (!trocando && !zerado && vipFicaNaCacada()) return false; // v8.8 R-v88-1
    if (quietoBoss() && logQuieto('reabastecer')) return false; // v8.4 B6
    const sup = await lerSuprimentos();
    /* v8.4 S3 (parte1 A2): leitura de suprimentos vazia ou que falhou NUNCA vira 'estoque zero' (comprava 500 de cada reagente a cada ida à cidade): aborta, log 1x/h */
    if (!sup || !Object.keys(sup).length) { if (Date.now() - LS.get('t.logSupVazio', 0) > 36e5) { LS.set('t.logSupVazio', Date.now()); log(`reabastecer (${motivo}): não consegui ler os suprimentos (${sup ? 'painel vazio' : 'botão de suprimentos não encontrado'}): não compro nada`); } return false; }
    /* v8.9 R-v89-2: o peso só aparece com a mochila aberta; sem ele não compra */
    const verPeso = async () => { if (!pesoLegivel()) await abrirMochila(); if (pesoLegivel()) return true;
      if (Date.now() - LS.get('t.logPesoIlegivel', 0) > 36e5) { LS.set('t.logPesoIlegivel', Date.now()); log(`reabastecer (${motivo}): peso da mochila ilegível: não compro`); } return false; };
    if (!(await verPeso())) return false;
    const planejar = (...a) => zerado ? semRestockDoJogo(() => listaDeCompras(...a)) : listaDeCompras(...a);
    const lista = planejar(sup);
    if (!lista.length) return false;
    if (zerado && (qtdSup(sup, zerado.k) > 0 || !lista.some(x => x.k === zerado.k))) return false; // v8.8: o jogo já repôs, ou não dá para comprar o item (peso): não sai à toa
    comprando = true;
    try {
      const estavaEmGrupo = emGrupo();
      if (Date.now() - LS.get('t.falhaLoja', 0) < 10 * 60e3) return false; // falhou há pouco: espera
      if (zerado) log(`VIP: ${zerado.nome} zerado por 10 min; saio para comprar`); // v8.8 R-v88-2
      await sairDaCacaEsperar();
      log(`reabastecendo (${motivo})`); LS.set('t.reab', Date.now()); diaContar(nomePersonagem(), 'reposicoes'); // v7.3: diário
      let falhou = false;
      /* v8.9 R-v89-2: um item por vez; antes de cada um relê o estoque e o peso e refaz a conta */
      const feitos = new Set(); let pendente = 0;
      for (;;) {
        const agora = await lerSuprimentos(); if (!agora || !Object.keys(agora).length) { log('reabastecer: não consegui reler os suprimentos: paro de comprar'); break; }
        if (!(await verPeso())) break;
        const it = planejar(agora, pendente, feitos)[0]; if (!it) break;
        feitos.add(it.k); const antes = pesoLegivel(), r = await comprar(it.npc, it.id, it.qtd, !!it.essencial);
        if (r === 'sem-ouro') break; if (r === false) falhou = true;
        if (r === true) { if (GREATER[it.k]?.[0]) feitos.add(GREATER[it.k][0]); /* mesma linha do painel, que demora a atualizar */
          if (it.k === 'greaterIntelligencePotion') LS.set('compraInt.' + nomePersonagem(), { n: it.atual + ultCompra, t: Date.now() });
          pendente = await conferirPeso(it, ultCompra, antes, pendente); }
      }
      if (falhou) LS.set('t.falhaLoja', Date.now());
      if (cfg.reparar) await repararTudo();
      q('.city-shop-gump .gump-frame-close')?.click(); await sleep(300);
      if (estavaEmGrupo && emGrupo()) await voltarAoGrupo('reabastecimento'); // v8.4 S2
      return true;
    } finally { comprando = false; }
  };
  /* v8.8 R-v88-2 REDE DE SEGURANÇA DO VIP: caçando sem sair para comprar, avisa o que está acabando (1x/30 min por item e personagem; a linha vira ALERTA, que vai ao webhook, no máx.
     1x/h na conta) e, com um essencial ZERADO por mais de 10 min caçando, sai e compra. A poção de cura só avisa (a falta dela nunca tirou da caçada). vipSup.<nome> = { visto, zero: { item: desde },
     aviso: { item: t } }; mais de 5 min sem leitura (pausa, boss, outro personagem) recomeça a contagem. Nunca sai a menos de 10 min do boss nem na zona de silêncio dele. */
  const menosDe10MinDoBoss = () => { if (!cfg.boss) return false; const { h, m } = brt(); return HORAS_BOSS.includes((h + 1) % 24) && m >= 50; };
  const zerarContagemVip = nome => { const st = LS.get('vipSup.' + nome, null); if (st && Object.keys(st.zero || {}).length) LS.set('vipSup.' + nome, { ...st, zero: {} }); };
  const cuidarSupVip = async (nome, sup) => {
    if (!cfg.reabastecer || !nome || !sup || !Object.keys(sup).length) return false; // leitura que falhou nunca vale como 'zerado'
    const agora = Date.now(), st = { zero: {}, aviso: {}, ...LS.get('vipSup.' + nome, {}) }, itens = acabandoVip(sup);
    if (agora - (st.visto || 0) > 5 * 60e3) st.zero = {};
    for (const k of Object.keys(st.zero)) if (!itens.some(x => x.k === k && x.qtd === 0)) delete st.zero[k];
    const avisos = [];
    for (const x of itens) { if (x.qtd === 0) st.zero[x.k] ??= agora; if (agora - (st.aviso[x.k] || 0) >= 30 * 60e3) { st.aviso[x.k] = agora; avisos.push(x); } }
    st.visto = agora; LS.set('vipSup.' + nome, st);
    for (const x of avisos) { const externo = agora - LS.get('t.vipSupExterno', 0) >= 36e5; if (externo) LS.set('t.vipSupExterno', agora);
      log(`${externo ? 'ALERTA: ' : ''}VIP: ${x.nome} acabando em ${nome} (${x.qtd}); o reabastecimento do jogo não repôs. Confira Hunting bot > VIP auto restock`); }
    const z = itens.filter(x => x.qtd === 0 && x.k !== 'healPotion' && agora - st.zero[x.k] > 10 * 60e3).sort((a, b) => st.zero[a.k] - st.zero[b.k])[0];
    if (!z || menosDe10MinDoBoss() || quietoBoss()) return false;
    if (!(await reabastecer(`VIP: ${z.nome} zerado`, { zerado: z }))) return false;
    zerarContagemVip(nome); return true;
  };

  /* ===== ROTINAS (correio, diária, Prey) ===== */
  // =====================================================================
  // ROTINAS: correio, recompensa diária, Prey
  // =====================================================================
  const fecharGump = el => el?.closest('.gump-frame')?.querySelector('.gump-frame-close')?.click();
  const resgatarCorreio = async () => {
    if (quietoBoss() && logQuieto('correio')) return; // v8.4 B6
    if (!(await menuItem('Social', 'Mail'))) return;
    await sleep(800);
    const b = q('.correio-resgatar-tudo');
    if (b && !b.disabled) { b.click(); await sleep(1500); log('correio resgatado (tickets/prêmios)'); LS.set('t.correioResgatado', Date.now()); /* v8.5 */ }
    fecharGump(q('.correio-resgatar-tudo'));
  };
  const resgatarDiaria = async () => {
    if (quietoBoss() && logQuieto('recompensa diária')) return; // v8.4 B6
    if (!(await menuItem('Progress', 'Daily'))) return;
    await sleep(900);
    const d = qa('[data-diaria-dia]').find(b => !b.disabled && !/perdido|resgatado|futuro/.test(b.dataset.estado || ''));
    if (d) { d.click(); await sleep(1500); log('recompensa diária resgatada'); }
    fecharGump(q('[data-diaria-dia]'));
  };
  const cuidarPrey = async () => {
    if (quietoBoss() && logQuieto('Prey')) return; // v8.4 B6
    const trio = qa('.hunt-trio-nome').map(e => e.innerText.trim());
    if (!trio.length) return; // só faz sentido caçando
    const fams = trio.map(familiaDoMonstro).filter(Boolean);
    if (!(await menuItem('Hunt', 'Prey'))) return;
    await sleep(900);
    const gratis = qa('[data-prey-slot] button').find(b => /new list|nova lista/i.test(b.innerText) && !/gp|\d{3}/.test(b.innerText));
    const opcoes = qa('[data-prey-bicho]');
    const alvo = opcoes.find(o => trio.some(n => n.toLowerCase() === o.innerText.trim().toLowerCase()))
      || opcoes.find(o => fams.includes(familiaDoMonstro(o.innerText.trim())))
      || opcoes.find(o => ehMissao(o.innerText.trim())); // monstro de missão da guilda: vamos caçá-lo
    if (alvo) { alvo.click(); await sleep(1200); log('Prey escolhido: ' + alvo.innerText.trim()); }
    else if (gratis && opcoes.length) { gratis.click(); await sleep(1200); log('Prey: nova lista grátis'); }
    fecharGump(q('[data-prey-slot]'));
  };

  // Caçando no grupo de outro: confere se a caçada atual cabe no nível (o líder pode ter subido a dificuldade)
  const conferirCacaAtual = () => {
    const corpo = q('.hunt-coluna-extra-corpo'); if (!corpo || !bestiarioPronto()) return null;
    const di = (q('.hunt-dificuldade-icone')?.getAttribute('src')?.match(/dif(\d)/) || [])[1];
    if (!di) return null;
    const dif = DIFS[+di - 1];
    const nomes = qa('.hunt-trio-nome').map(n => ({ nome: n.innerText.trim(), de: difDeTexto(n.parentElement?.querySelector('.hunt-trio-qtd')?.innerText || '') }));
    const recs = nomes.filter(n => !n.de || DIFS.indexOf(n.de) <= DIFS.indexOf(dif)).map(n => {
      for (const f of Object.values(BESTIARIO)) { const c = f.criaturas.find(c => semArtigo(c.nome) === semArtigo(n.nome)); if (c) return c.rec; }
      return null; }).filter(x => x != null);
    if (!recs.length) return null;
    return Math.max(...recs) + ((cfg.penalidadeDif || {})[dif] || 0) + ajusteChar();
  };
  /* ===== LEITURA DO JOGO (guilda) ===== */
  // =====================================================================
  // GUILDA: membros, sigla e missões (lido da janela da guilda a cada 2 h)
  // =====================================================================
  // guilda é por personagem (Stornhad e Minamoto podem estar em guildas diferentes na mesma conta)
  // líder das missões: o primeiro da lista cfg.liderGuilda que é da MINHA guilda (ou eu mesmo)
  const liderMissoes = () => { const lista = [].concat(cfg.liderGuilda || []), eu = nomePersonagem(), m = guilda().membros;
    return lista.find(n => n === eu || m.includes(n)) || null; };
  const guilda = () => LS.get('guilda.' + nomePersonagem(), { tag: null, membros: [], missoes: [], t: 0 });
  const lerGuilda = async () => {
    if (quietoBoss() && logQuieto('leitura da guilda')) return; // v8.4 B6
    q('[data-guilda-sub]')?.closest('.gump-frame')?.querySelector('.gump-frame-close')?.click(); // v5.9.18: janela de outro personagem aberta = guilda errada (MagoMerDin lido como SA2)
    await sleep(300); if (!(await menuItem('Social', 'Guild'))) return;
    await sleep(1200);
    const g = q('[data-guilda-sub]')?.closest('.gump-frame'); if (!g) return;
    const tag = (g.querySelector('.guilda-sigla')?.innerText || '').replace(/[\[\]\s]/g, '') || null;
    q('[data-guilda-sub="membros"]')?.click(); await sleep(800);
    const membros = qa('.guilda-membro-nome').map(e => e.innerText.trim());
    /* v5.9.21: quem está online (para disparar a reavaliação de grupo). A marcação exata da lista ainda não é conhecida: procura 'online' na linha */
    const linhaMembro = e => e.closest('[class*=membro]:not(.guilda-membro-nome)') || e.parentElement;
    const online = qa('.guilda-membro-nome').filter(e => { const r = linhaMembro(e); return !!r && (/(^|[\s-])(online|is-online|on)($|\s)/i.test(r.className) || !!r.querySelector('[class*=online]:not([class*=offline])')); }).map(e => e.innerText.trim());
    if (LS.get('diag.guilda', '') !== hoje()) { LS.set('diag.guilda', hoje()); const r0 = qa('.guilda-membro-nome')[0]; if (r0) log(`diag guilda: linha de membro '${(linhaMembro(r0)?.className || '').slice(0, 80)}', ${online.length} online detectados`); }
    q('[data-guilda-sub="missoes"]')?.click(); await sleep(1000);
    const missoes = qa('[data-guilda-missao]').map(e => {
      const linha = e.innerText.split('\n').find(l => l.includes(':') && l.includes(',')) || '';
      const pg = (e.innerText.match(/(\d[\d.,]*)\s*\/\s*(\d[\d.,]*)/) || []).slice(1).map(x => +x.replace(/[.,]/g, '')); // v5.9.21: progresso, se a janela mostrar
      return { id: e.getAttribute('data-guilda-missao'), feita: e.classList.contains('feita'), criaturas: linha.split(':').slice(1).join(':').split(',').map(x => x.trim()).filter(Boolean), prog: pg.length === 2 ? pg : null };
    });
    if (LS.get('diag.missao', '') !== hoje()) { const m0 = qa('[data-guilda-missao]').find(e => !e.classList.contains('feita')); if (m0) { LS.set('diag.missao', hoje()); log(`diag missão: '${m0.innerText.replace(/\s+/g, ' ').slice(0, 140)}'`); } }
    { /* v5.9.21: gatilhos da reavaliação: a missão da caçada atual terminou; alguém da guilda ficou online */
      const ant = guilda(), ug = LS.get('ultimoGrupo', {}), famAtual = LS.get('cacaDoScript', {}).fam;
      const abertasFam = new Set(missoes.filter(m => !m.feita).flatMap(m => m.criaturas).map(familiaDoMonstro).filter(Boolean));
      if (ug.missao && famAtual && ant.t && !abertasFam.has(famAtual)) LS.set('gatilhoReavaliar', { motivo: 'missão concluída', t: Date.now() });
      else { const novos = Array.isArray(ant.online) ? online.filter(n => n !== nomePersonagem() && !ehMeu(n) && !ant.online.includes(n)) : []; if (ant.t && Date.now() - ant.t < 90 * 60e3 && novos.length) LS.set('gatilhoReavaliar', { motivo: `${novos.slice(0, 3).join(', ')} ficou online`, t: Date.now() }); } }
    g.querySelector('.gump-frame-close')?.click();
    LS.set('guilda.' + nomePersonagem(), { tag, membros, online, missoes, t: Date.now() });
    log(`guilda ${tag || '?'}: ${membros.length} membros${online.length ? ` (${online.length} online)` : ''}; missões abertas: ${missoes.filter(m => !m.feita).map(m => m.id + (m.prog ? ` ${m.prog[0]}/${m.prog[1]}` : '')).join(', ') || 'nenhuma'}`);
  };
  /* v5.9.26 (jogo 10/12): lista de amigos mostra online, 'Caçando: <dungeon>' / 'Na cidade' e nível. Amigo (não meu) que começa a caçar dispara a reavaliação. */
  const lerAmigos = async () => {
    if (cfg.lerAmigos === false) return;
    if (quietoBoss() && logQuieto('lista de amigos')) return; // v8.4 B6
    const jaAberta = !!q('.friends-row');
    if (!jaAberta) { if (!(await menuItem('Social', 'Friends'))) { if (LS.get('diag.amigos', '') !== hoje()) { LS.set('diag.amigos', hoje()); log('lista de amigos: item do menu não encontrado'); } return; } await sleep(1200); }
    const rows = qa('.friends-row'), nome = nomePersonagem();
    const lista = rows.map(r => { const ne = r.querySelector('.friends-nome'); const nm = String(ne?.childNodes[0]?.textContent || ne?.innerText || '').replace(/\s*\[.*$/, '').trim(); const od = r.querySelector('[data-amigo-onde]');
      return { nome: nm, on: !!r.querySelector('.friends-ponto-on'), onde: od?.getAttribute('data-amigo-onde') || null, dg: String(od?.innerText || '').replace(/^[^:]*:\s*/, '').trim(), lv: +String(r.querySelector('.friends-lv')?.innerText || '').replace(/\D/g, '') || null }; }).filter(x => x.nome);
    if (!jaAberta) rows[0]?.closest('.gump-frame')?.querySelector('.gump-frame-close')?.click();
    if (!lista.length) return;
    const ant = LS.get('amigosOnline.' + nome, null), cac = lista.filter(a => a.on && a.onde === 'caca' && !ehMeu(a.nome));
    if (ant && Date.now() - ant.t < 90 * 60e3) { const antes = new Set((ant.lista || []).filter(a => a.on && a.onde === 'caca').map(a => a.nome)); const novos = cac.filter(a => !antes.has(a.nome)).map(a => a.nome);
      if (novos.length && Date.now() - LS.get('t.gatilhoAmigo', 0) > 60 * 60e3) { LS.set('t.gatilhoAmigo', Date.now()); LS.set('gatilhoReavaliar', { motivo: `${novos.slice(0, 3).join(', ')} começou a caçar`, t: Date.now() }); } } // v5.9.28: no máximo 1 por hora (cada reavaliação para a caçada ~30 s)
    LS.set('amigosOnline.' + nome, { t: Date.now(), lista });
    log(`amigos: ${lista.filter(a => a.on).length}/${lista.length} online${cac.length ? '; caçando: ' + cac.map(a => a.nome + (a.dg ? ` (${a.dg})` : '')).join(', ') : ''}`);
  };
  const ehGuilda = nome => !!nome && guilda().membros.some(m => m.toLowerCase() === String(nome).trim().toLowerCase());
  /* v5.9.7: missão da guilda DO PERSONAGEM (SA, SA2…) ainda aberta hoje = prioridade sobre o XP; todas feitas = XP primeiro */
  const missoesPendentes = () => cfg.focarMissoes !== false && guilda().missoes.some(m => !m.feita);
  const criaturasMissao = () => cfg.focarMissoes ? guilda().missoes.filter(m => !m.feita).flatMap(m => m.criaturas) : [];
  const ehMissao = monstro => !!monstro && criaturasMissao().some(c => semArtigo(c) === semArtigo(monstro));

  // Sou o líder do grupo? (na janela do grupo o líder tem ★ logo depois do nome)
  const souLider = () => {
    { const cs = cardsGrupo(), eu = nomePersonagem(); if (cs.length && eu) { const c = cs.find(x => nomeCard(x) === eu); if (c) return c.classList.contains('is-lead') || /★/.test(c.querySelector('strong')?.textContent || ''); } } // v5.9.5
    const t = (q('.party-sair')?.closest('.gump-frame')?.innerText || '').split('\n').map(x => x.trim());
    if (!t.length || t.length < 3) return tamanhoGrupo() <= 1; // janela fechada: só sei se estou sozinho
    const i = t.indexOf(nomePersonagem()); return i >= 0 && t[i + 1] === '★';
  };
  // A caçada atual conta para alguma missão aberta da guilda?
  const cacaAtualEhMissao = () => {
    const missao = criaturasMissao(); if (!missao.length) return true; // sem missão aberta: tanto faz
    const famMissao = new Set(missao.map(familiaDoMonstro).filter(Boolean));
    return qa('.hunt-trio-nome').some(n => ehMissao(n.innerText.trim()) || famMissao.has(familiaDoMonstro(n.innerText.trim())));
  };

  /* v8.7 R-v87-7: compara sem a tag de guilda ('[SA] Elentari' = 'Elentari'), com o mesmo semTag do liderRuimMeu (v8.6) */
  const ehMeu = n => (cfg.meus || []).some(a => a.toLowerCase() === semTag(n).toLowerCase());
  const rankMeu = n => { const i = (cfg.meus || []).findIndex(a => a.toLowerCase() === semTag(n).toLowerCase()); return i < 0 ? 99 : i; };
  const lideraDupla = () => (cfg.lideresDupla || []).includes(nomePersonagem()) && Date.now() - LS.get('t.duplaDesiste.' + nomePersonagem(), 0) > 60 * 60e3 && !soloProibido(); // v7.7: quem não caça sozinho não abre a própria para o parceiro
  const temMeuNoGrupo = () => { const p = cardsGrupo().map(nomeCard).join('\n') || q('.party-sair')?.closest('.gump-frame')?.innerText || ''; return (cfg.meus || []).some(a => a !== nomePersonagem() && p.includes(a)); };
  const temAmigoNoGrupo = () => { const p = cardsGrupo().map(nomeCard).join('\n') || q('.party-sair')?.closest('.gump-frame')?.innerText || ''; return [...cfg.amigos, ...guilda().membros].some(a => p.includes(a) && a !== nomePersonagem()); };

  /* ===== TROCA DE PERSONAGEM ===== */
  // =====================================================================
  // TROCA DE PERSONAGEM (energia zerada)
  // =====================================================================
  const sairDoPersonagem = async () => {
    q('.settings-trigger')?.click(); await sleep(700);
    qa('button').find(b => b.innerText.trim() === 'Account' || b.innerText.trim() === 'Conta')?.click(); await sleep(500);
    (q('.settings-logout') || q('.settings-nav-sair'))?.click(); await sleep(1500);
    // confirmação "Log out? ... Leave in 5 s"
    btnTxt(/^(Leave in|Sair em)/i)?.click(); await sleep(9000);
  };
  // true = deve descansar (não caçar) por estar recuperando energia
  // Só descansa quem está parado: se já está caçando (ex.: comprou energia), segue até zerar
  /* v8.0: ENERGIA CONHECIDA de cada personagem: última leitura na tela (energiaChars, gravada a cada ciclo) + recarga estimada igual à regra dos zerados (60 min em 3 h); leitura de
     mais de 12 h não vale (desconhecida = como antes). Sem energia para voltar = zerado recente OU energia estimada abaixo de cfg.energiaMinimaVoltar. */
  const RECARGA_POR_MIN = 1 / 3;
  const registrarEnergia = (nome, min = energiaMin()) => { if (!nome || min == null) return; const m = LS.get('energiaChars', {}) || {}; m[nome] = { min, t: Date.now() }; LS.set('energiaChars', m); };
  const energiaEstimada = nome => { const r = (LS.get('energiaChars', {}) || {})[nome]; if (!r || !(+r.t) || Date.now() - r.t > 12 * 36e5) return null; return Math.floor((+r.min || 0) + Math.max(0, Date.now() - r.t) / 60e3 * RECARGA_POR_MIN); };
  const semEnergiaParaVoltar = nome => { const zs = LS.get('zerados', {}) || {}; if (zs[nome] > Date.now() - cfg.energiaMinimaVoltar * 60e3 * 3) return true; const e = energiaEstimada(nome); return e != null && e < (+cfg.energiaMinimaVoltar || 60); };
  const hhmm = m => `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`;
  const textoEnergia = nome => { const e = energiaEstimada(nome); return e != null ? `energia ${hhmm(Math.max(0, e))}` : 'energia zerada'; };
  const logSemEnergia = nome => { const m = LS.get('t.logSemEnergia', {}) || {}; if (Date.now() - (m[nome] || 0) < 10 * 60e3) return; m[nome] = Date.now(); LS.set('t.logSemEnergia', m); log(`troca: não passo a vez para ${nome} (${textoEnergia(nome)})`); };
  /* v7.5: outros personagens da rotação que podem jogar agora (energia: não zerado recente; fora da rotação, sem equipamento, mochila pesada ou parado não contam) */
  const outrosDisponiveis = (nome = nomePersonagem()) => { const zs = LS.get('zerados', {}) || {};
    return (LS.get('chars', []) || []).filter(c => c && c.nome && c.nome !== nome && !foraRotacao(c) && !(zs[c.nome] > Date.now() - cfg.energiaMinimaVoltar * 60e3 * 3) && !semEnergiaParaVoltar(c.nome) // v8.0
      && !semEquipAtivo(c.nome) && !pesadoAtivo(c.nome) && !(LS.get('parado.' + c.nome, 0) > Date.now() - 3 * 36e5) && !faltaConhecida(c.nome)); }; // v7.8: com falta de equipamento conhecida não conta como disponível (o atual segue com a energia mínima sozinho)
  /* v7.5: energia mínima para voltar a caçar: 60 com outro personagem disponível; sem nenhum, cfg.energiaMinimaSozinho (15). Personagem do boss com o boss perto segue com 60. */
  const energiaMinima = (nome = nomePersonagem()) => {
    const base = +cfg.energiaMinimaVoltar || 60, so = Math.min(base, +cfg.energiaMinimaSozinho || 15);
    if (outrosDisponiveis(nome).length) return base;
    if (cfg.boss) { const { h, m } = brt(); if (HORAS_BOSS.includes((h + 1) % 24) && m >= 45) { const b = personagemDoBoss(); if (b && b.nome === nome) return base; } }
    return so;
  };
  const descansando = () => {
    if (cacando()) return false;
    const zs = LS.get('zerados', {}), nome = nomePersonagem(), z = zs[nome]; if (!z) return false;
    const min = energiaMinima(nome);
    if ((energiaMin() ?? 0) >= min) { delete zs[nome]; LS.set('zerados', zs); if (min < (+cfg.energiaMinimaVoltar || 60)) log(`${nome}: nenhum outro personagem disponível na rotação: volto a caçar com ${energiaMin()} min de energia (mínimo sozinho ${min})`); return false; }
    return Date.now() - z < 12 * 36e5;
  };
  const trocarPersonagem = async () => {
    const nome = nomePersonagem(); if (!nome) return;
    if (pertoDoBossTp()) return; // v7.5: nada de troca entre hh:58 e hh:03
    const zerou = energiaZerada();
    const zerados = LS.get('zerados', {}); if (zerou && !(zerados[nome] > Date.now() - 36e5)) { zerados[nome] = Date.now(); LS.set('zerados', zerados); }
    if (zerou) registrarEnergia(nome, 0); // v8.0
    const chars = LS.get('chars', []);
    if (chars.length < 2) { if (!trocarPersonagem.avisado) { log('energia zerada, mas só conheço 1 personagem nesta conta (dê F5 para o script ler a tela de personagens)'); trocarPersonagem.avisado = true; } return; }
    const ult = LS.get('ultimaTroca', 0); if (Date.now() - ult < (cfg.intervaloTroca || 3) * 60e3) return;
    const recente = c => zerados[c.nome] > Date.now() - cfg.energiaMinimaVoltar * 60e3 * 3 || semEnergiaParaVoltar(c.nome); // v8.0: energia conhecida
    const outrosLivres = chars.filter(c => c.nome !== nome && !recente(c) && !foraRotacao(c));
    const maior = chars.slice().sort((a, b) => b.nivel - a.nivel)[0];
    if (!outrosLivres.length && maior.nome === nome) return; // todos zerados e já estou no de maior nível: descansa aqui
    if (!outrosLivres.length && maior.nome !== nome && (recente(maior) || foraRotacao(maior))) { /* v8.0: nenhum outro com energia: descansa aqui (antes saía e voltava com o mesmo a cada 3 min) */
      chars.filter(c => c.nome !== nome && !foraRotacao(c)).forEach(c => logSemEnergia(c.nome)); return; }
    if (!zerou && !outrosDisponiveis(nome).length) return; // v7.5: descansando: só troca se houver outro personagem livre
    LS.set('ultimaTroca', Date.now());
    await reabastecer('antes de trocar de personagem', { trocando: true }); // v8.8: também no VIP caçando
    if (Date.now() - LS.get('t.coleta', 0) > 60 * 60e3) await coletarWorkers(); // v5.9.2
    { const ld = emGrupo() && !souLider() ? liderAtual() : null; if (ld && !ehMeu(ld)) { LS.set('herdarGrupo', { lider: ld, usuario: !!grupoDoUsuario(), t: Date.now() }); log(`o próximo personagem tenta herdar o grupo de ${ld}`); } } // v5.9.21
    log(zerou ? `energia de ${nome} zerada: trocando de personagem` : `${nome} descansando (${energiaMin() ?? '?'} min de energia) e há outro personagem livre (${outrosDisponiveis(nome).map(c => c.nome).join(', ')}): trocando de personagem`);
    LS.set('escolher', true);
    await sairDoPersonagem();
  };


  const classeAtual = () => { const t = q('.chrome-portrait-wrap')?.parentElement?.innerText.split('\n')[2] || ''; return (t.split('·')[0] || '').trim().toLowerCase(); };
  /* ===== LEITURA DO JOGO (wiki) ===== */
  // =====================================================================
  // LEITURA DA WIKI (Bestiário) -> tabela de níveis recomendados
  // =====================================================================
  const lerBestiario = async () => {
    log('lendo o bestiário da wiki…');
    if (!q('.livro')) await menuItem('Progress', 'Wiki');
    await sleep(1500);
    if (!q('.livro')) { log('não abriu a wiki'); return false; }
    qa('.livro-marcador').find(b => /Bestiary|Besti[áa]rio/i.test(b.innerText))?.click(); await sleep(800);
    q('.livro-versao:not(.livro-versao-paragon)')?.click(); await sleep(500);
    for (let i = 0; i < 12; i++) { const e = q('.livro-canto-esq'); if (!e) break; e.click(); await sleep(250); }
    const dados = {};
    for (let pagina = 0; pagina < 20; pagina++) {
      for (const b of qa('.livro-entrada')) {
        const nome = (b.querySelector('.livro-entrada-nome')?.innerText || b.innerText.split('\n')[0]).trim();
        b.click();
        for (let i = 0; i < 40; i++) { await sleep(100); const t = q('.besta-titulo')?.innerText.trim() || ''; if (t.startsWith(nome) && q('.besta-lista')) break; }
        await sleep(120);
        const kv = {};
        q('.besta-lista')?.querySelectorAll('dt').forEach(dt => kv[dt.innerText.trim()] = dt.nextElementSibling?.innerText.trim());
        const recTxt = kv['Recommended level'] || kv['Nível recomendado'] || '';
        const rec = parseInt(recTxt, 10);
        const dif = difDeTexto(q('.besta-onde')?.innerText);
        const famTxt = (q('.besta-familia')?.innerText || '').replace(/^.*?:\s*/, '').trim();
        const fam = famTxt.replace(/\s*(STRONG|ELITE|FORTE|ELITE)\s*$/i, '').trim() || nome;
        const papel = /ELITE/i.test(famTxt) ? 'elite' : /STRONG|FORTE/i.test(famTxt) ? 'forte' : 'comum';
        if (!Number.isFinite(rec) || !dif) continue;
        (dados[fam] ??= { card: null, criaturas: [] }).criaturas.push({ nome, rec, dif, papel, xp: parseInt((kv['Experience'] || kv['Experiência'] || '').replace(/\D/g, ''), 10) || 0 });
      }
      const pg = (q('.livro')?.innerText.match(/(\d+)\s*(?:of|de)\s*(\d+)/) || []);
      if (pg[1] && pg[1] === pg[2]) break;
      const d = q('.livro-canto-dir'); if (!d) break; d.click(); await sleep(700);
    }
    // liga cada família ao card de caçada (o card leva o nome da criatura comum)
    for (const f of Object.values(dados)) f.card = f.criaturas.filter(c => c.papel === 'comum').map(c => slug(c.nome))[0] || null;
    q('.livro')?.closest('.gump-frame')?.querySelector('.gump-frame-close')?.click();
    if (Object.keys(dados).length < 10) { log('bestiário incompleto, tento de novo depois'); return false; }
    BESTIARIO = dados; try { localStorage.setItem(BKEY, JSON.stringify({ ts: Date.now(), dados })); } catch { podarArmazenamento(); try { localStorage.setItem(BKEY, JSON.stringify({ ts: Date.now(), dados })); } catch {} }
    log(`bestiário lido: ${Object.keys(dados).length} famílias`);
    return true;
  };

  // Entra sozinho se a conta tiver um personagem só (após recarregar)
  const entrarPersonagem = async () => {
    const botoes = qa('button.char-enter'); if (!botoes.length) return;
    { const ev = LS.get('esperarVisivel', 0); // v5.9.21: depois de 2 carregamentos presos, não entra no mundo com a janela escondida (não gasta energia à toa)
      /* v8.4 B7 (parte4 A4): perto do boss (de hh:50 até o fim da janela) a espera pela janela visível segura no máx. 60 s (antes até 30 min: a conta perdia o boss inteiro) */
      const bossPerto = cfg.boss && (() => { const { h, m } = brt(); return janelaBoss() || pertoDoBossTp() || (HORAS_BOSS.includes((h + 1) % 24) && m >= 50); })();
      if (ev && Date.now() - ev < 6 * 36e5 && !(document.hasFocus() && !document.hidden) && Date.now() - LS.get('t.tentaEntrar', 0) < (bossPerto ? 60e3 : 30 * 60e3)) { badge(`janela escondida: aguardando ficar em primeiro plano para entrar (ou ${bossPerto ? '60 s: boss perto' : '30 min'})`); return; }
      if (ev) LS.set('t.tentaEntrar', Date.now()); }
    const chars = botoes.map(b => { const t = b.innerText.split('\n').map(x => x.trim()).filter(Boolean); return { b, nome: t.find(x => !/^#|^Level|^Nível|^Enter$|^Entrar$/i.test(x) && !/^(Mage|Warrior|Ranger|Archer|Paladin|Berserker|Necromancer|Spellweaver|Mago|Guerreiro|Arqueiro)$/i.test(x)), classe: (t.find(x => /^(Mage|Warrior|Ranger|Archer|Paladin|Berserker|Necromancer|Spellweaver|Mago|Guerreiro|Arqueiro)$/i.test(x)) || '').toLowerCase(), nivel: +((t.find(x => /^(Level|Nível)/i.test(x)) || '').replace(/\D/g, '')) }; });
    LS.set('chars', chars.map(c => ({ nome: c.nome, nivel: c.nivel, classe: c.classe })));
    let alvo = chars[0];
    /* v7.5: troca recusada com 'already in the world': espera ~3 min e tenta o MESMO personagem (não volta para o que está sem energia) */
    let tp = LS.get('trocaPend', null), retry = false;
    if (tp && (!tp.alvo || !chars.some(c => c.nome === tp.alvo) || Date.now() - (tp.t || 0) > 60 * 60e3 || (LS.get('forcar', null) && LS.get('forcar', null) !== tp.alvo))) { LS.set('trocaPend', null); tp = null; } // v8.4 B3: o forcar agora fica até confirmar: a espera de ~3 min do MESMO personagem continua valendo
    if (tp) {
      if (Date.now() < (tp.ate || 0) || pertoDoBossTp()) { badge(`aguardando ~3 min para tentar ${tp.alvo} de novo (o jogo disse que a conta já tem um personagem no mundo; ${tp.n} tentativa(s))`); return; }
      alvo = chars.find(c => c.nome === tp.alvo); retry = true;
    }
    let deForcar = false; // v8.4 B3
    if (chars.length > 1 && !retry) {
      const ativo = LS.get('ativo', null), zerados = LS.get('zerados', {});
      /* v8.4 B3 (parte2 A3): 'forcar' (troca para o boss / volta pós-boss / __uoAuto.trocar) só é apagado depois que a entrada se confirma; vale por 20 min desde a 1ª tentativa
         (assim uma recusa 'already in the world' não perde o personagem do boss, e um pedido velho não fica valendo para sempre) */
      let forcar = LS.get('forcar', null);
      if (forcar) { const fd = LS.get('forcarDesde', null); if (!fd || fd.nome !== forcar) LS.set('forcarDesde', { nome: forcar, t: Date.now() }); else if (Date.now() - (+fd.t || 0) > 20 * 60e3) { log(`troca para ${forcar} pedida há mais de 20 min sem confirmar a entrada: desisto do pedido`); LS.set('forcar', null); LS.set('forcarDesde', null); forcar = null; } }
      if (forcar && chars.some(c => c.nome === forcar)) { alvo = chars.find(c => c.nome === forcar); deForcar = true; }
      else if (LS.get('escolher', false)) {
        // prefere quem não está zerado (ou o que zerou há mais tempo); empate -> maior nível
        const bloq = c => semEquipAtivo(c.nome) || LS.get('parado.' + c.nome, 0) > Date.now() - 3 * 36e5 || pesadoAtivo(c.nome); // v7.1: mochila pesada (30 min, depois testa de novo)
        /* v8.0: candidato com energia abaixo de cfg.energiaMinimaVoltar (zerado recente ou última leitura + recarga estimada) nunca é escolhido; o personagem sem energia não volta em ciclo */
        const semEn = c => !!(zerados[c.nome] > Date.now() - cfg.energiaMinimaVoltar * 60e3 * 3) || semEnergiaParaVoltar(c.nome);
        for (const c of chars) if (c.nome !== ativo && !foraRotacao(c) && !bloq(c) && semEn(c)) logSemEnergia(c.nome);
        const livres = chars.filter(c => c.nome !== ativo && !semEn(c) && !bloq(c) && !foraRotacao(c));
        const ativoC = chars.find(c => c.nome === ativo), atualC = ativoC && !bloq(ativoC) ? ativoC : null, travadosComEnergia = chars.filter(c => c.nome !== ativo && !foraRotacao(c) && !semEn(c) && !pesadoAtivo(c.nome) && !(LS.get('parado.' + c.nome, 0) > Date.now() - 3 * 36e5)); // só travado por equipamento (reconfere no login)
        if (!livres.length && atualC && (!semEn(atualC) || !travadosComEnergia.length)) alvo = atualC; // atual com energia, ou todos sem energia (descanso de sempre)
        else if (!livres.length && travadosComEnergia.length && ativoC && semEn(ativoC)) { // v8.0: o atual está sem energia e os outros com energia estão travados (equipamento/parado/mochila): entra com quem tem energia e reconfere lá
          const ts = c => Math.max(LS.get('semEquip.' + c.nome, 0), LS.get('parado.' + c.nome, 0), LS.get('pesado.' + c.nome, 0));
          alvo = travadosComEnergia.slice().sort((a, b) => ts(a) - ts(b))[0]; if (ativo) logSemEnergia(ativo);
          log(`troca: ${alvo.nome} tem energia (travado por equipamento: reconfiro no login); não volto para personagem sem energia`); }
        else if (!livres.length) { // todos travados: espera 5 min entre tentativas e testa quem foi travado há mais tempo
          if (Date.now() - LS.get('t.todosBloq', 0) < 300e3) { badge('todos os personagens sem equipamento, parados ou com a mochila pesada: aguardando 5 min'); return; }
          LS.set('t.todosBloq', Date.now()); const ts = c => Math.max(LS.get('semEquip.' + c.nome, 0), LS.get('parado.' + c.nome, 0), LS.get('pesado.' + c.nome, 0));
          alvo = chars.filter(c => !foraRotacao(c)).sort((a, b) => (semEn(a) - semEn(b)) || (ts(a) - ts(b)))[0] || chars.find(c => c.nome === ativo) || chars[0]; // v8.0: com energia primeiro // v6.5: o fallback 'todos travados' ignorava foraRotacao (o Hasheed entrou quando o MagoMerDin ficou sem arma e a Elentari estava sem energia)
        } else { /* v7.8: pula alvo com falta de equipamento conhecida (dados gravados, 6 h, leitura válida); o atual com energia fica; todos com falta = troca mesmo assim */
          const ordem = l => l.slice().sort((a, b) => cfg.rotacaoMenorNivel === false ? b.nivel - a.nivel : a.nivel - b.nivel); // // menor nível primeiro: sobe mais níveis por hora nos grupos fortes
          const bons = livres.filter(c => !faltaConhecida(c.nome));
          for (const c of livres) { const fc = faltaConhecida(c.nome); if (fc) log(`troca: pulei ${c.nome} (falta de equipamento conhecida: ${fc})`); }
          const atual = bons.length ? null : chars.find(c => c.nome === ativo && !bloq(c) && !foraRotacao(c) && !semEn(c) && !faltaConhecida(c.nome));
          if (bons.length) alvo = ordem(bons)[0];
          else if (atual) { alvo = atual; log(`troca: todos os candidatos com falta de equipamento conhecida; ${atual.nome} segue (tem energia)`); }
          else { alvo = ordem(livres)[0]; log(`trocando para ${alvo.nome} mesmo sem armadura (todos os candidatos com falta)`); }
        }
      } else alvo = chars.find(c => c.nome === ativo && !foraRotacao(c)) || chars.filter(c => !foraRotacao(c)).sort((a, b) => (b.nivel || 0) - (a.nivel || 0))[0] || chars[0]; // v6.2: foraRotacao vale também para o último personagem no mundo (ZEROUno recém-criado voltava sempre)
    }
    /* v5.8.2: o jogo recusa a entrada se OUTRO personagem da conta já está no mundo (ex.: recém-criado ou caça offline). Lembra quem já foi tentado nos últimos 2 min e passa para o próximo, em vez de clicar sempre no mesmo. */
    const zsE = LS.get('zerados', {}) || {}, comEnergia = c => !(zsE[c.nome] > Date.now() - cfg.energiaMinimaVoltar * 60e3 * 3) && !semEnergiaParaVoltar(c.nome); // v7.5: o desvio só vale para personagem com energia
    if (!retry) { const tm = LS.get('tentouMundo', { t: 0, lista: [] }); if (Date.now() - tm.t > 120e3) { tm.lista = []; LS.set('tentouMundo', tm); }
      if (tm.lista.includes(alvo.nome)) { const prox = chars.find(c => !tm.lista.includes(c.nome) && !foraRotacao(c) && comEnergia(c)); if (prox) alvo = prox; else { tm.lista = []; LS.set('tentouMundo', tm); } } }
    log(`entrando com ${alvo.nome || 'o personagem'}`); if (alvo.nome) { LS.set('t.equip.' + alvo.nome, 0); LS.set('t.equipProx.' + alvo.nome, 0); } // v7.4: confere no login
    alvo.b.click(); await sleep(1500);
    // se o jogo disser que outro personagem da conta está no mundo, entra nele
    if (/already in the world|já está no mundo/i.test(document.body.innerText)) { const tm = LS.get('tentouMundo', { t: 0, lista: [] }); tm.lista = [...new Set([...(tm.lista || []), alvo.nome])]; tm.t = Date.now(); LS.set('tentouMundo', tm);
      /* v7.5: guarda a troca pendente; registra o texto da tela uma vez; 3 falhas seguidas = ALERTA único */
      const mesmo = tp && tp.alvo === alvo.nome, n = (mesmo ? tp.n || 0 : 0) + 1, agora = Date.now();
      const novo = { alvo: alvo.nome, n, t: mesmo ? tp.t : agora, ate: agora + 3 * 60e3, alertou: mesmo ? !!tp.alertou : false };
      if (!mesmo) log(`${alvo.nome}: o jogo recusou a entrada (a conta já tem um personagem no mundo). Tela: "${(document.body.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 200)}"`);
      if (n >= 3 && !novo.alertou) { novo.alertou = true; log(`ALERTA: ${alvo.nome}: ${n} tentativas seguidas de entrar recusadas ('already in the world'); sigo tentando a cada ~3 min`); }
      const outro = chars.find(c => !tm.lista.includes(c.nome) && c.nome !== alvo.nome && !foraRotacao(c) && comEnergia(c) && !semEquipAtivo(c.nome) && !pesadoAtivo(c.nome) && !(LS.get('parado.' + c.nome, 0) > Date.now() - 3 * 36e5));
      if (outro) { log(`${alvo.nome}: a conta já tem outro personagem no mundo; tentando ${outro.nome} (tem energia)`); LS.set('trocaPend', null); outro.b.click(); }
      else { LS.set('trocaPend', novo); log(`${alvo.nome}: tento de novo em ~3 min (tentativa ${n}; não volto para personagem sem energia)`); }
    } else { if (tp) { log(`troca: entrou com ${alvo.nome} na ${tp.n + 1}ª tentativa`); LS.set('trocaPend', null); }
      if (deForcar || LS.get('forcar', null) === alvo.nome) { LS.set('forcar', null); LS.set('forcarDesde', null); } } // v8.4 B3: entrada confirmada (sem recusa): só agora apaga o pedido
    LS.set('escolher', false);
    await sleep(6000);
  };

  /* ===== MORTE E PROMPTS ===== */
  // =====================================================================
  // PROMPTS: vitória, baú, convites, pedidos, teleporte, atualização
  // =====================================================================
  // Morte: o jogo avisa a perda de XP de classe. Cada morte deixa o script mais conservador.
  /* v5.8.17: trava por repetição em vez de punir a primeira morte. Pausa curta (pausaMorteMin, 2 min) só para reativar Compassion/Spirituality e conferir equipamento; em grupo da guilda/amigo/meu, fica no grupo. 3 mortes no grupo do mesmo líder em 1 h: sai e ignora o líder por 6 h. 3 mortes em 30 min: pausa de 15 min. Família de monstro só é evitada depois de 3 mortes nela em 12 h. */
  const liderAtual = () => { { const l = cardsGrupo().find(x => x.classList.contains('is-lead') || /★/.test(x.querySelector('strong')?.textContent || '')); if (l) return nomeCard(l); } const c = qa('.party-slot-card strong.friends-nome').map(e => e.innerText.trim()).find(x => x.includes('★')); return c ? c.replace(/★/g, '').trim() : (LS.get('ultimoGrupo', {}).lider || null); };
  /* v5.9.3: grupo escolhido pelo usuário (ele estava no grupo quando retomou o script): sem pausa de morte, sem rendimento baixo; volta a ele depois do boss */
  const grupoDoUsuario = () => { const gu = LS.get('grupoUsuario', null); return !!gu && gu.nome === nomePersonagem() && emGrupo() && semTag(liderAtual()) === semTag(gu.lider) && Date.now() - gu.t < 12 * 36e5; }; // v8.4 G2 (parte3 A3): semTag dos dois lados ('[ATR] Rion' x 'Rion')
  const grupoConfiavel = () => { const l = liderAtual(); return !!l && (ehMeu(l) || ehAmigo(l) || ehGuilda(l)) && !(LS.get('liderRuim', {})[l] > Date.now() - 60 * 60e3); };
  const BOSSES_DOOM = /abyss?mal horror|shadow knight|impaler|fleshrenderer|darknight creeper|dark father/i;
  /* v6.7 (jogo 0.172, 10/12): a morte na caçada virou fantasma. Janela 'hunt-death-gump': 'You are a ghost. Back to town in 60s', depois 'Walking to the ankh by yourself in 30s' (botão 'Resurrect now'); a mochila e o equipamento ficam guardados e voltam sozinhos quando ressuscita (~96 s, sem clique).
     Medido no ZEROUno em 12/12. Antes, o script lia o boneco com o fantasma ('NADA vestido'), achava que faltava equipamento, trocava de personagem por 2 h e clicava em Teleport com o personagem morto. */
  const fantasma = () => qa('.hunt-death-gump').find(vis) || qa('.gump-frame').find(f => !/chat/.test(f.className) && vis(f) && /you are a ghost|você é um fantasma|voce e um fantasma/i.test(f.innerText || '')) || null;
  const tratarFantasma = () => {
    const nm = nomePersonagem(); if (!nm || noBoss) return false;
    const agora = Date.now(), f = fantasma();
    if (f) {
      if (agora - LS.get('t.fantasmaFim.' + nm, 0) > 30e3) { LS.set('t.fantasmaIni.' + nm, agora); LS.set('t.ultimaMorte.' + nm, agora); marcarPendentes(VIRT_MORTE, agora, 'fantasma', nm); log(`${nm} morreu (fantasma): espero ressuscitar sozinho, sem teleportar nem ler equipamento (${(f.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 90)})`); }
      LS.set('t.fantasmaFim.' + nm, agora); LS.set('t.morteJanela.' + nm, agora);
      if (agora - LS.get('t.fantasmaIni.' + nm, agora) > 6 * 60e3) { if (agora - LS.get('t.logFantasmaLongo', 0) > 10 * 60e3) { LS.set('t.logFantasmaLongo', agora); log(`ALERTA: ${nm} é fantasma há mais de 6 min: sigo o fluxo normal`); } return false; }
      badge('fantasma: aguardando ressuscitar (~90 s)'); return true;
    }
    if (agora - LS.get('t.fantasmaFim.' + nm, 0) < 15e3) { badge('ressuscitou: aguardando o equipamento voltar'); return true; }
    return false;
  };
  const processarMorte = (nome, monstro, xp, nvAntes, nvDepois, simulada, hm) => {
    if (BOSSES_DOOM.test(monstro || '') || noBoss) { log(`morte no Doom: ${nome} morreu para ${monstro || '?'} (sem perda de XP; a Spirituality acaba e é reativada antes de reentrar)`); return; } // v5.9.18/22 (no Doom não perde XP e a Compassion continua; a Spirituality acaba)
    try { LS.set('t.ultimaMorte.' + nome, Date.now()); } catch {} // v5.9.16
    const tarde = !!hm && (() => { const d = new Date(), [h, m] = hm.split(':').map(Number); return ((d.getHours() * 60 + d.getMinutes()) - (h * 60 + m) + 1440) % 1440 > 2; })(); // v5.9.3: morte vista mais de 2 min depois: só virtudes, sem pausa
    const agora = Date.now();
    const fam = familiaDoMonstro(monstro) || monstro || '?';
    const lider = liderAtual();
    const grupoUser0 = grupoDoUsuario() || cacaSoloDoUsuario(nome); // v7.7: caçada/grupo escolhido por você não conta para o disjuntor de solo
    const nGrupo = tamanhoGrupo(), solo = nGrupo <= 1 && !grupoUser0; // v7.7: tamanho do grupo na morte; ≤1 = caçada própria sozinho
    const hist = LS.get('mortes.hist.' + nome, []).filter(x => agora - x.t < 12 * 36e5); hist.push({ t: agora, fam, monstro, xp, lider, grupo: nGrupo, solo }); LS.set('mortes.hist.' + nome, hist);
    const disjSolo = solo ? checarDisjSolo(nome, hist, agora) : ''; // v7.7
    const a = LS.get('ajusteMorte', {}); const atual = ajusteChar(); a[nome] = { v: Math.min(30, atual + 5), t: agora }; LS.set('ajusteMorte', a);
    const nFam = hist.filter(x => x.fam === fam).length, limFam = Math.max(1, +cfg.mortesFamilia || 2); // v7.5: 2ª morte (era 3)
    const grupoUser = grupoDoUsuario() || (() => { const h = LS.get('herdarGrupo', null); return !!h && h.usuario && !!lider && semTag(h.lider) === semTag(lider) && agora - h.t < 12 * 36e5; })(); // v7.5: grupo seu (ou herdado dele) é absoluto; v8.4 G2: semTag
    const gUsuMorte = !!(grupoUser0 || grupoUser); // v8.4 G1 (parte2 C1): grupo/caçada sua: a morte nunca marca o líder como ruim, nem apaga grupoUsuario, nem tira do grupo
    const evitaFam = nFam >= limFam && fam !== '?' && !grupoUser;
    if (evitaFam) { const mm = LS.get('mortes', {}); mm[nome] = mm[nome] || {}; mm[nome][fam] = agora; LS.set('mortes', mm); }
    const nLider = lider ? hist.filter(x => x.lider === lider && agora - x.t < 36e5).length : 0;
    let travaLider = false;
    if (lider && !ehMeu(lider) && !gUsuMorte && nLider >= 3) { const lr = LS.get('liderRuim', {}); lr[lider] = agora + 5 * 36e5; LS.set('liderRuim', lr); travaLider = true; } // a checagem usa 'há menos de 1 h': agora + 5 h = 6 h
    /* v5.9.18: 2 mortes em 10 min no mesmo grupo = sai (mesmo do grupo escolhido pelo usuário: a Elentari morreu 3 vezes em 6 min no grupo da Sheeva, a última sem Compassion);
       guerreiro que morre em Minotaur num grupo escolhido pelo script também sai */
    const n10 = lider ? hist.filter(x => x.lider === lider && agora - x.t < 10 * 60e3).length : 0;
    const guerreiro = /warrior|guerreir/i.test(LS.get('chars', []).find(c => c.nome === nome)?.classe || '');
    if (lider && !ehMeu(lider) && !travaLider && !gUsuMorte && (n10 >= 2 || (guerreiro && /minotaur/i.test(monstro || '')))) { const lr = LS.get('liderRuim', {}); lr[lider] = Math.max(lr[lider] || 0, agora + 2 * 36e5); LS.set('liderRuim', lr); travaLider = true; /* v8.4 G1: não apaga mais grupoUsuario (só chega aqui fora do grupo escolhido por você) */ log(`${n10 >= 2 ? `2 mortes em 10 min no grupo de ${lider}` : `guerreiro morreu em Minotaur no grupo de ${lider}`}: saindo e ignorando ${lider} por 3 h`); }
    const semPropFam = !!lider && !ehMeu(lider) && n10 >= 2 && fam !== '?'; // v7.5: saiu por 2 mortes em 10 min: não abre grupo próprio nessa família por 60 min
    if (semPropFam) { const sp = LS.get('semProprioFam.' + nome, {}) || {}; sp[fam] = agora + 60 * 60e3; LS.set('semProprioFam.' + nome, sp); }
    { const rc = (BESTIARIO[fam]?.criaturas || []).find(c => semArtigo(c.nome) === semArtigo(monstro)); const nvP = nivelPersonagem(); if (rc && nvP && rc.rec > nvP) log(`atenção: ${monstro} pede nível ${rc.rec} e ${nome} está no ${nvP}: grupo/caçada acima da faixa`); } // v6.4
    const n30 = hist.filter(x => agora - x.t < 30 * 60e3).length;
    const pausaMin = n30 >= 3 ? 15 : tarde ? 0 : (cfg.pausaMorteMin ?? 2);
    marcarPendentes(VIRT_MORTE, agora, 'morte detectada');
    LS.set('mortes.recente', agora); LS.set('pausa.' + nome, agora + pausaMin * 60e3); LS.set('portao.' + nome, agora); LS.set('pausaSair.' + nome, travaLider || n30 >= 3);
    /* v8.4 G3 (parte3 A2): o grupo de que o script está saindo por morte fica registrado como 'pedido pelo script' (antes ultimoGrupo = {}): no ciclo seguinte
       detectarEscolhaUsuario o achava 'sem pedido' e o marcava 'escolhido por você' por 12 h */
    if (travaLider || n30 >= 3) { LS.set('ultimoGrupo', lider && !gUsuMorte ? { lider, nome, t: agora, sair: true } : {}); if (lider && !gUsuMorte) pedidos.set(lider, agora); }
    log(`${simulada ? '[SIMULADA] ' : ''}MORTE (log do jogo): ${nome} morreu para ${monstro || '?'}${xp ? `, -${xp} XP` : ''}${nvAntes ? `, nível ${nvAntes}→${nvDepois}` : ''}. ${lider ? `${nLider} morte(s) no grupo de ${lider} em 1 h` : 'sem grupo'}${travaLider ? ` → saindo e ignorando ${lider} por 6 h` : ''}; ${n30} em 30 min; ${nFam} em ${fam}/12 h${evitaFam ? ' → família evitada por 12 h' : nFam >= limFam && grupoUser ? ' (grupo escolhido por você: família não é evitada)' : ''}${semPropFam ? `; sem grupo próprio em ${fam} por 60 min` : ''}${disjSolo ? '; disjuntor de solo ligado' : ''}; ${solo ? 'sozinho' : `grupo de ${nGrupo}`}; pausa de ${pausaMin} min`);
    /* v8.1 R8/R3: registro estruturado (mortes.v2, máx. 200) e aprendizado por morte em caçada PRÓPRIA (solo ou grupo aberto pelo script; nunca grupo de terceiros nem seu) */
    try {
      const gUsu = !!(grupoUser0 || grupoUser), cds = LS.get('cacaDoScript', {}) || {}, ug = LS.get('ultimoGrupo', {}) || {};
      const lidero = !lider || semTag(lider) === nome || (cardsGrupo().length ? souLider() : false);
      const abertoPeloScript = lidero && cds.nome === nome && cds.proprio === true && (+LS.get('proprioAberto.' + nome, 0) || 0) > (ug.t || 0) && agora - (+LS.get('proprioAberto.' + nome, 0) || 0) < 12 * 36e5;
      const propria = !gUsu && (solo || abertoPeloScript);
      const euCard = document.querySelector('.party-slot-card.party-eu .party-onde'), area = (euCard ? euCard.textContent : '').trim() || (q('.hunt-trio-area')?.textContent || '').trim() || '';
      const xpN = +String(xp || '').replace(/[^\d]/g, '') || 0, famL = String(fam || '?').toLowerCase(); // família em minúsculas (agrupa 'Minotaur' e 'minotaur')
      const reg = { t: agora, nome, familia: famL, monstro: monstro || '', area, tamGrupo: nGrupo, propria, nivel: +nvAntes || nivelPersonagem() || null,
        difRec: propria && cds.nome === nome ? { dif: cds.dif || null, rec: cds.rec ?? null } : (ug.nome === nome ? { dif: null, rec: ug.rec ?? null } : null),
        virtudesAtivas: !semProtecao(nome), lider: lider || null, grupoUsuario: gUsu, xp: xpN, simulada: !!simulada };
      const v2 = LS.get('mortes.v2', []) || []; v2.push(reg); LS.set('mortes.v2', v2.slice(-200));
      if (nome && propria && famL !== '?' && cfg.vetoAprendeMorte !== false) {
        if (regrasAgem()) { const vf = LS.get('vetoFam.' + nome, {}) || {}; vf[famL] = agora + 12 * 36e5; LS.set('vetoFam.' + nome, vf); log(`veto aprendido: ${nome} morreu para ${famL}; sem caçada própria de ${famL} por 12 h`); }
        else logObs('obsAprende.' + nome + '.' + famL, `[obs] teria aprendido veto: ${nome} morreu para ${famL} em caçada própria; sem caçada própria de ${famL} por 12 h`);
      }
    } catch (e) { /* registro nunca derruba o tratamento da morte */ }
  };
  const lerMortesLog = async () => {
    const nome = nomePersonagem(); if (!nome) return;
    const ativo = qa('.chat-gump .chat-tab').find(b => b.classList.contains('chat-tab-active'));
    const tabLog = qa('.chat-gump .chat-tab').find(b => /^Log$/i.test(b.innerText.trim())); if (!tabLog) return;
    if (ativo !== tabLog) { tabLog.click(); await sleep(600); }
    const linhas = [...document.querySelectorAll('.chat-gump .chat-log .chat-line')].map(l => (l.innerText || l.textContent || '').replace(/\s+/g, ' ').trim()); // v5.9.3: lê mesmo com o chat recolhido
    if (ativo && ativo !== tabLog) { ativo.click(); await sleep(200); }
    const mortes = []; // pares: "You died (X)" + detalhe "morreu (X). N XP ... nível a→b"
    for (let i = 0; i < linhas.length; i++) {
      const m = linhas[i].match(/^(\d{1,2}:\d{2}).*You died \((.*?)\)/); if (!m) continue;
      const det = (linhas[i + 1] || '').match(/morreu \(.*?\)\.\s*([\d.]+)\s*XP(?:.*?(\d+)\s*[→>-]+\s*(\d+))?/i) || (linhas[i + 1] || '').match(/morreu \(.*?\)\.\s*([\d.]+)\s*XP/i);
      const acab = ((linhas[i + 1] || '').match(/acabaram:\s*([^.]+)/i) || [])[1];
      mortes.push({ hm: m[1], monstro: m[2], xp: det ? det[1] : '', a: det && det[2], d: det && det[3], acab: acab ? acab.split(/\s*,\s*/).map(s => s.trim()) : null });
    }
    /* v5.8.21: linha do jogo 'Virtues até a morte acabaram: X, Y' (últimas 24 h): X e Y ficam pendentes para o personagem que estava jogando naquela hora, se o script não as ativou depois. */
    for (const mm of mortes) { if (!mm.acab) continue; const tm = hmParaTs(mm.hm); if (Date.now() - tm > 24 * 36e5) continue;
      const dono = donoDaMorte(tm) || nome; const p = pendVirt(dono);
      const falt = mm.acab.filter(v => VIRT_MORTE.includes(v) && LS.get('virtMorte.' + v + '.' + dono, 0) < tm && !(p && p.lista.includes(v)));
      const outras = mm.acab.filter(v => !VIRT_MORTE.includes(v) && virtudesOrdenadas().some(x => x.toLowerCase() === String(v).toLowerCase())) .filter(() => LS.get('virtTodas.' + dono, 0) < tm && !(p && p.todas)); // v7.3: Honesty/Justice na linha do jogo
      if (falt.length || outras.length) marcarPendentes([...falt, ...outras], tm, `log do jogo: virtudes acabaram às ${mm.hm}`, dono); }
    const vistas = LS.get('mortes.sig.' + nome, null); const agora = Date.now(), cont = {};
    const kLido = 'mortes.lido.' + nome, ultLido = LS.get(kLido, 0); LS.set(kLido, agora); // v5.8.11: quando o script leu o log deste personagem pela última vez
    for (const mo of mortes) { cont[mo.hm + '|' + mo.monstro] = (cont[mo.hm + '|' + mo.monstro] || 0) + 1; mo.sig = mo.hm + '|' + mo.monstro + '|' + cont[mo.hm + '|' + mo.monstro]; }
    if (!vistas) { LS.set('mortes.sig.' + nome, mortes.map(m => ({ s: m.sig, t: agora }))); return; } // 1ª leitura (mesmo com log vazio): só marca o que já existia
    const conhecidas = new Set(vistas.map(v => v.s)); let novas = mortes.filter(m => !conhecidas.has(m.sig)); const todasNovas = novas;
    /* v5.8.18: o jogo devolve até 500 linhas de histórico ao recarregar a página. Só vale morte com horário (hh:mm escrito pelo próprio jogo) de no máximo 10 min atrás; o resto é marcado como visto e ignorado. */
    { const d = new Date(), agoraMin = d.getHours() * 60 + d.getMinutes(); const idade = hm => { const [h, m] = hm.split(':').map(Number); return (agoraMin - (h * 60 + m) + 1440) % 1440; };
      { const deOutro = novas.filter(m => { const d = donoDaMorte(hmParaTs(m.hm)); return d && d !== nome; }); if (deOutro.length) { log(`log do jogo: ${deOutro.length} morte(s) de outro personagem da conta (${[...new Set(deOutro.map(m => donoDaMorte(hmParaTs(m.hm))))].join(', ')}): não conto para ${nome}`); novas = novas.filter(m => !deOutro.includes(m)); } }
      const antigas = novas.filter(m => idade(m.hm) > 10); if (antigas.length) { log(`log do jogo: ${antigas.length} morte(s) antiga(s) no histórico (mais de 10 min): ignoradas`); novas = novas.filter(m => idade(m.hm) <= 10); } }
    LS.set('mortes.sig.' + nome, vistas.filter(v => agora - v.t < 24 * 36e5).concat(todasNovas.map(m => ({ s: m.sig, t: agora }))));
    /* v5.8.11: o log do jogo guarda mortes de horas atrás. Se o script ficou mais de 20 min sem ler este personagem (outro personagem ativo, offline), as mortes 'novas' são do passado: só marca, sem pausa nem bloqueio de família. */
    if (novas.length && agora - ultLido > 20 * 60e3) { log(`log do jogo: ${novas.length} morte(s) de antes desta sessão (o personagem ficou fora do script): ignoradas, sem pausa`); return; }
    if (novas.length > 3) { log(`log do jogo: ${novas.length} mortes de uma vez: trato só a mais recente`); novas = novas.slice(-1); }
    for (const mo of novas) processarMorte(nome, mo.monstro, mo.xp, mo.a, mo.d, false, mo.hm);
  };
  /* ===== EQUIPAMENTO (leitura do corpo) ===== */
  const CAMADAS = { 1: 'mão 1', 2: 'mão 2/escudo', 13: 'peito', 4: 'pernas', 6: 'cabeça', 7: 'luvas', 19: 'braços', 10: 'pescoço', 22: 'túnica', 5: 'camisa', 3: 'botas', 17: 'saia/avental', 20: 'capa' };
  const MATERIAIS = /(dull copper|shadow|copper|bronze|golden|agapite|verite|valorite|oak|ash|yew|heartwood|bloodwood|frostwood|spined|horned|barbed)/i;
  const abrirBoneco = async () => { if (vis(q('[data-paperdoll-janela]'))) return true; await menuItem('(Character|Personagem)', '(Avatar|Equipment|Equipamento|Paperdoll)'); await sleep(600); return vis(q('[data-paperdoll-janela]')); };
  /* v7.8: nome da peça lido do PRÓPRIO slot (aria-label/title/alt/data-* do item dentro dele); rótulo genérico de slot (layer, slot, vazio, nome da camada) não vale */
  const RE_ROTULO_SLOT = /^(?:\d+|slot\b.*|.*\bslot|layer\b.*|camada\b.*|empty|vazio|drop.*)$/i;
  /* v8.0: rótulo GENÉRICO do tipo de slot (o jogo escreve 'Gloves', 'Left hand', 'Helm'... no aria-label/title de qualquer slot, preenchido ou não). Só vale o texto INTEIRO
     (sem diferenciar maiúsculas): 'Leather gloves' ou 'Gnarled staff' são nomes reais. ESTRITO = nunca é nome de peça; AMBÍGUO = também pode ser nome real ('Ring', 'Robe', 'Boots'):
     no slot os dois são rejeitados (vale o tooltip); para julgar a leitura inteira só os estritos pesam. */
  const normRotulo = v => String(v || '').toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  const ROTULOS_ESTRITOS = new Set(['gloves', 'left hand', 'right hand', 'hand', 'hands', 'one hand', 'two hand', 'two hands', 'two handed', 'main hand', 'off hand', 'helm', 'head', 'chest', 'torso', 'pants', 'legs',
    'neck', 'arms', 'feet', 'waist', 'weapon', 'finger', 'wrist', 'ears', 'back', 'body', 'outer torso', 'inner torso', 'middle torso', 'outer legs', 'inner legs',
    'luvas', 'mão esquerda', 'mão direita', 'mão', 'mãos', 'mão 1', 'mão 2', 'duas mãos', 'cabeça', 'peito', 'peitoral', 'calças', 'calça', 'pernas', 'pescoço', 'braços', 'pés', 'cintura', 'arma', 'dedo', 'pulso', 'orelhas', 'costas', 'corpo']);
  const ROTULOS_AMBIGUOS = new Set(['ring', 'rings', 'helmet', 'tunic', 'necklace', 'sleeves', 'bracelet', 'boots', 'shoes', 'cloak', 'cape', 'shirt', 'apron', 'skirt', 'robe', 'shield', 'earrings', 'belt', 'talisman', 'gorget', 'sash', 'kilt',
    'anel', 'anéis', 'elmo', 'capacete', 'túnica', 'colar', 'mangas', 'pulseira', 'botas', 'sapatos', 'capa', 'manto', 'camisa', 'avental', 'saia', 'escudo', 'brincos', 'cinto', 'talismã']);
  const rotuloGenerico = v => { const k = normRotulo(v); return !k ? '' : ROTULOS_ESTRITOS.has(k) ? 'estrito' : ROTULOS_AMBIGUOS.has(k) ? 'ambiguo' : ''; };
  const nomeDoSlot = (el, alvo) => {
    const cands = [alvo, el.querySelector('[aria-label]'), el.querySelector('[title]'), el.querySelector('[data-item-nome], [data-nome]'), ...[...el.children], /filled/.test(String(el.className || '')) ? el : null];
    for (const c of cands) { if (!c || !c.getAttribute || c.closest('.item-tooltip')) continue;
      for (const a of ['aria-label', 'title', 'alt', 'data-item-nome', 'data-nome']) { const v = String(c.getAttribute(a) || '').split('\n')[0].trim();
        if (v && !RE_ROTULO_SLOT.test(v) && !rotuloGenerico(v) && !Object.values(CAMADAS).some(x => x.toLowerCase() === v.toLowerCase())) return v; } } // v8.0: rótulo genérico do slot = cai no tooltip
    return '';
  };
  /* v7.8: tooltip DESTE slot: o que está dentro dele, o apontado por aria-describedby, ou um tooltip global que apareceu/mudou depois do hover deste slot (nunca um velho) */
  const tooltipDoSlot = (el, alvo, antes) => {
    const dentro = el.querySelector('.item-tooltip'); if (dentro && vis(dentro)) return dentro.innerText || '';
    for (const x of [alvo, el]) { const id = x && x.getAttribute && x.getAttribute('aria-describedby'); const t = id && document.getElementById(id); if (t && vis(t) && (t.innerText || '').trim()) return t.innerText; }
    const novos = qa('.item-tooltip').filter(t => !antes.has(t) || antes.get(t) !== (t.innerText || ''));
    return novos.length ? novos[novos.length - 1].innerText || '' : '';
  };
  /* v7.8: leitura plausível do corpo: 3+ slots com o mesmo nome, ou todos os nomes iguais (2+ peças), = tooltip velho lido em todos os slots */
  const motivoLeituraInvalida = nomes => {
    const l = (nomes || []).map(n => String(n || '').trim()).filter(n => n && n !== '?'); if (l.length < 2) return '';
    const c = {}; l.forEach(n => { const k = n.toLowerCase(); c[k] = (c[k] || 0) + 1; });
    const [top, n] = Object.entries(c).sort((a, b) => b[1] - a[1])[0];
    if (n >= 3) return `${n} slots com o mesmo nome '${l.find(x => x.toLowerCase() === top)}'`;
    if (n === l.length) return `todos os nomes iguais ('${l[0]}')`;
    /* v8.0: mais da metade dos nomes são rótulos genéricos do tipo de slot ('Gloves', 'Left hand', 'Helm'...), com 2+ estritos = o jogo deu o rótulo do slot, não o nome da peça */
    const gen = l.filter(x => rotuloGenerico(x)), estr = gen.filter(x => rotuloGenerico(x) === 'estrito');
    if (gen.length * 2 > l.length && estr.length >= 2) return `${gen.length} de ${l.length} nomes são rótulos genéricos de slot (${gen.slice(0, 6).join(', ')}${gen.length > 6 ? '…' : ''})`;
    return '';
  };
  let cicloN = 0, cicloLogInvalida = -1;
  const registrarLeituraInvalida = (nome, out, motivo) => {
    if (!nome) return;
    const inv = { t: Date.now(), quando: new Date().toLocaleString('pt-BR'), motivo, corpo: out.filter(i => i.nome).map(i => `${CAMADAS[i.camada] || i.camada}: ${i.nome}`), vazios: out.filter(i => !i.nome).map(i => CAMADAS[i.camada] || i.camada) };
    const sn = LS.get('snapEquip.' + nome, null);
    if (sn && typeof sn === 'object') { sn.ultimaLeituraInvalida = inv; LS.set('snapEquip.' + nome, sn); }
    else LS.set('snapEquip.' + nome, { t: inv.t, quando: inv.quando, versao: VERSAO, nome, faltando: [], corpo: inv.corpo, vazios: inv.vazios, leituraInvalida: true, motivoInvalida: motivo, ultimaLeituraInvalida: inv });
  };
  const lerEquipamento = async () => {
    if (fantasma()) return null; // v6.7: com o fantasma o boneco está vazio (peças guardadas)
    if (!(await abrirBoneco())) return null;
    await fecharTooltips(); // v7.8: tooltip velho (do cliqueReal na mochila) era lido em todos os slots
    const out = [];
    for (const el of qa('[data-paperdoll-janela] [data-drop-layer]')) {
      const camada = el.getAttribute('data-drop-layer'), alvo = el.querySelector('img,canvas,[class*=art]');
      if (!alvo) { out.push({ camada, nome: null }); continue; }
      const nomeSlot = nomeDoSlot(el, alvo); // v7.8
      const rc = alvo.getBoundingClientRect(), o = { bubbles: true, clientX: rc.x + rc.width / 2, clientY: rc.y + rc.height / 2 };
      /* v5.8.5: tooltip que não abre NÃO significa slot vazio. Tenta até 3 vezes (espera maior); se continuar sem tooltip, marca a peça como ilegível ('?') e ela conta como PRESENTE. Só slot sem arte é vazio de verdade. */
      let txt = '';
      for (let tent = 0; tent < (nomeSlot ? 2 : 3) && !txt; tent++) {
        const antes = new Map(qa('.item-tooltip').map(t => [t, t.innerText || ''])); // v7.8: tooltips já abertos antes do hover deste slot não valem
        for (const ev of ['pointerover', 'pointerenter', 'mouseover', 'mouseenter', 'mousemove']) alvo.dispatchEvent(new (ev.startsWith('pointer') ? (window.PointerEvent || MouseEvent) : MouseEvent)(ev, o));
        await sleep(350 + tent * 400);
        txt = tooltipDoSlot(el, alvo, antes);
        for (const ev of ['pointerout', 'pointerleave', 'mouseout', 'mouseleave']) alvo.dispatchEvent(new (ev.startsWith('pointer') ? (window.PointerEvent || MouseEvent) : MouseEvent)(ev, o));
        if (txt && nomeSlot) { const l1 = (txt.split('\n')[0] || '').trim(); if (!mesmaPeca(l1, nomeSlot) && !normPeca(l1).includes(normPeca(nomeSlot)) && !normPeca(nomeSlot).includes(normPeca(l1))) txt = ''; } // v7.8: tooltip de outra peça
        if (!txt) await sleep(150);
      }
      if (!txt && !nomeSlot) { out.push({ camada, nome: '?', ilegivel: true }); continue; }
      const d = txt.match(/durabilit\w*\s*:?\s*(\d+)\s*\/\s*(\d+)/i), ar = txt.match(/artifact rarity\s*:?\s*(\d+)/i), nome = nomeSlot || (txt.split('\n')[0] || '').trim();
      out.push({ camada, nome, dur: d ? +d[1] : null, durMax: d ? +d[2] : null, raridade: ar ? +ar[1] : 0, material: (nome.match(MATERIAIS) || [])[1] || '', magico: /hit chance|damage increase|defense chance|lower mana|faster cast|spell damage|swing speed|regeneration|hit (fire|cold|lightning|life|mana)/i.test(txt) });
      await sleep(120);
    }
    await fecharTooltips();
    q('[data-equipamento-fechar]')?.click();
    /* v7.8: leitura implausível: descartada (não grava equip/arma, não vira falta nem ALERTA); 1 log por ciclo; quem chamou relê após 20 s */
    const motivo = motivoLeituraInvalida(out.map(i => i.nome));
    if (motivo) { out.leituraInvalida = true; out.motivoInvalida = motivo; const nm = nomePersonagem();
      if (cicloLogInvalida !== cicloN) { cicloLogInvalida = cicloN; log(`equipamento: leitura inválida do corpo de ${nm || '?'} (${motivo}): descartada (não vale como falta nem gera alerta); releio em 20 s`); }
      try { registrarLeituraInvalida(nm, out, motivo); } catch {}
      return out; }
    LS.set('equip.' + nomePersonagem(), { t: Date.now(), itens: out });
    { const arma = out.filter(i => ['1', '2'].includes(i.camada) && i.nome && i.nome !== '?').map(i => i.nome).join(' / '); if (arma) LS.set('arma.' + nomePersonagem(), arma); } // v5.9.3: munição pela arma
    return out;
  };
  const resumoEquip = () => { const e = LS.get('equip.' + nomePersonagem(), null); if (!e) return 'ainda não lido'; const l = e.itens.filter(i => i.nome).map(i => ({ espaco: CAMADAS[i.camada] || i.camada, item: i.nome, durabilidade: i.dur != null ? `${i.dur}/${i.durMax}` : '-', raridade: i.raridade || '', material: i.material, magico: i.magico ? 'sim' : '' })); console.table(l); console.log('Vazios:', e.itens.filter(i => !i.nome).map(i => CAMADAS[i.camada] || i.camada).join(', ')); return l; };
  // Compra reposição no Ferreiro (aba Buy): procura o item pelo nome no detalhe da loja e compra 1
  /* ===== VIRTUDES ===== */
  /* v5.8.20: virtudes. Compassion e Spirituality acabam na morte (as outras contam 24 h e sobrevivem). Depois de uma morte elas ficam PENDENTES (virtPend.<nome>) e o script tenta em +1, +2, +3 e +8 min e depois a cada 10 min, relendo o painel para confirmar. Prioridade: Compassion. Sem ouro: tenta de novo assim que o ouro chegar ao custo. Enquanto houver pendência, a caça fica conservadora (semProtecao). */
  const VIRT_MORTE = ['Compassion', 'Spirituality'];
  const ESPERAS_VIRT = [1, 2, 3, 8]; // minutos depois da morte; depois disso, a cada 10
  const pendVirt = (nome = nomePersonagem()) => LS.get('virtPend.' + nome, null);
  const semProtecao = (nome = nomePersonagem()) => { const p = pendVirt(nome); return !!(p && p.lista && p.lista.length); }; // v7.3: só Compassion/Spirituality seguram a caçada (Honesty/Justice pendentes não)
  /* v7.3: ordem de prioridade das virtudes (Compassion, Spirituality, Honesty, Justice, Valor; outras de cfg.virtudesNomes depois, na ordem da config) */
  const ORDEM_VIRT = ['Compassion', 'Spirituality', 'Honesty', 'Justice', 'Valor'];
  /* v8.7 R-v87-1 VALOR: +10% de dano só contra o boss do Doom, 24 h, sobrevive à morte. Só em quem pode ir ao boss (cfg.boss, nível mínimo, na rotação); para os outros a virtude é
     ignorada (sem compra e sem falha no log). Segue reservaOuro/virtudesOuroMax e nunca segura a caçada (semProtecao só olha Compassion/Spirituality). */
  const ehValor = v => String(v).toLowerCase() === 'valor';
  const podeValor = nome => { if (!cfg.boss || !nome || foraRotacao(nome)) return false;
    const nv = (nome === nomePersonagem() ? nivelPersonagem() : null) ?? (LS.get('chars', []) || []).find(c => c && c.nome === nome)?.nivel; return (+nv || 0) >= (cfg.nivelMinBoss ?? 25); };
  const virtudesOrdenadas = () => { const l = [...new Set((Array.isArray(cfg.virtudesNomes) && cfg.virtudesNomes.length ? cfg.virtudesNomes : ORDEM_VIRT).map(String))];
    const r = v => { const i = ORDEM_VIRT.findIndex(x => x.toLowerCase() === v.toLowerCase()); return i < 0 ? 99 : i; }; return l.map((v, i) => [v, i]).sort((a, b) => r(a[0]) - r(b[0]) || a[1] - b[1]).map(x => x[0]); };
  /* v5.8.21: o log do jogo é da CONTA, não do personagem. Guardo quando cada personagem entrou para saber de quem é cada morte (antes a morte da Elentari às 19:41 foi lida pelo Hasheed às 19:42 e atribuída a ele). */
  const registrarSessao = nome => { if (!nome) return; const ss = LS.get('sessoes', []); if (ss.length && ss[ss.length - 1].n === nome) return; ss.push({ n: nome, t: Date.now() }); LS.set('sessoes', ss.filter(x => Date.now() - x.t < 48 * 36e5).slice(-40)); };
  const donoDaMorte = tm => { const ss = LS.get('sessoes', []); let dono = null; for (const x of ss) if (x.t <= tm + 30e3) dono = x.n; return dono; };
  const hmParaTs = hm => { const [h, mi] = hm.split(':').map(Number); const d = new Date(); d.setHours(h, mi, 0, 0); if (d.getTime() > Date.now() + 20e3) d.setDate(d.getDate() - 1); return d.getTime(); }; // v5.9.21: 60 s → 20 s (linha de ontem '09:33' lida às 09:32 virava 'agora')
  const marcarPendentes = (lista, tMorte, origem, nome = nomePersonagem()) => {
    if (!nome) return;
    const p = pendVirt(nome) || { lista: [], desde: tMorte, tent: 0 };
    for (const v of lista) if (VIRT_MORTE.includes(v) && !p.lista.includes(v)) p.lista.push(v);
    if (lista.length) p.todas = true; // v7.3: a próxima tentativa confere TODAS as virtudes da config (Honesty/Justice só eram vistas na checagem periódica)
    p.lista.sort((a, b) => VIRT_MORTE.indexOf(a) - VIRT_MORTE.indexOf(b)); // Compassion primeiro
    if (tMorte > (p.desde || 0) + 60e3 || !p.tent) { p.desde = Math.max(tMorte, p.desde || 0); p.tent = 0; }
    p.prox = p.desde + ESPERAS_VIRT[0] * 60e3; LS.set('virtPend.' + nome, p);
    log(`virtudes pendentes de ${nome} (${origem}): ${p.lista.join(', ') || 'conferir todas'}; 1ª tentativa em 1 min${p.lista.length ? '; caça conservadora até confirmar' : ''}`);
  };
  /* v7.3: modo = false (checagem completa), true (só as pendentes de morte), 'pos-morte' ou 'periodica' (todas, na ordem; compra só as desligadas) */
  const manterVirtudes = async (soPendentes = false) => {
    const res = { ok: [], falha: {}, semOuro: 0, desligadas: [], lidas: false };
    try {
      const pn = nomePersonagem(), pend = pendVirt(pn)?.lista || [];
      const motivo = soPendentes === 'pos-morte' ? 'pós-morte' : soPendentes === 'periodica' ? 'periódica' : null, soInativas = !!motivo;
      const alvo = soPendentes === true ? pend.slice() : virtudesOrdenadas().filter(v => !ehValor(v) || podeValor(pn)) /* v8.7 R-v87-1 */, tetoOuro = cfg.virtudesOuroMax || 60000;
      if (!alvo.length) return res;
      /* v8.4 B8 (parte2 A5/A6): o painel é o gump que tem [data-virtude] (ou, sem ele ainda, um gump que não é o chat com VIRTUES/VIRTUDES no título/cabeçalho);
         antes uma regex no texto inteiro podia achar o CHAT ('Virtues até a morte acabaram'). Espera até 4 s pelo painel; 'Personagem' também abre o menu. */
      if (!q('[data-virtude]')) { qa('button.chrome-familia').find(b => /^(Character|Personagem)/i.test(b.innerText.trim()))?.click(); await sleep(500); qa('button.chrome-icon').find(b => /Virtues|Virtudes/i.test(b.innerText))?.click(); await sleep(1000); }
      const acharPainelVirt = () => qa('.gump-frame').find(f => !/chat/i.test(f.className) && f.querySelector('[data-virtude]'))
        || qa('.gump-frame').find(f => !/chat/i.test(f.className) && !f.querySelector('.chat-log,.chat-line,.chat-tab') && /VIRTUES|VIRTUDES/i.test((f.querySelector('.gump-frame-title, .gump-frame-header')?.textContent || (f.innerText || '').slice(0, 40))));
      let w = acharPainelVirt(); for (let i = 0; i < 8 && !w; i++) { await sleep(500); w = acharPainelVirt(); }
      if (!w) { alvo.forEach(a => { res.falha[a] = 'painel não abriu'; }); return res; }
      const lerSlot = async slot => { slot.click(); await sleep(350); const txt = w.querySelector('.virtude-painel')?.innerText.replace(/\s+/g, ' ') || ''; return { txt, nome: (txt.match(/^\s*([A-Za-zÀ-ú]+)/) || [])[1] || slot.getAttribute('data-virtude'), ativa: slot.dataset.ativa === '1' || /(?:Active|Ativ[oa])\s*[—–-]\s*\d/i.test(txt) }; };
      for (let i = 0; i < 8 && !w.querySelector('[data-virtude]'); i++) await sleep(500); // v5.9.18: o painel às vezes monta depois de 1 s ('não achei no painel' na 2ª morte da Elentari)
      const slots = {}; const lidos = [];
      for (const slot of w.querySelectorAll('[data-virtude]')) { const r = await lerSlot(slot); slots[String(r.nome).toLowerCase()] = slot; const dv = slot.getAttribute('data-virtude'); if (dv) slots[dv.toLowerCase()] ??= slot; lidos.push(r.nome); }
      res.lidas = lidos.length > 0;
      for (const nomeAlvo of alvo) { // na ordem de prioridade (Compassion primeiro)
        const slot = slots[nomeAlvo.toLowerCase()];
        if (!slot && ehValor(nomeAlvo)) { if (lidos.length && !LS.get('valorSemPainel', false)) { LS.set('valorSemPainel', true); log(`virtude Valor não encontrada no painel (lidas: ${lidos.join(', ')})`); } continue; } // v8.7 R-v87-1: 1x
        if (!slot) { res.falha[nomeAlvo] = 'não achei no painel'; continue; }
        const { txt, ativa } = await lerSlot(slot);
        const mt = txt.match(/(?:Active|Ativ[oa])\s*[—–:\-]?\s*((?:\d+\s*(?:d|h|min|m)\s*)+)/i); let restMin = 0;
        if (ativa && mt) { const g = u => +((mt[1].match(new RegExp('(\\d+)\\s*' + u + '(?![a-z])', 'i')) || [])[1] || 0); restMin = g('d') * 1440 + g('h') * 60 + g('min') + g('m'); }
        else if (ativa) restMin = 9999; // ativa sem contagem ("até morrer")
        const deMorte = VIRT_MORTE.includes(nomeAlvo);
        if (!ativa) res.desligadas.push(nomeAlvo);
        if (ativa && (restMin > 35 || deMorte || soInativas)) { if (pend.includes(nomeAlvo)) { res.ok.push(nomeAlvo); log(`virtude ${nomeAlvo}: já está ativa`); } if (deMorte && pend.includes(nomeAlvo)) LS.set('virtMorte.' + nomeAlvo + '.' + pn, Date.now()); continue; } // v5.8.22: grava a hora também quando já estava ativa (sem isso a linha antiga do log a marcava pendente de novo a cada minuto) // a tentativa é 1 min+ depois da morte: o painel já atualizou
        const custo = parseInt(((txt.match(/([\d.,]+)\s*gold/i) || [])[1] || '0').replace(/[.,]/g, ''), 10);
        if (adiarVirtude(nomeAlvo, pn)) { res.falha[nomeAlvo] = `adiada (2 mortes em 30 min e sem grupo: compro ao entrar num grupo${custo ? `; ${custo} gp` : ''})`; res.adiada = true; continue; } // v7.7
        const og = ouroAtual(), reserva = deMorte ? (cfg.ouroMinimo ?? 5000) : (cfg.reservaOuro ?? 30000);
        if (og != null && og - custo < reserva) { res.falha[nomeAlvo] = `sem ouro (${og} de ${custo + reserva})`; if (deMorte) res.semOuro = res.semOuro || custo + reserva; continue; }
        if (custo > tetoOuro) { res.falha[nomeAlvo] = `custo ${custo} acima do teto`; continue; }
        const b = [...w.querySelectorAll('.virtude-painel button')].find(x => /^(Activate|Renew|Ativar|Renovar)/i.test(x.innerText.trim()));
        if (!b || b.disabled) { res.falha[nomeAlvo] = 'botão indisponível'; continue; }
        b.click(); await sleep(1200);
        const conf = await lerSlot(slot); // confirma relendo o painel
        if (conf.ativa) { res.ok.push(nomeAlvo); log(`virtude ${nomeAlvo} ${ativa ? 'renovada' : 'ativada'} (${custo} gp)`); if (deMorte) LS.set('virtMorte.' + nomeAlvo + '.' + pn, Date.now()); diaContar(pn, 'virtudes'); }
        else res.falha[nomeAlvo] = 'cliquei mas o painel não confirmou';
      }
      if (soPendentes !== true && !alvo.every(a => ehValor(a) || lidos.some(l => String(l).toLowerCase() === a.toLowerCase())) && Date.now() - LS.get('t.virtLidas', 0) > 6 * 36e5) { LS.set('t.virtLidas', Date.now()); log(`virtudes no painel: ${lidos.join(', ')}`); }
      if (motivo && res.desligadas.length) log(`virtudes: ${res.desligadas.join(', ')} ${res.desligadas.length > 1 ? 'estavam desligadas' : 'estava desligada'} (motivo: ${motivo})`); // v7.3
      if (motivo === 'periódica') { const fl = Object.entries(res.falha); if (fl.length && Date.now() - LS.get('t.logVirtFalha.' + pn, 0) > 60 * 60e3) { LS.set('t.logVirtFalha.' + pn, Date.now()); log(`virtudes (periódica): ${fl.map(([k, v]) => `${k} falhou (${v})`).join(', ')}`); } } // v7.3: antes a falha da checagem periódica (ex.: sem ouro acima da reserva) não aparecia no log
      w.querySelector('.gump-frame-close')?.click();
    } catch (e) { if (e && e.message === 'pausado') throw e; log('virtudes falhou: ' + e.message); }
    return res;
  };
  // rodada de pendências: chamada pelo tick
  const cuidarVirtPendentes = async () => {
    const nome = nomePersonagem(), p = pendVirt(nome); if (!p || !(p.lista?.length || p.todas)) return false;
    p.lista ??= [];
    const agora = Date.now(), ouroOk = p.semOuro && (ouroAtual() ?? 0) >= p.semOuro;
    if (agora < (p.prox || 0) && !ouroOk) return false;
    /* v7.7: só falta a virtude cara (Spirituality) e ela está adiada (2 mortes em 30 min, sem grupo): nem abre o painel; compra quando entrar num grupo */
    if (!p.todas && p.lista.length && p.lista.every(v => adiarVirtude(v, nome))) {
      if (agora - LS.get('t.logVirtAdiada.' + nome, 0) > 10 * 60e3) { LS.set('t.logVirtAdiada.' + nome, agora); log(`virtudes: ${p.lista.join(', ')} de ${nome} adiada(s): ${mortes30(nome)} mortes em 30 min e sem grupo; compro ao entrar num grupo (caça conservadora até lá)`); }
      return false; }
    p.tent = (p.tent || 0) + 1;
    const r = await manterVirtudes(p.todas ? 'pos-morte' : true); // v7.3: depois da morte confere todas (Compassion, Spirituality, Honesty, Justice), comprando só as desligadas
    if (p.todas && r.lidas) { p.todas = false; LS.set('t.virtudes.' + nome, Date.now()); LS.set('virtTodas.' + nome, Date.now()); } // painel lido: as outras ficam com a checagem periódica
    const tinhaPend = p.lista.length > 0; // v8.2 R11
    p.lista = p.lista.filter(v => !r.ok.includes(v));
    p.semOuro = r.semOuro || 0;
    const espera = p.tent < ESPERAS_VIRT.length ? (p.desde + ESPERAS_VIRT[p.tent] * 60e3) : agora + 10 * 60e3;
    p.prox = r.adiada && p.lista.length && p.lista.every(v => adiarVirtude(v, nome)) ? agora + 30e3 : Math.max(espera, agora + 30e3); // v7.7: adiada: reconfere logo que entrar num grupo
    LS.set('virtPend.' + nome, p);
    const falhas = Object.entries(r.falha).map(([k, v]) => `${k} falhou (${v})`);
    log(`virtudes pós-morte (tentativa ${p.tent}): ${[...r.ok.map(v => v + ' ok'), ...falhas].join(', ') || 'nada a fazer'}${p.lista.length || p.todas ? `; próxima em ${Math.round((p.prox - agora) / 60e3)} min${p.semOuro ? ` ou quando o ouro chegar a ${p.semOuro}` : ''}` : '; protegido de novo'}`);
    if (p.lista.length && p.tent === 3) log(`ALERTA: ${nome} sem ${p.lista.join(' e ')} depois de 3 tentativas: caçando em modo conservador`);
    if (tinhaPend && !p.lista.length) protegidoDeNovo(nome); // v8.2 R11: pendência zerada depois de 'sem grupo' por falta de proteção: reavalia já
    return true;
  };
  const cuidarVirtudes = async nome => {
    if (await cuidarVirtPendentes()) return 'pendentes';
    if (Date.now() - LS.get('t.virtudes.' + nome, 0) <= (cfg.virtudesPeriodoMin ?? 30) * 60e3) return null;
    LS.set('t.virtudes.' + nome, Date.now());
    const r = await manterVirtudes('periodica'); if (r.lidas) LS.set('virtTodas.' + nome, Date.now());
    return 'periodica';
  };
  /* ===== EQUIPAMENTO (vestir, conserto, verificação) ===== */
  /* v6.9: peça fora do corpo e dentro da mochila (Elentari e MagoMerDin ficaram ~2 h parados em 12/12 com tudo na mochila). Ao confirmar a falta, o script vê quais peças da última lista boa estão na mochila e usa o menu da peça (botão 'Equip'). Desliga com cfg.vestirDaMochila=false. */
  const normNome = x => String(x || '').toLowerCase().replace(/\s+/g, ' ').trim();
  /* v7.5: o menu da mochila pode trazer prefixo de qualidade ('exceptional spined studded leggings') e a lista boa guarda o nome sem ele: casa ignorando prefixos, artigo, quantidade e caixa */
  const PREFIXO_QUAL = /^(?:\d+\s+|an?\s+|the\s+|exceptional\s+|excepcional\s+|superior\s+|masterwork\s+|fine\s+|regular\s+|low quality\s+|poor\s+|crude\s+|durable\s+|substantial\s+|massive\s+|fortified\s+|indestructible\s+|magic\s+|mágic[oa]\s+|blessed\s+|cursed\s+|damaged\s+|broken\s+)+/i;
  const normPeca = x => normNome(x).replace(/\s*\(.*?\)\s*$/, '').replace(PREFIXO_QUAL, '').trim();
  const mesmaPeca = (a, b) => { const x = normPeca(a), y = normPeca(b); return !!x && x === y; };
  const RE_ESCUDO = /\b(shield|buckler|escudo)\b/i;
  const RE_ARMA = /(staff|sword|blade|axe|mace|club|hammer|wand|scepter|bow|dagger|kryss|spear|halberd|katana|cleaver|scimitar|cutlass|bardiche|pike|pitchfork|scythe|maul|cajado|espada|arco)\b/i;
  const RE_DUAS_MAOS = /(staff|bow|halberd|bardiche|spear|pike|pitchfork|scythe|maul|war ?fork|two.?hand|great ?axe|double ?axe|battle ?axe|cajado|arco)\b/i;
  const tipoPeca = n => RE_ESCUDO.test(n) ? 'escudo' : RE_ARMA.test(n) ? 'arma' : 'armadura';
  const nomesBons = nome => {
    const b = LS.get('equipBom.' + nome, null); if (Array.isArray(b) && b.length) return b;
    const pre = `equip ${nome}: `, ls = LS.get('log', []); // sem lista salva: usa a última leitura completa (6+ peças) do log
    for (let i = ls.length - 1; i >= 0; i--) { const k = ls[i].indexOf(pre); if (k < 0) continue; const t = ls[i].slice(k + pre.length); if (/NADA vestido/.test(t)) continue;
      const nomes = t.split(', ').map(x => x.replace(/\s+\S+\/\S+$/, '').trim()).filter(Boolean); if (nomes.length >= 6) return nomes; }
    return [];
  };
  const gumpDe = el => (el && (el.closest('.gump-frame') || el)) || null;
  const abrirMochila = async () => {
    { const ja = q('.inventory-gump'); if (vis(ja)) { const g = gumpDe(ja); if (!janelasAbertasPeloScript.has(g)) janelasDoUsuario.add(g); return true; } } // v7.6: aberta sem o script = do usuário (não fecha)
    const marcar = () => { const g = gumpDe(q('.inventory-gump')); if (g) janelasAbertasPeloScript.add(g); return !!g; };
    await menuItem('(Character|Personagem)', '(Inventory|Backpack|Mochila|Invent[áa]rio|Bag|Bolsa)'); await sleep(600);
    if (vis(q('.inventory-gump'))) return marcar();
    if (await abrirBoneco()) { const bag = q('[data-paperdoll-janela] [data-drop-layer="21"]'); if (bag) { cliqueReal(bag); await sleep(700); soltarHover(bag); } q('[data-equipamento-fechar]')?.click(); } // v7.6: slot do boneco com clique completo
    return vis(q('.inventory-gump')) ? marcar() : false;
  };
  /* v7.6: menu do item (.item-bag-menu) é flutuante: vale existir e não estar escondido (não usa offsetParent) */
  const menuDoItem = () => [...document.querySelectorAll('.item-bag-menu')].reverse().find(m => { if (!m.isConnected) return false; if (vis(m)) return true; try { const cs = getComputedStyle(m); return cs.display !== 'none' && cs.visibility !== 'hidden'; } catch { return true; } }) || null;
  const esperarMenu = async (ms = 1500) => { for (let t = 0; ; t += 150) { const m = menuDoItem(); if (m || t >= ms) return m; await sleep(150); } };
  const escMenu = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  const vestirDaMochila = async (nome, itens, opts = {}) => {
    if (cfg.vestirDaMochila === false || fantasma()) { vestirDaMochila.ult = null; return 0; }
    if (!opts.forcar) { if (Date.now() - LS.get('t.vestir.' + nome, 0) < Math.max(5, (+cfg.equipRecheckMin || 10) - 1) * 60e3) return 0; } LS.set('t.vestir.' + nome, Date.now()); vestirDaMochila.ult = null; // v7.6: tentativa pulada pelo intervalo mantém o resultado anterior // v7.4: acompanha a reconferência (10 min), com folga de 1 min; v7.5: o conserto força
    const quero0 = nomesBons(nome); if (!quero0.length) { log(`vestir ${nome}: sem lista de peças conhecidas`); return 0; }
    /* v7.5: ordem armadura → arma → escudo; escudo só se a arma (no corpo ou a vestir) não for de duas mãos */
    const corpo = (itens || []).filter(i => i.nome && i.nome !== '?');
    const armas = corpo.filter(i => ['1', '2'].includes(String(i.camada)) && !RE_ESCUDO.test(i.nome)).map(i => i.nome).concat(quero0.filter(n => tipoPeca(n) === 'arma'));
    const duasMaos = armas.some(n => RE_DUAS_MAOS.test(n));
    const ordem = { armadura: 0, arma: 1, escudo: 2 }, quero = quero0.map((n, i) => ({ n, i })).sort((a, b) => ordem[tipoPeca(a.n)] - ordem[tipoPeca(b.n)] || a.i - b.i).map(x => x.n);
    const vestidos = {}; corpo.forEach(i => { const n = normPeca(i.nome); vestidos[n] = (vestidos[n] || 0) + 1; });
    if (!(await abrirMochila())) { log(`vestir ${nome}: mochila fechada/não abriu (não dá para dizer se as peças estão nela)`); vestirDaMochila.ult = { nome, t: Date.now(), aberta: false, feitos: [], semPeca: [], semBotao: [], semMenu: [], semMochila: quero.slice() }; return 0; }
    const feitos = [], semPeca = [], semBotao = [], semMenu = [], semMochila = [], pulados = [];
    for (const n of quero) {
      const nn = normPeca(n); if (vestidos[nn] > 0) { vestidos[nn]--; continue; }
      if (tipoPeca(n) === 'escudo' && duasMaos) { pulados.push(n); continue; }
      if (!vis(q('.inventory-gump')) && !(await abrirMochila())) { semMochila.push(n); log(`vestir ${nome}: mochila fechada/não abriu: ${n}`); continue; } // v7.6: mochila fechada ≠ peça ausente
      const slot = qa('.inventory-gump .container-slot-filled').find(e => mesmaPeca(e.querySelector('[aria-label]')?.getAttribute('aria-label'), n));
      if (!slot) { semPeca.push(n); continue; }
      if (menuDoItem()) { escMenu(); await sleep(150); } // menu de outro item ainda aberto
      cliqueReal(slot); let m = await esperarMenu(1500); // v7.6: clique simples não abre o menu no jogo real
      if (!m) { cliqueReal(slot); let r = null; try { r = slot.getBoundingClientRect(); } catch {}
        slot.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, composed: true, view: window, button: 2, buttons: 2, clientX: r ? r.left + r.width / 2 : 0, clientY: r ? r.top + r.height / 2 : 0 })); m = await esperarMenu(1000); }
      if (!m) { soltarHover(slot); semMenu.push(n); log(`vestir ${nome}: sem menu: ${n}`); continue; } // falha de clique: não é peça quebrada; v7.8: tira o mouse do item
      const bt = [...m.querySelectorAll('button')].find(b => /^(Equip|Equipar|Vestir)$/i.test(b.innerText.trim())); // só 'Equip': nunca 'Mark as spare', 'Destroy' ou venda
      if (!bt) { semBotao.push(n); log(`vestir ${nome}: sem botão Equip: ${n}`); escMenu(); soltarHover(slot); continue; }
      bt.click(); await sleep(700); soltarHover(slot); feitos.push(n); log(`vestir ${nome}: vesti: ${n}`); // clique simples no botão Equip funciona (confirmado)
    }
    vestirDaMochila.ult = { nome, t: Date.now(), aberta: true, feitos, semPeca, semBotao, semMenu, semMochila };
    if (feitos.length) LS.set('vestiuOk.' + nome, { t: Date.now(), feitos }); // v7.8: por 3 min a falta só vale com leitura válida e a peça fora da mochila
    log(`vestir ${nome}: ${feitos.length} peça(s) da mochila para o corpo${feitos.length ? ' (' + feitos.join(', ') + ')' : ''}${semPeca.length ? '; não achei na mochila: ' + semPeca.join(', ') : ''}${semBotao.length ? '; sem botão Equip: ' + semBotao.join(', ') : ''}${semMenu.length ? '; sem menu (clique não abriu): ' + semMenu.join(', ') : ''}${semMochila.length ? '; mochila fechada/não abriu: ' + semMochila.join(', ') : ''}${pulados.length ? '; escudo não (arma de duas mãos): ' + pulados.join(', ') : ''}`);
    return feitos.length;
  };
  /* v7.4: momento da última morte do personagem (fantasma, log do jogo, janela de morte ou histórico de mortes) */
  const morteTs = nome => Math.max(0, +LS.get('t.ultimaMorte.' + nome, 0) || 0, +LS.get('t.fantasmaIni.' + nome, 0) || 0, ...(LS.get('mortes.hist.' + nome, []) || []).map(x => +(x && x.t) || 0));
  const semEquipAtivo = nome => LS.get('semEquip.' + nome, 0) > Date.now() - (+cfg.equipRecheckMin || 10) * 60e3; // v7.4: escolha de personagem (antes 2 h)
  /* v7.8: falta de equipamento CONHECIDA de um personagem (só dados gravados: faltaEp, faltaEquip, semEquip, snapEquip, equip): confirmada nas últimas 6 h e não resolvida.
     Falso positivo de leitura (snapshot/leitura implausível ou marcada como inválida no mesmo episódio) não conta. Devolve as peças ('arma, armadura do peito') ou null. */
  const faltaConhecida = nome => {
    if (!nome) return null;
    const agora = Date.now(), ep = LS.get('faltaEp.' + nome, null), fe = +LS.get('faltaEquip.' + nome, 0) || 0, se = +LS.get('semEquip.' + nome, 0) || 0;
    const ult = Math.max(fe, se, +(ep && (ep.ult || ep.desde)) || 0); if (!ult || agora - ult > 6 * 36e5) return null;
    const sn = LS.get('snapEquip.' + nome, null), desde = +(ep && ep.desde) || Math.min(...[fe, se].filter(Boolean), ult);
    if (sn && typeof sn === 'object' && (+sn.t || 0) >= desde - 5 * 60e3) { const nm = (sn.corpo || []).map(x => String(x).replace(/^[^:]*:\s*/, '').replace(/\s*\(ilegível\)/, '').replace(/\s+\d+\/\d+$/, ''));
      if (sn.leituraInvalida || motivoLeituraInvalida(nm)) return null; }
    const eq = LS.get('equip.' + nome, null); if (eq && Array.isArray(eq.itens) && (+eq.t || 0) >= desde - 5 * 60e3 && motivoLeituraInvalida(eq.itens.map(i => i && i.nome))) return null;
    const pecas = ep && Array.isArray(ep.pecas) && ep.pecas.length ? ep.pecas : sn && Array.isArray(sn.faltando) && sn.faltando.length ? sn.faltando : ['equipamento'];
    return pecas.join(', ');
  };
  /* peças da última lista boa que não estão no corpo (conta repetidas, ex.: 2 anéis) */
  const pecasFora = (nome, itens) => { const v = {}; (itens || []).filter(i => i.nome && i.nome !== '?').forEach(i => { const n = normPeca(i.nome); v[n] = (v[n] || 0) + 1; });
    return nomesBons(nome).filter(n => { const nn = normPeca(n); if (v[nn] > 0) { v[nn]--; return false; } return true; }); };
  const RE_EQUIP = /\b(armou?r|plate|chain|ring ?mail|leather|studded|bone|mask|visage|helm|hat|cap|bonnet|coif|gloves|gauntlets?|gorget|sleeves|arms|tunic|leggings|legs|skirt|kilt|staff|sword|blade|axe|mace|club|hammer|wand|scepter|bow|dagger|kryss|spear|halberd|katana|shield|buckler|ring|bracelet|earrings|necklace|amulet|robe|cloak|boots|shoes|sandals|cajado|escudo|espada)/i;
  /* v7.4 diagnóstico (só leitura): corpo, peças de equipamento na mochila (até 30) e se ela abriu. Reusa abrirMochila da v6.9; não abre outros menus. */
  const snapshotEquip = async (nome, faltando, itens) => {
    const antes = !!vis(q('.inventory-gump')); let aberta = antes;
    if (!aberta) { try { aberta = !!(await abrirMochila()); } catch (e) { if (e && e.message === 'pausado') throw e; aberta = false; } }
    const naMochila = aberta ? qa('.inventory-gump .container-slot-filled').map(e => (e.querySelector('[aria-label]')?.getAttribute('aria-label') || '').trim()).filter(Boolean) : [];
    const equipMochila = naMochila.filter(n => RE_EQUIP.test(n)).slice(0, 30), fora = pecasFora(nome, itens);
    const sumidas = fora.filter(n => !naMochila.some(m => mesmaPeca(m, n)));
    const snap = { t: Date.now(), quando: new Date().toLocaleString('pt-BR'), versao: VERSAO, nome, faltando, corpo: (itens || []).filter(i => i.nome).map(i => `${CAMADAS[i.camada] || i.camada}: ${i.nome}${i.ilegivel ? ' (ilegível)' : ''}${i.dur != null ? ` ${i.dur}/${i.durMax}` : ''}`),
      vazios: (itens || []).filter(i => !i.nome).map(i => CAMADAS[i.camada] || i.camada), mochilaAbertaAntes: antes, mochilaAberta: aberta, mochilaItens: naMochila.length, mochilaEquip: equipMochila,
      conhecidas: nomesBons(nome), foraDoCorpo: fora, nemCorpoNemMochila: aberta ? sumidas : null, leituraInvalida: !!(itens && itens.leituraInvalida) || !!motivoLeituraInvalida((itens || []).map(i => i.nome)) }; // v7.8
    LS.set('snapEquip.' + nome, snap); LS.set('t.snapEquip.' + nome, Date.now());
    log(`diagnóstico equipamento ${nome}: corpo [${(itens || []).filter(i => i.nome).map(i => i.nome).join(', ') || 'vazio'}]; mochila ${aberta ? `${antes ? 'já aberta' : 'aberta agora'}, ${naMochila.length} itens, ${equipMochila.length} de equipamento${equipMochila.length ? ': ' + equipMochila.slice(0, 10).join(', ') + (equipMochila.length > 10 ? '…' : '') : ''}` : 'não abriu'}${aberta && sumidas.length ? `; nem no corpo nem na mochila: ${sumidas.join(', ')}` : ''}; snapshot em uoAuto.snapEquip.${nome}`);
    return snap;
  };
  /* v7.5 CONSERTO + VESTIR: peça com durabilidade 0 fica na mochila sem botão 'Equip' até ser consertada. Com a falta real confirmada e a peça na mochila (leitura agora ou snapshot),
     sem botão Equip ou quebrada no corpo: 'Repair all' forçado no Ferreiro, Tailor e Carpenter e depois veste da mochila (armadura, arma, escudo). No máx. 1 ciclo a cada 20 min
     (30 min quando a falta passa de 60 min). Só usa 'Repair all' e 'Equip'. Devolve { itens, feitos } com a leitura nova, ou null se não rodou. */
  const pecasNaMochila = async (nome, itens) => {
    const fora = pecasFora(nome, itens); if (!fora.length) return { aberta: true, lista: [], fonte: 'leitura' };
    let aberta = !!vis(q('.inventory-gump')); if (!aberta) { try { aberta = !!(await abrirMochila()); } catch (e) { if (e && e.message === 'pausado') throw e; aberta = false; } }
    if (aberta) { const nm = qa('.inventory-gump .container-slot-filled').map(e => e.querySelector('[aria-label]')?.getAttribute('aria-label') || '').filter(Boolean); return { aberta, lista: fora.filter(n => nm.some(m => mesmaPeca(m, n))), fonte: 'leitura' }; }
    const sn = LS.get('snapEquip.' + nome, null); // mochila não abriu: vale o último snapshot que a viu aberta (12 h)
    if (sn && sn.mochilaAberta && Array.isArray(sn.mochilaEquip) && Date.now() - (sn.t || 0) < 12 * 36e5) return { aberta: false, lista: fora.filter(n => sn.mochilaEquip.some(m => mesmaPeca(m, n))), fonte: 'snapshot' };
    return { aberta: false, lista: [], fonte: 'nenhuma' };
  };
  const consertarEVestir = async (nome, itens, faltando) => {
    if (cfg.consertoVestir === false) return null;
    const agora = Date.now(), ep = LS.get('faltaEp.' + nome, null), longo = !!(ep && ep.desde && agora - ep.desde > 60 * 60e3);
    const intervalo = (longo ? (+cfg.consertoVestirLongoMin || 30) : (+cfg.consertoVestirMin || 20)) * 60e3;
    if (agora - LS.get('t.consVest.' + nome, 0) < intervalo) return null;
    const ult = vestirDaMochila.ult && vestirDaMochila.ult.nome === nome && agora - vestirDaMochila.ult.t < 5 * 60e3 ? vestirDaMochila.ult : null;
    const semBotao = ult ? ult.semBotao : [], quebradas = (itens || []).filter(i => i.nome && i.nome !== '?' && i.dur === 0).map(i => i.nome);
    const nm = await pecasNaMochila(nome, itens);
    /* v7.6: peça na mochila cujo menu não abriu (falha de clique) não é motivo de conserto; só 'sem botão Equip' com o menu aberto, durabilidade 0, ou peça na mochila sem tentativa recente */
    if (ult && (ult.semMenu || []).length) nm.lista = nm.lista.filter(n => !ult.semMenu.some(x => mesmaPeca(x, n)) || semBotao.some(x => mesmaPeca(x, n)));
    const motivo = [semBotao.length ? `sem botão Equip: ${semBotao.join(', ')}` : '', nm.lista.length ? `na mochila${nm.fonte === 'snapshot' ? ' (pelo snapshot)' : ''}: ${nm.lista.join(', ')}` : '', quebradas.length ? `quebradas no corpo: ${quebradas.join(', ')}` : ''].filter(Boolean).join('; ');
    if (!motivo) return null;
    LS.set('t.consVest.' + nome, agora); LS.set('consertando.' + nome, agora);
    try {
      log(`conserto+vestir de ${nome}: falta ${faltando.join(', ')} (${motivo}); 'Repair all' no Ferreiro, Tailor e Carpenter e depois visto da mochila`);
      if (cacando()) await sairDaCacaEsperar();
      const r = await repararTudo(true, true) || { consertou: [], bloqueado: [] };
      if (r.bloqueado.length) { const txt = r.bloqueado.map(b => `${b.npc}: ${b.txt}`).join('; ');
        if (agora - LS.get('t.alertaReparo.' + nome, 0) >= 36e5) { LS.set('t.alertaReparo.' + nome, agora); log(`ALERTA: ${nome}: 'Repair all' bloqueado (${txt}) — falta ouro ou material? confiro de novo em ${+cfg.equipRecheckMin || 10} min`); }
        else log(`conserto ${nome}: 'Repair all' bloqueado (${txt})`); }
      if (!r.consertou.length) { log(`conserto+vestir de ${nome}: nenhuma loja consertou${r.bloqueado.length ? ' (bloqueado)' : ''}; confiro de novo em ${+cfg.equipRecheckMin || 10} min`); return null; }
      await vestirDaMochila(nome, itens, { forcar: true });
      const feitos = (vestirDaMochila.ult && vestirDaMochila.ult.feitos) || [];
      let it = await lerEquipamento(); if (it && it.leituraInvalida) { await sleep(20e3); it = await lerEquipamento(); } // v7.8: leitura inválida: relê após 20 s
      if (!it) { log(`conserto+vestir de ${nome}: releitura do equipamento falhou`); return null; }
      if (it.leituraInvalida) return { itens: it, invalida: true, feitos: feitos.length ? feitos : quebradas, consertou: r.consertou };
      return { itens: it, feitos: feitos.length ? feitos : quebradas, consertou: r.consertou };
    } finally { LS.set('consertando.' + nome, 0); }
  };
  /* v7.4 falta real (depois da janela pós-morte): episódio por personagem, log de reconferência, ALERTA no máx. 1 vez/h por peça e um snapshot por episódio */
  const faltaReal = async (nome, faltando, itens) => {
    const agora = Date.now(), rc = +cfg.equipRecheckMin || 10;
    let ep = LS.get('faltaEp.' + nome, null); if (!ep || !ep.desde) ep = { desde: agora, n: 0, snap: false };
    ep.n = (ep.n || 0) + 1; ep.pecas = faltando; ep.ult = agora;
    const fora = pecasFora(nome, itens);
    LS.set('equipEspera.' + nome, 0);
    log(`equipamento: ainda faltando (${faltando.join(', ')}${fora.length ? ': ' + fora.slice(0, 8).join(', ') + (fora.length > 8 ? '…' : '') : ''}) após ${Math.round((agora - ep.desde) / 60e3)} min; próxima conferência em ${rc} min`);
    const al = LS.get('alertaEquip.' + nome, {}) || {}, novos = faltando.filter(p => !(agora - (al[p] || 0) < 36e5));
    if (novos.length) { novos.forEach(p => { al[p] = agora; }); LS.set('alertaEquip.' + nome, al); log(`ALERTA: ${nome} está sem ${novos.join(' e ')} (confirmado em 2 leituras): não caça até repor; confiro de novo a cada ${rc} min`); }
    if (agora - ep.desde > 60 * 60e3 && agora - LS.get('t.alertaLongo.' + nome, 0) >= 36e5) { LS.set('t.alertaLongo.' + nome, agora); log(`ALERTA: ${nome} sem ${faltando.join(' e ')} há ${Math.round((agora - ep.desde) / 60e3)} min: conserto e vestir a cada ${+cfg.consertoVestirLongoMin || 30} min, leitura a cada ${rc} min`); } // v7.5
    badge(`⚠ ${nome} sem ${faltando.join(' e ')} (confiro a cada ${rc} min)`);
    if (!ep.snap && agora - LS.get('t.snapEquip.' + nome, 0) >= 30 * 60e3) { ep.snap = true; LS.set('faltaEp.' + nome, ep); try { await snapshotEquip(nome, faltando, itens); } catch (e) { if (e && e.message === 'pausado') throw e; log('diagnóstico equipamento falhou: ' + e.message); } }
    LS.set('faltaEp.' + nome, ep);
  };
  /* v7.4 rotina do ciclo: decide quando conferir (30 min, login, morte ou reconferência marcada em t.equipProx) e segura a caçada enquanto espera ou falta. Retorna algo = encerra o ciclo. */
  const cuidarEquipamento = async nome => {
    const agora = Date.now(), prox = LS.get('t.equipProx.' + nome, 0) || 0, ult = LS.get('t.equip.' + nome, 0) || 0, rc = +cfg.equipRecheckMin || 10;
    const devido = prox ? agora >= prox : (agora - ult > 30 * 60e3 || LS.get('mortes.recente', 0) > ult);
    if (devido && !janelaBoss()) {
      LS.set('t.equip.' + nome, agora); LS.set('t.equipProx.' + nome, 0);
      const st = await verificarEquipamento();
      if (st === 'aguardando') { LS.set('t.equipProx.' + nome, Date.now() + 60e3); if (cacando()) await sairDaCacaEsperar(); badge('aguardando o equipamento voltar depois da morte'); return 'aguardando'; }
      if (st === 'falta') {
        LS.set('semEquip.' + nome, Date.now()); LS.set('faltaEquip.' + nome, Date.now()); LS.set('t.equipProx.' + nome, Date.now() + rc * 60e3); // v5.8.9: faltaEquip lembra por 12 h para não trocar para ele só por causa do boss
        if (cacando()) await sairDaCacaEsperar(); if (emGrupo() && !grupoDoUsuario()) await sairDoGrupo('falta de equipamento'); // v8.4 G1 (parte2 C2)
        /* v8.0: só passa a vez a quem tem energia (e não está travado); sem candidato válido FICA com este personagem (sem caçar; reconfere, veste/conserta e o ALERTA segue como antes) */
        const outrosEq = (LS.get('chars', []) || []).filter(c => c && c.nome && c.nome !== nome && !foraRotacao(c));
        const candEq = outrosEq.filter(c => !semEnergiaParaVoltar(c.nome) && !semEquipAtivo(c.nome) && !pesadoAtivo(c.nome) && !(LS.get('parado.' + c.nome, 0) > Date.now() - 3 * 36e5));
        outrosEq.filter(c => semEnergiaParaVoltar(c.nome)).forEach(c => logSemEnergia(c.nome));
        if (LS.get('chars', []).length > 1 && candEq.length) { log(`${nome} sem equipamento: passo a vez a outro personagem (pode voltar a ser escolhido e reconferido em ~${rc} min)`); LS.set('escolher', true); LS.set('ultimaTroca', Date.now()); await sairDoPersonagem(); }
        else if (outrosEq.length && Date.now() - LS.get('t.logFicoSemEquip.' + nome, 0) > 10 * 60e3) { LS.set('t.logFicoSemEquip.' + nome, Date.now()); log(`${nome} sem equipamento: nenhum outro personagem com energia para passar a vez; fico com ${nome} sem caçar (confiro, visto e conserto a cada ${rc} min)`); }
        return 'falta';
      }
      if (st === 'falha' && LS.get('semEquip.' + nome, 0) > Date.now() - 2 * 36e5) LS.set('t.equipProx.' + nome, Date.now() + rc * 60e3); // leitura falhou durante uma falta: tenta de novo no próximo intervalo
      if (st === 'pendente') LS.set('t.equipProx.' + nome, Date.now() + 20e3); // v7.8: falta ainda não confirmada (vestiu há pouco ou sem 2 leituras válidas): relê em 20 s, sem bloqueio novo
      if (st === 'invalida') LS.set('t.equipProx.' + nome, Date.now() + rc * 60e3); // v7.8: leitura inválida 2x (já relida após 20 s): sem bloqueio novo, confere de novo no intervalo
      if (st === 'reparou') return 'reparou';
    }
    if (LS.get('equipEspera.' + nome, 0) && (LS.get('t.equipProx.' + nome, 0) || 0) > Date.now()) { if (cacando()) await sairDaCacaEsperar(); badge('aguardando o equipamento voltar depois da morte'); return 'aguardando'; }
    if (LS.get('semEquip.' + nome, 0) > Date.now() - 2 * 36e5) { if (cacando()) await sairDaCacaEsperar(); return 'falta'; }
    return null;
  };
  /* v5.7: trava simples. Todas as classes precisam de arma (mago: cajado) e peito inteiros (durabilidade > 0). Leitura que falha NÃO bloqueia: só registra. Sem compra automática: a reposição é do dono. */
  const verificarEquipamento = async () => {
    const nome = nomePersonagem(), classe = classeEfetiva();
    const avaliar = itens => {
      const vivo = c => itens.some(i => i.camada === String(c) && i.nome && !(i.dur === 0));
      const f = [];
      if (!vivo(1) && !vivo(2)) f.push('arma');
      else if (/mage|mago/.test(classe) && !itens.some(i => ['1', '2'].includes(i.camada) && i.nome && i.dur !== 0 && /staff|mace|club|wand|scepter|cajado/i.test(i.nome))) f.push('cajado');
      if ((nivelPersonagem() || 99) >= 10 && !vivo(13) && !vivo(22)) f.push('armadura do peito'); // nível 1-9: só arma (personagem novo nasce sem peitoral)
      return f;
    };
    if (fantasma()) { const tm = morteTs(nome) || Date.now(); if (LS.get('equipEspera.' + nome, 0) !== tm) { LS.set('equipEspera.' + nome, tm); log(`equipamento: aguardando devolução pós-morte (${Math.round((Date.now() - tm) / 1e3)}s desde a morte; ainda fantasma)`); } return 'aguardando'; } // v7.4
    /* v7.8: histórico das leituras desta conferência. Falta só é confirmada (e só gera ALERTA) com 2+ leituras VÁLIDAS seguidas mostrando falta, a 1ª e a última separadas por 20 s ou mais
       (vale o maior entre o relógio e as esperas feitas). Leitura inválida quebra a sequência e é relida após 20 s. */
    const leit = []; let esperado = 0;
    const dormir = async ms => { await sleep(ms); esperado += ms; };
    const ler = async () => { let it = await lerEquipamento();
      if (it && it.leituraInvalida) { leit.push({ t: Date.now(), e: esperado, ok: false }); await dormir(20e3); it = await lerEquipamento(); }
      if (it) leit.push({ t: Date.now(), e: esperado, ok: !it.leituraInvalida, falta: !it.leituraInvalida && avaliar(it).length > 0 });
      return it; };
    const confirmada = () => { let k = leit.length - 1; if (k < 0 || !leit[k].ok || !leit[k].falta) return false; let a = k; while (a > 0 && leit[a - 1].ok && leit[a - 1].falta) a--;
      return k > a && Math.max(leit[k].t - leit[a].t, leit[k].e - leit[a].e) >= 20e3; };
    let itens = await ler(); if (!itens) { log('equipamento: leitura falhou (sem bloqueio)'); return 'falha'; }
    if (itens.leituraInvalida) return 'invalida'; // v7.8: 2 leituras inválidas seguidas: sem bloqueio, sem ALERTA
    if (itens.some(i => i.ilegivel) && !itens.some(i => i.nome && !i.ilegivel)) { log('equipamento: nenhuma peça legível (tooltip não abriu): leitura inválida, sem bloqueio'); return 'falha'; } // v5.8.5
    let faltando = avaliar(itens);
    { const tm = morteTs(nome), desde = Date.now() - tm; // v7.4: logo depois da morte o jogo ainda não devolveu as peças: espera, sem ALERTA e sem passar a vez
      if (faltando.length && (fantasma() || (tm && desde < (+cfg.equipAposMorteMin || 8) * 60e3))) {
        if (LS.get('equipEspera.' + nome, 0) !== tm) { LS.set('equipEspera.' + nome, tm); log(`equipamento: aguardando devolução pós-morte (${Math.round(desde / 1e3)}s desde a morte; faltam ${faltando.join(', ')}); releio a cada 60 s por até ${+cfg.equipAposMorteMin || 8} min`); }
        return 'aguardando';
      }
      if (LS.get('equipEspera.' + nome, 0) && !faltando.length) { log(`equipamento de ${nome} voltou sozinho depois da morte (${Math.round(desde / 1e3)}s): sigo normalmente`); LS.set('equipEspera.' + nome, 0); }
    }
    if (faltando.length) { // leitura dupla: o hover do boneco falha logo depois do login. Só bloqueia se duas leituras, 20 s depois, concordarem
      log(`equipamento: possível falta (${faltando.join(', ')}); conferindo de novo em 20 s`); await dormir(20e3);
      const it2 = await ler(); if (!it2) { log('equipamento: 2ª leitura falhou (sem bloqueio)'); return 'falha'; }
      if (it2.leituraInvalida) return 'invalida'; // v7.8
      const f2 = avaliar(it2); if (f2.length) { itens = it2; faltando = f2; } else { log('equipamento: 2ª leitura completa (a 1ª foi falha de leitura)'); itens = it2; faltando = []; }
    }
    if (faltando.length && await vestirDaMochila(nome, itens) > 0) { const it3 = await ler(); if (it3 && it3.leituraInvalida) return 'invalida'; if (it3) { itens = it3; faltando = avaliar(it3); if (!faltando.length) log(`equipamento de ${nome} recolocado a partir da mochila`); } } // v6.9
    /* v7.8 (b): até 3 min depois de vestir com sucesso, a falta só vale se a peça não estiver na mochila (no corpo a leitura válida já disse que não está) */
    if (faltando.length) { const vo = LS.get('vestiuOk.' + nome, null), ha = vo && vo.t ? Date.now() - vo.t : Infinity;
      if (ha < 3 * 60e3) { let nm = { lista: [] }; try { nm = await pecasNaMochila(nome, itens); } catch (e) { if (e && e.message === 'pausado') throw e; }
        const RE_CAT = { arma: RE_ARMA, cajado: /staff|mace|club|wand|scepter|cajado/i, 'armadura do peito': /tunic|chest|breastplate|plate ?mail|chain ?mail|ring ?mail|robe|túnica|peitoral|bustier|doublet/i };
        const naMochila = faltando.filter(f => (nm.lista || []).some(n => (RE_CAT[f] || RE_EQUIP).test(n)));
        if (naMochila.length) { log(`equipamento: falta de ${naMochila.join(', ')} não confirmada: vesti há ${Math.round(ha / 1e3)} s e a peça ainda está na mochila (${nm.lista.join(', ')}); releio em 20 s`); return 'pendente'; } } }
    if (faltando.length && !janelaBoss()) { const cv = await consertarEVestir(nome, itens, faltando); // v7.5
      if (cv && cv.invalida) return 'invalida'; // v7.8
      if (cv) { itens = cv.itens; faltando = avaliar(cv.itens); leit.push({ t: Date.now(), e: esperado, ok: true, falta: faltando.length > 0 }); if (!faltando.length) log(`peças consertadas e vestidas: ${cv.feitos.join(', ') || '(consertadas no corpo)'}`); else log(`conserto+vestir de ${nome}: ainda falta ${faltando.join(', ')}`); } }
    /* v7.8 (c): falta (e ALERTA) só com 2 leituras válidas seguidas, separadas por 20 s ou mais: senão relê uma vez após 20 s */
    if (faltando.length && !confirmada()) {
      log(`equipamento: falta de ${faltando.join(', ')} ainda sem 2 leituras válidas seguidas (20 s+): releio em 20 s`); await dormir(20e3);
      const it4 = await ler(); if (!it4) { log('equipamento: releitura falhou (sem bloqueio)'); return 'falha'; } if (it4.leituraInvalida) return 'invalida';
      itens = it4; faltando = avaliar(it4);
      if (faltando.length && !confirmada()) return 'pendente';
    }
    { const ileg = itens.filter(i => i.ilegivel).length; if (ileg) log(`equipamento: ${ileg} peça(s) com tooltip ilegível (contam como presentes)`); }
    log(`equip ${nome}: ` + (itens.filter(i => i.nome).map(i => `${i.nome} ${i.dur ?? '?'}/${i.durMax ?? '?'}`).join(', ') || 'NADA vestido'));
    if (faltando.length) { await faltaReal(nome, faltando, itens); return 'falta'; }
    if (LS.get('faltaEp.' + nome, null)) { const ep = LS.get('faltaEp.' + nome, null); log(`equipamento de ${nome} completo de novo (faltou por ${Math.round((Date.now() - (ep.desde || Date.now())) / 60e3)} min)`); LS.set('faltaEp.' + nome, null); }
    LS.set('semEquip.' + nome, 0); LS.set('faltaEquip.' + nome, 0); LS.set('equipEspera.' + nome, 0);
    { const bons = itens.filter(i => i.nome && i.nome !== '?').map(i => i.nome); if (bons.length >= 6) LS.set('equipBom.' + nome, bons); } // v6.9: última lista completa, para recolocar da mochila
    const gastos = itens.filter(i => i.dur != null && i.durMax && i.dur / i.durMax <= (['1', '2'].includes(String(i.camada)) ? (cfg.durMinimaArma ?? 0.25) : (cfg.durMinima ?? 0.15))); // v5.9.10: arma conserta com 25% (sem arma não há dano)
    if (gastos.length) { log(`equipamento gasto (${gastos.map(i => `${i.nome} ${i.dur}/${i.durMax}`).join(', ')}): indo reparar`); await sairDaCacaEsperar(); await repararTudo(true); return 'reparou'; }
    return 'ok';
  };
  /* ===== MORTE E PROMPTS (continuação) ===== */
  /* v8.4 H2 (parte2 M6, parte4 B2): checarMorte (varria o chat a cada ciclo e só gravava cfg.ajusteMorte/cfg.ultimaMorte, que ninguém lia) e o decaimento de cfg.ajusteMorte
     no ciclo foram removidos; o ajuste real é por personagem (LS ajusteMorte, ajusteChar) e não mudou. */

  /* v8.4 S2 (parte1 A1, parte3, parte4 A3): o teleporte de volta ao grupo depois do reabastecimento (reabastecer), da reavaliação e da coleta passava por cima de todas as
     travas do tratarPrompts. Agora os 3 usam voltarAoGrupo(): mesmas travas (pausa pós-morte, perto do boss :58–:03, virtudes pendentes depois da morte, morte há < 3 min,
     fantasma, janela Test build aberta), botão Teleport fora da janela Test build e confirmação pelo data-party-onde (tpValidar). Travado = não clica; o tratarPrompts tenta depois. */
  const motivoSemTp = () => { const nm = nomePersonagem(), agora = Date.now();
    if (emPausa()) return 'pausa pós-morte';
    if (pertoDoBossTp()) return 'boss perto';
    if (semProtecao() && agora - LS.get('t.ultimaMorte.' + nm, 0) < (cfg.esperaVirtudeMin ?? 10) * 60e3) return 'virtudes pendentes depois da morte';
    if (agora - LS.get('t.morteJanela.' + nm, 0) < 3 * 60e3) return 'morte há menos de 3 min';
    if (fantasma()) return 'fantasma';
    if (janelaTestBuild()) return 'janela Test build aberta';
    return null; };
  const podeTeleportar = () => !motivoSemTp();
  const voltarAoGrupo = async origem => {
    { const mot = motivoSemTp(); if (mot) { if (Date.now() - LS.get('t.logSemTp', 0) > 60e3) { LS.set('t.logSemTp', Date.now()); log(`volta ao grupo (${origem}): não teleporto agora (${mot}); o ciclo tenta depois`); } return false; } }
    qa('.party-tp-lider')[0]?.click(); await sleep(1500);
    const b = qa('button').find(x => /^(Teleport|Teleportar)$/.test((x.innerText || '').trim()) && !dentroTestBuild(x));
    if (!b || !podeTeleportar()) return false; // a janela Test build pode ter aberto durante a espera
    const nm = nomePersonagem() || '-'; LS.set('t.tpClique.' + nm, Date.now());
    b.click(); log('voltando ao grupo');
    if (cfg.tpValidar === false) return true;
    let o1 = lerOnde(), ok = false; for (let i = 0; i < 8 && !ok; i++) { await sleep(1000); o1 = lerOnde(); ok = o1.lider === 'comigo' && o1.eu === 'caca'; }
    if (!ok) log(`volta ao grupo (${origem}): teleporte não confirmado (líder ${o1.lider || '?'}, eu ${o1.eu || '?'}); o ciclo normal confere`);
    return ok; };
  /* v8.6 R-v86-5: lê a tela de vitória/recompensas antes de fechar (dano, colocação e prêmios: pista de por que o ticket não vem). Só leitura: o clique no OK segue igual. */
  const registrarVitoria = ok => { try { const nome = nomePersonagem(), limpo = e => (e?.innerText || '').replace(/\s+/g, ' ').trim(), rot = limpo(ok);
      const box = ok.closest('.gump-frame,[role=dialog],[class*=modal],[class*=dialog]') || ok.closest('[class*=vitoria]:not(button)') || ok.parentElement, tx = box && box !== document.body ? limpo(box) : '';
      if (!tx || tx === rot) { log('boss: tela de vitória sem texto lido'); return; }
      LS.set('bossVitoria.' + nome, { t: Date.now(), quando: new Date().toLocaleString('pt-BR'), texto: tx.slice(0, 1500) });
      log(`boss: tela de vitória: ${tx.slice(0, 400)}`); registrarLugar(nome, tx); /* v8.7 R-v87-2 */ } catch { /* nunca atrapalha o fechamento */ } };
  const tratarPrompts = async () => {
    const ok = q('[data-boss-vitoria-ok]'); if (ok) { registrarVitoria(ok); /* v8.6 R-v86-5 */ ok.click(); vitoriaBoss = Date.now(); log('tela de vitória fechada'); await sleep(400); }
    const bau = q('.boss-bau-fechar'); if (bau) { bau.click(); await sleep(300); }
    /* v5.9.11 (jogo 0.146.11): a janela de morte agora só fecha com OK e mostra em vermelho a peça perdida: registra e fecha (senão ela fica por cima de tudo) */
    for (const b of qa('button')) { if (!/^OK$/i.test(b.innerText.trim()) || dentroTestBuild(b)) continue; // v8.1 R9: nada dentro da janela Test build
      const box = b.closest('[class*=gump],[class*=modal],[class*=dialog],[role=dialog]') || b.parentElement; const tx = (box?.innerText || '').replace(/\s+/g, ' ').trim();
      /* v8.4 B8 (parte2 M3): o OK de morte só dentro da janela de morte: .hunt-death-gump, ou uma janela/diálogo com 'You died'/'morreu'/'morte' e SEM nada de destruir/descartar/vender
         (antes 'death' solto casava um item 'Death Shroud' num diálogo de Destroy/Spare/venda e o script confirmava) */
      const ehJanelaMorte = !!b.closest('.hunt-death-gump') || (!!b.closest('[class*=gump],[class*=modal],[class*=dialog],[role=dialog]') && /you died|voc[eê] morreu|morreu|\bmorte\b/i.test(tx));
      if (!ehJanelaMorte || /destroy|destruir|descart|discard|spare|sell|vender|venda|auction|leil[ãa]o|rmt|trash|lixo/i.test(tx)) continue;
      /* v6.4: marca a morte AGORA (antes só o log do jogo, ~1 min depois): a Elentari morreu, o script teleportou 1 s depois sem Compassion e ela morreu de novo */
      if (!noBoss && !BOSSES_DOOM.test(tx)) { const nm = nomePersonagem(); if (nm && Date.now() - LS.get('t.morteJanela.' + nm, 0) > 120e3) { LS.set('t.morteJanela.' + nm, Date.now()); LS.set('t.ultimaMorte.' + nm, Date.now()); marcarPendentes(VIRT_MORTE, Date.now(), 'janela de morte', nm); } }
      const perdeu = /perdeu|perdida|lost|perdido/i.test(tx); log(`${perdeu ? '⚠ PEÇA PERDIDA NA MORTE: ' : 'janela de morte fechada: '}${tx.slice(0, 240)}`);
      if (noBoss) morteNoBoss(); // v8.6 R-v86-7
      b.click(); await sleep(400); break; }

    for (const b of qa('button')) {
      if (!/^(Accept|Aceitar)$/.test(b.innerText.trim()) || emPausa() || dentroTestBuild(b)) continue; // v8.1 R9
      const ctx = (b.closest('[class*=gump],[class*=hunt],[class*=party],[class*=ask],[class*=lfg]') || b.parentElement).innerText;
      /* v8.4 G1 (parte2 C3): no grupo escolhido por você (como membro) não aceita convite: aceitar pode trocar de grupo. Como líder (pedido de entrada no seu grupo) segue aceitando. */
      if (grupoDoUsuario() && !souLider()) { if (Date.now() - LS.get('t.logConviteUsu', 0) > 10 * 60e3) { LS.set('t.logConviteUsu', Date.now()); log('convite de grupo ignorado: mantenho o grupo escolhido por você'); } continue; }
      if (/join|party|hunt|grupo|caçada|mystic flame|chama/i.test(ctx) && !/trade|troca|guild|guilda|friend|amigo/i.test(ctx)) {
        b.click(); LS.set('t.aceitouConvite', Date.now()); log('aceitou pedido/convite de grupo'); await sleep(500);
      }
    }
    // a janela do grupo recolhida ("5/6 in party") esconde os nomes e a ★ do líder: deixa no modo que mostra os membros
    const dobrar = q('.party-sair')?.closest('.gump-frame')?.querySelector('.party-dobrar[data-party-modo="strip"]');
    if (dobrar) { dobrar.click(); await sleep(400); }
    const semVirtPosMorte = semProtecao() && Date.now() - LS.get('t.ultimaMorte.' + nomePersonagem(), 0) < (cfg.esperaVirtudeMin ?? 10) * 60e3; // v5.9.18: não volta ao líder depois de morrer sem Compassion confirmada
    if (semVirtPosMorte && btnTxt(/^(Teleport|Teleportar)$/) && Date.now() - LS.get('t.logEsperaVirt', 0) > 60e3) { LS.set('t.logEsperaVirt', Date.now()); log(`aguardando Compassion/Spirituality de ${nomePersonagem()} antes de voltar ao líder`); }
    const tp = emPausa() || pertoDoBossTp() || semVirtPosMorte || Date.now() - LS.get('t.morteJanela.' + nomePersonagem(), 0) < 3 * 60e3 ? null : btnTxt(/^(Teleport|Teleportar)$/);
    /* v8.1 R9: janela 'Test build' aberta (o aviso de teleporte também aparece dentro dela): não clica em Teleport nem fecha a janela; registra 1x/30 min */
    const testBuild = tp && janelaTestBuild();
    if (testBuild && Date.now() - LS.get('t.logTestBuild', 0) > 30 * 60e3) { LS.set('t.logTestBuild', Date.now()); log('janela Test build aberta: aguardando'); }
    if (tp && !testBuild && Date.now() >= LS.get('t.tpPausa', 0)) {
      /* v7.0 (12/12, Minamoto no grupo do Aldren): o disjuntor contava CLIQUES em Teleport, então 4 cliques sem efeito em 30 s abandonavam o grupo que o usuário escolheu e davam 1 h de 'ignorado' ao líder. Agora lê a posição (x, y) antes e depois do clique: só conta como entrada o teleporte que mudou de lugar; clique sem efeito é outro caso. Grupo escolhido pelo usuário nunca é abandonado nem ignorado por esse motivo: o script espera 5 min e tenta de novo. */
      const agora = Date.now(); tpHist = tpHist.filter(t => agora - t < 240e3);
      const meu = grupoDoUsuario(), ld = liderAtual();
      const sair = async (msg) => { if (meu) { LS.set('t.tpPausa', agora + 5 * 60e3); log(`ALERTA: ${nomePersonagem()} ${msg}: grupo escolhido por você, mantenho e espero 5 min antes de tentar de novo`); return; }
        log(`ALERTA: ${nomePersonagem()} ${msg}: saindo do grupo${ld && !ehMeu(ld) ? ` e ignorando ${ld} por 1 h` : ''}`); if (ld && !ehMeu(ld)) { const lr = LS.get('liderRuim', {}); lr[ld] = agora; LS.set('liderRuim', lr); } await sairDaCacaEsperar(); await sairDoGrupo('teleporte sem efeito'); LS.set('ultimoGrupo', {}); };
      /* v5.7 disjuntor de ciclo de morte (morre -> volta ao líder -> morre) e v5.8.21 (o jogo encerra a sessão logo depois de entrar): 4 teleportes que mudaram de lugar em 4 min */
      if (tpHist.length >= 4) { tpHist = []; await sair(`voltou ao líder ${ld || '?'} 4 vezes em 4 min (a caçada encerra logo depois de entrar)`); return; }
      const p0 = posAtual();
      if (!p0 && cfg.tpValidar !== false) {
        /* v8.1 R1: sem x/y na tela: confirma pelo data-party-onde. No máx. 1 clique por 60 s por personagem; depois do clique espera até ~8 s (1 s por leitura)
           o líder virar 'comigo' e eu 'caca'. Não virou (ou valor desconhecido / cartões não lidos) = sem efeito. Disjuntor (4 em 4 min) e grupo seu (espera 5 min) como antes. */
        const nmTp = nomePersonagem() || '-';
        if (agora - LS.get('t.tpClique.' + nmTp, 0) >= 60e3) {
          LS.set('t.tpClique.' + nmTp, agora);
          if (!document.querySelector('.party-slot-card [data-party-onde]')) { try { await abrirGrupo(); } catch (e) { if (estaPausado() || encerrado) throw e; } }
          const o0 = lerOnde(); verificarOndes();
          tp.click();
          let o1 = o0, okTp = false;
          for (let i = 0; i < 8 && !okTp; i++) { await sleep(1000); o1 = lerOnde(); okTp = o1.lider === 'comigo' && o1.eu === 'caca'; }
          verificarOndes();
          const desc = o => `líder ${o.lider || '?'}, eu ${o.eu || '?'}`;
          if (okTp) { tpSemEfeito = 0; tpHist.push(agora); log(`teleportou para o líder (confirmado: ${desc(o0)} -> ${desc(o1)})`); }
          else {
            const naoConf = (o1.lider != null && !ONDE_CONHECIDOS.includes(o1.lider)) || (o1.eu != null && !ONDE_CONHECIDOS.includes(o1.eu)) || o1.lider == null || o1.eu == null;
            tpSemEfeito++; log(`teleporte para o líder sem efeito (${naoConf ? 'não confirmado: ' : ''}${desc(o1)} depois de 8 s; ${tpSemEfeito} seguido(s))`);
            if (tpSemEfeito >= 3) { tpSemEfeito = 0; await sair(`3 teleportes seguidos sem efeito para o líder ${ld || '?'}`); return; }
          }
        }
      } else {
      tp.click(); await sleep(3000); const p1 = posAtual(); // v8.1: caminho antigo (x/y na tela ou tpValidar desligado)
      if (p0 && p1 && p0 === p1) {
        tpSemEfeito++; log(`teleporte para o líder sem efeito (posição ${p0} antes e depois; ${tpSemEfeito} seguido(s))`);
        if (tpSemEfeito >= 3) { tpSemEfeito = 0; await sair(`3 teleportes seguidos sem efeito para o líder ${ld || '?'}`); return; }
      } else { tpSemEfeito = 0; tpHist.push(agora); log(`teleportou para o líder (posição ${p0 || '?'} -> ${p1 || '?'})`); }
      }
    }
    // janela nova do jogo (nov/2026): "Who to follow?" ao entrar num grupo — sem confirmar, o personagem não entra na caçada
    const seguir = q('.invite-body .invite-yes') || q('button.invite-yes');
    if (seguir && /follow|seguir|ally|aliado|tank/i.test(seguir.closest('.gump-frame')?.innerText || '')) {
      /* v5.9.13: mago e arqueiro seguem um guerreiro (o tanque): o líder se for guerreiro, senão o primeiro guerreiro; guerreiro segue o líder (padrão do jogo) */
      const sel = seguir.closest('.gump-frame')?.querySelector('select.follow-leader-escolha, #follow-quem'); let quem = '';
      if (sel && /mage|mago|ranger|arqueiro/i.test(classeEfetiva() || '')) { const ops = [...sel.options]; const g = ops.find(o => /warrior|guerreiro/i.test(o.text) && /leader|líder/i.test(o.text)) || ops.find(o => /warrior|guerreiro/i.test(o.text));
        if (g && sel.value !== g.value) { sel.value = g.value; sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); await sleep(300); } }
      quem = sel?.selectedOptions?.[0]?.text || '';
      seguir.click(); log(`confirmou quem seguir no grupo${quem ? `: ${quem}` : ''}`); await sleep(1000); }

    // Jogo atualizado / conexão perdida -> recarrega (o script volta sozinho)
    if (cfg.recarregarSeAtualizar) {
      const rel = btnTxt(/^(Reload|Recarregar)$/);
      if (rel) { log('jogo atualizado, recarregando'); await sleep(2000); rel.click(); setTimeout(() => location.reload(), 5000); }
    }
  };

  /* ===== BOSS ===== */
  // =====================================================================
  // BOSS (Doom Gauntlet)
  // =====================================================================
  let noBoss = false, tentBoss = 0, vitoriaBoss = 0, ultimoDentro = 0, reentradas = 0;
  /* v8.4 B1–B4 (parte4 A1, parte2 A1/A2/A3a/A4): tentBossNome = personagem a quem tentBoss/reentradas se referem (troca de personagem zera); nivelNuloN = ciclos com o nível
     ilegível; ultCliqueBoss = último clique em Entrar (no máx. 1 a cada 2 s); entrarDesabDesde = Entrar visível mas desligado desde; logTkBoss = diálogo de tickets já registrado nesta janela */
  let tentBossNome = '', nivelNuloN = 0, ultCliqueBoss = 0, entrarDesabDesde = 0, logTkBoss = false;
  const cuidarBoss = async () => {
    if (!cfg.boss || !janelaBoss()) { tentBoss = 0; reentradas = 0; nivelNuloN = 0; entrarDesabDesde = 0; logTkBoss = false; return false; }
    { const nmB = nomePersonagem(); if (nmB && nmB !== tentBossNome) { if (tentBossNome && (tentBoss || reentradas)) log(`boss: troca de personagem (${tentBossNome} -> ${nmB}): tentativas zeradas`); tentBoss = 0; reentradas = 0; nivelNuloN = 0; entrarDesabDesde = 0; tentBossNome = nmB; } } // v8.4 B3
    if (!q('.boss-acoes') && !q('.boss-info')) { q('.chrome-id-boss')?.click(); await sleep(600); }
    const dentro = !!q('[data-boss-meu-dano]') || !!q('[data-boss-sair]') || !!q('[data-boss-saindo]');
    if (dentro) { if (!noBoss) { log('na arena do boss'); ticketEntrou(); /* v8.5 */ resumoBoss('entrou'); /* v8.6 */ } else if (reentrando) resumoBoss('reentradas'); reentrando = false; if (Date.now() - tMorteNoBoss > 15e3) mortoNoBoss = false; /* a arena pode ficar na tela logo depois da morte */ noBoss = true; ultimoDentro = Date.now(); tentBoss = 0; return true; }
    /* v5.9.18: o boss só acaba com a tela de vitória, com o botão Entrar sumindo ou com o fim da janela. Morrer no Doom não custa nada
       (jogo 0.148): fora da arena sem vitória = morri, fecho a janela de morte e entro de novo (antes 'boss terminou' saía na morte). */
    if (noBoss && Date.now() - vitoriaBoss < 10 * 60e3) return false;
    const entrar = q('[data-boss-entrar]');
    if (!entrar) return noBoss && Date.now() - ultimoDentro < 20e3; // janela de morte ainda aberta: espera
    if (noBoss) morteNoBoss(); // v8.6 R-v86-7: só conta
    /* v8.4 B2 (parte2 A1): logo depois de entrar no mundo o retrato pode estar sem o número: nível null NÃO grava tentBoss = 99 (bloqueava a janela inteira).
       Espera até 3 ciclos pela releitura; depois usa o nível gravado do personagem (LS chars); sem nenhum dos dois, não entra neste ciclo e tenta no próximo (sem desistir). */
    let nvBoss = nivelPersonagem();
    if (nvBoss == null) { nivelNuloN++;
      if (nivelNuloN <= 3) { if (nivelNuloN === 1) log(`boss: nível de ${nomePersonagem() || '?'} ainda não lido: espero a releitura`); badge('boss: aguardando ler o nível'); return true; }
      const nmN = nomePersonagem(), c = (LS.get('chars', []) || []).find(x => x && x.nome === nmN); nvBoss = c && +c.nivel > 0 ? +c.nivel : null;
      if (nvBoss == null) { if (nivelNuloN === 4) log(`boss: nível de ${nmN || '?'} ilegível e sem nível gravado: não entro agora (tento de novo no próximo ciclo)`); return false; }
    } else nivelNuloN = 0;
    if (nvBoss < (cfg.nivelMinBoss ?? 25)) { if (tentBoss < 99) log(`boss: ${nomePersonagem()} (nível ${nvBoss}) abaixo do nível mínimo ${cfg.nivelMinBoss ?? 25}, não entro`); tentBoss = 99; return false; } // v5.8.12
    /* v8.3 R2/R3: a regra de 5/5 vale só para o boss do Dark Father (horaDF(), 00:00); os das 04/08/12/16/20h entram sempre (o ticket vai para a metade de cima em dano).
       proximoBossH() (não brt().h): às 23:59:30 a janela já é do boss das 00h. O painel do boss está aberto aqui: relê os tickets antes de decidir.
       Ninguém da conta com 5/5 conhecido (personagemDoBoss() nulo) e os deste personagem desconhecidos: não tenta entrar. */
    const ehDF = proximoBossH() === horaDF();
    if (ehDF) { try { lerTickets(); } catch {} }
    if (ehDF && ticketsDF(nomePersonagem()) != null && ticketsDF(nomePersonagem()) < 5) { if (tentBoss < 99) { log(`Dark Father: ${nomePersonagem()} tem ${ticketsDF(nomePersonagem())}/5 tickets, não entro`); LS.set('t.bossFim', Date.now()); } tentBoss = 99; return false; } // v5.9.18
    if (ehDF && ticketsDF(nomePersonagem()) == null && !personagemDoBoss()) { if (tentBoss < 99) { log(`Dark Father: tickets de ${nomePersonagem()} desconhecidos e ninguém da conta com 5/5 conhecido: não entro`); LS.set('t.bossFim', Date.now()); } tentBoss = 99; return false; } // v8.3 R3
    if (tentBoss >= 6 || reentradas >= (cfg.reentradasBoss ?? 15)) return false;
    /* v8.4 B1 (parte4 A1): ainda caçando = sai da caça confirmando o 'Leave in' (sairDaCacaEsperar) ANTES de clicar em Entrar; isso não conta como tentativa
       (antes as 6 tentativas acabavam em ~10–20 s, com o personagem ainda saindo da caçada, e o resto da janela ficava perdido) */
    if (cacando()) { if (Date.now() - LS.get('t.bossSaiCaca', 0) > 30e3) { LS.set('t.bossSaiCaca', Date.now()); log(`boss: ${nomePersonagem()} ainda caçando: saio da caça (confirmo o 'Leave in') e entro em seguida; não conta tentativa`); }
      await sairDaCacaEsperar(); return true; }
    /* v8.4 B1 (parte2 A2): Entrar desligado (boss nascendo/dormindo) não conta tentativa: espera (até 3 min segurando o ciclo; depois deixa o ciclo seguir e continua olhando) */
    if (entrar.disabled || entrar.getAttribute('aria-disabled') === 'true') { entrarDesabDesde ||= Date.now(); anotarEnergiaBoss(nomePersonagem()); /* v8.7 R-v87-4: só registro */ badge('boss: botão Entrar ainda desligado'); return Date.now() - entrarDesabDesde < 3 * 60e3; }
    entrarDesabDesde = 0;
    if (Date.now() - ultCliqueBoss < 2e3) return true; // v8.4 B1: no máx. 1 clique em Entrar a cada 2 s (o 'rapido' chama o ciclo a cada 1 s)
    if (noBoss) { /* v5.9.22: no Doom a morte encerra a Spirituality, e morrer sem ela leva uma peça (Stornhad perdeu a studded tunic às 12:02).
                   Antes de reentrar, reativa as virtudes; se não der, não reentra. */
      let rv = null; try { rv = await manterVirtudes(false); } catch (e) { if (estaPausado()) throw e; }
      const faltou = !rv || rv.semOuro || Object.keys(rv.falha || {}).some(v => /spirit|compass/i.test(v));
      if (faltou && !cfg.reentrarSemVirtude) { log(`boss: ${nomePersonagem()} morreu e não consegui confirmar Compassion/Spirituality: não entro de novo (sem Spirituality a morte leva uma peça)`); tentBoss = 99; return false; }
      reentradas++; reentrando = true; /* v8.6 */ log(`boss: ${nomePersonagem()} morreu, virtudes ok, entrando de novo (${reentradas}ª vez)`); }
    guardarSlotAntes(); // v8.5 R-v85-4
    tentBoss++; ultCliqueBoss = Date.now();
    entrar.click(); await sleep(1200);
    const tk = q('[data-boss-tickets-entrar]');
    if (tk) {
      /* v8.4 B4 (parte2 A4): o diálogo de tickets só é o Dark Father na hora do DF (ehDF). Fora dela, botão desligado NÃO pula a janela (sem tentBoss = 99 nem t.bossFim):
         registra o texto 1x por janela, fecha e tenta de novo (a tentativa não conta). */
      if (!tk.disabled) { tk.click(); log(ehDF ? 'entrando no Dark Father' : `boss das ${String(proximoBossH()).padStart(2, '0')}h: confirmei o diálogo de entrada (não é o Dark Father)`); }
      else if (ehDF) { q('[data-boss-tickets-fechar]')?.click(); log('Dark Father: faltam tickets, pulando'); tentBoss = 99; LS.set('t.bossFim', Date.now()); }
      else { const txt = ((tk.closest('.gump-frame,[role=dialog],[class*=modal]') || tk.parentElement)?.innerText || '').replace(/\s+/g, ' ').trim().slice(0, 200);
        if (!logTkBoss) { logTkBoss = true; log(`boss das ${String(proximoBossH()).padStart(2, '0')}h: diálogo de tickets com o botão desligado (não é o Dark Father): fecho e tento de novo, sem pular o boss. Texto: "${txt}"`); }
        q('[data-boss-tickets-fechar]')?.click(); tentBoss = Math.max(0, tentBoss - 1); }
      await sleep(1000);
    } else log('clicou em Entrar no boss');
    const aviso = q('[data-boss-aviso]'); if (aviso) anotarEnergiaBoss(nomePersonagem()); // v8.7 R-v87-4: só registro
    if (aviso && /hunt|caça|caçada/i.test(aviso.innerText) && cacando()) { /* v8.4 B1: o aviso 'saia da caça' confirma o 'Leave in' (antes um .hunt-stop cru, que um 2º clique podia cancelar) e não conta tentativa */
      tentBoss = Math.max(0, tentBoss - 1); log('saindo da caça para o boss (aviso do jogo)'); await sairDaCacaEsperar();
    }
    return true;
  };

  /* ===== CAÇA ===== */
  // =====================================================================
  // CAÇA EM GRUPO PÚBLICO (por nível)
  // =====================================================================
  const pedidos = new Map();
  let pedidoPendente = null, falhas = 0, ociosoDesde = null, cidadeDesde = null;

  /* v5.9.21: leitura de um card de grupo público (antes dentro de escolherGrupo): usada também na reavaliação */
  /* v5.9.25: fator do que o personagem mediu (24 h, em grupo) sobre a estimativa do card. Família sem medição usa a mediana das medidas,
     para que uma estimativa crua não vença sempre uma família que o personagem já sabe que rende bem. */
  const fatorMedido = fam => {
    if (!fam) return 1;
    const nn = nomePersonagem(), ref = cfg.xpRefHora ?? 60, porFam = {};
    for (const h of LS.get('xp.hist', [])) if (h.nome === nn && h.fam && Date.now() - h.ts < 24 * 36e5 && (h.min || 0) >= 10 && (h.grupo || 1) >= 2) { const a = porFam[h.fam] || (porFam[h.fam] = { min: 0, g: 0 }); a.min += h.min; a.g += h.ganho; }
    const f = a => Math.max(0.03, Math.min(1.5, Math.pow(a.g / a.min * 60 / ref, 1.5)));
    if (porFam[fam]?.min >= 20) return f(porFam[fam]);
    const fs = Object.values(porFam).filter(a => a.min >= 20).map(f).sort((x, y) => x - y);
    return fs.length ? Math.max(0.5, Math.min(1, fs[Math.floor(fs.length / 2)])) : 1; // entre 0,5 e 1: uma família ruim medida não derruba as outras
  };
  /* v8.7 R-v87-6 PENALIDADE DE NÍVEL: o XP esperado do card já é multiplicado por (1 - pen/100) com o atributo data-lfg-pen (v5.9.26). O texto do card ('−X% XP & ouro') serve SÓ para o
     registro (1x/h por grupo): não entra no cálculo nem nos filtros. */
  const penTexto = tx => { const m = String(tx || '').match(/[−–-]\s*(\d{1,3})\s*%[^%\d]{0,12}XP/i); return m ? Math.min(100, +m[1]) : 0; };
  const logPenalidade = x => { const p = x && x.lider ? x.pen || x.penTxt : 0; if (!(p > 0)) return false; const agora = Date.now(), m = LS.get('t.logPen', {}) || {}; if (agora - (m[x.lider] || 0) < 36e5) return false;
    for (const k of Object.keys(m)) if (agora - m[k] >= 36e5) delete m[k]; m[x.lider] = agora; LS.set('t.logPen', m); log(`penalidade de nível no grupo de ${x.lider}: −${p}%`); return true; };
  const infoCard = c => {
      const lider = c.querySelector('.hunt-lfg-card-head strong')?.innerText.trim();
      const [n, lim] = (c.querySelector('.hunt-lfg-vagas')?.innerText || '0/6').split('/').map(Number);
      const regras = c.querySelector('.hunt-lfg-regras')?.innerText || '';
      const icone = c.querySelector('.hunt-lfg-regras img[src*="/hunt/dif"]')?.getAttribute('src') || '';
      const di = (icone.match(/dif(\d)/) || [])[1];
      const dif = di != null ? DIFS[+di - 1] : DIFS.find(d => new RegExp(d, 'i').test(regras));
      const monstro = c.querySelector('.hunt-lfg-card-arte')?.dataset.tip;
      const fam = familiaDoMonstro(monstro);
      const rec = fam && dif ? recEfetivo(fam, dif, n + 1) : null; // v5.9.16: com o grupo que vou formar
      const botao = [...c.querySelectorAll('button')].find(b => !b.disabled);
      const tagCard = c.querySelector('[data-lfg-guilda]')?.getAttribute('data-lfg-guilda');
      const daGuilda = cfg.guildaPrioridade && (ehGuilda(lider) || (!!tagCard && tagCard === guilda().tag));
      const meu = cfg.juntarMeus && ehMeu(lider);
      const amigo = ehAmigo(lider) || daGuilda || meu;
      const missao = ehMissao(monstro) || (!!fam && criaturasMissao().some(cr => familiaDoMonstro(cr) === fam));
      const offline = !!c.querySelector('.hunt-lfg-tag.is-offline'); // v5.8.22: líder em 'offline farm': quem entra volta para a cidade
      let xph = fam && dif ? xpHora(fam, dif, true) : 0; // v5.9
      /* v5.9.6: o que o PRÓPRIO personagem mediu com este líder/família nas últimas 24 h vale mais que a estimativa do "?" (Rat inferno do CocozaoDuroEseco: ~78K esperado, ~20%/h medido) */
      xph *= fatorMedido(fam); // v5.9.25: família não medida recebe o fator típico das medidas (antes ficava com 100% e vencia as conhecidas: Elentari foi para Zombie em vez do Kxota em Terathan)
      const usuario = (() => { const gu = LS.get('grupoUsuario', null); return !!gu && semTag(gu.lider) === semTag(lider) /* v8.4 G2 */ && gu.nome === nomePersonagem() && Date.now() - gu.t < 12 * 36e5; })(); // v5.9.3
      const herdado = (() => { const h = LS.get('herdarGrupo', null); return !!h && semTag(h.lider) === semTag(lider) /* v8.4 G2 */ && Date.now() - h.t < 30 * 60e3; })(); // v5.9.21
      const nivLider = +(c.querySelector('.hunt-lfg-card-classe small')?.textContent || '').trim() || null; // v5.9.25: nível e classe do líder no card
      const classeLider = c.querySelector('[data-classe-icone]')?.getAttribute('data-classe-icone') || '';
      const nvEu = nivelPersonagem() || 0, forteAmigo = amigo && !meu && nivLider != null && nivLider >= nvEu; // v5.9.25: amigo/guilda de nível igual ou maior que o meu
      const txtCusto = c.innerText || c.textContent || '';
      const custo = /\b(Costs?|Custos?)\s*:\s*(ON|ligad)/i.test(txtCusto) ? (+(((txtCusto.match(/min\.?\s*([\d.,]+)\s*(gp|ouro|gold)/i) || [])[1] || '0').replace(/[.,]/g, '')) || 1) : 0; // v5.9.23: grupo com custo cobra para entrar (Stornhad pagou 50k)
      /* v5.9.26 (jogo 10/12): faixa de nível do líder (fora = não pode pedir), penalidade do jogo (−X% XP e ouro: nível muito abaixo do maior do grupo) e grupo só da guilda */
      const fora = !!c.querySelector('[data-lfg-faixa].is-fora');
      const pen = +(c.querySelector('[data-lfg-pen]')?.getAttribute('data-lfg-pen') || 0) || 0;
      const soGuildaOutra = !!tagCard && tagCard !== guilda().tag;
      xph *= Math.max(0, 1 - pen / 100);
      const fbMeu = meu && fbEhSuporte() && fbGrupoDoMeu({ lider, n, fam, monstro, dif, classeLider }); // v8.2 R10: grupo de fallback (Terathan easy) de um personagem meu: prioridade para ZeMarreta/ZERO
      return { lider, n, lim, dif, monstro, fam, rec, botao, amigo, daGuilda, missao, meu, offline, xph, usuario, herdado, custo, nivLider, classeLider, forteAmigo: forteAmigo && pen <= 10, fora, pen, penTxt: penTexto(txtCusto), soGuildaOutra, fbMeu };
  };
  /* v6.6: o filtro 'Apenas ativas' (Only active) da lista de grupos: líder em 'farm offline' não caça de verdade. Liga uma vez por tela; o jogo recarrega as cartas. */
  const soAtivas = async () => {
    if (cfg.soAtivas === false) return false;
    const rot = qa('span,label,div,p,button').find(e => !e.children.length && /^(apenas ativas?|only active)$/i.test((e.innerText || e.textContent || '').trim()));
    if (!rot) return false;
    let sw = null; for (let e = rot, k = 0; e && k < 4 && !sw; e = e.parentElement, k++) { const cs = [...e.querySelectorAll('[role=switch],input[type=checkbox]')]; if (cs.length === 1) sw = cs[0]; else if (e === rot && e.matches('[role=switch]')) sw = e; }
    if (!sw || sw.disabled) return false;
    const on = sw.getAttribute('aria-checked') === 'true' || sw.checked === true || sw.getAttribute('data-state') === 'checked' || /(^|\s)(is-on|on|ativo|active|checked)(\s|$)/i.test(sw.className || '');
    if (on) return false;
    sw.click(); await sleep(450); if (LS.get('t.logSoAtivas', 0) < Date.now() - 30 * 60e3) { LS.set('t.logSoAtivas', Date.now()); log("filtro 'Apenas ativas' ligado na lista de grupos"); } return true;
  };
  const aguardarCards = async () => { for (let i = 0; i < 8 && !q('.hunt-lfg-card'); i++) await sleep(150); if (await soAtivas()) for (let i = 0; i < 6 && !q('.hunt-lfg-card'); i++) await sleep(150); };
  /* v8.6 R-v86-4 PEDIDOS REPETIDOS A PERSONAGEM MEU (22/12: pedidos à Elentari a cada 5 min): quem não aceitou, ou cujo grupo ficou parado, não recebe pedido por liderRuimMeuMin (20 min);
     o dobro no 3º não aceite seguido em 1 h. Grupo 1/6 visto por mais de 10 min sem ninguém entrar: idem, 20 min. Nomes sem a tag ('[SA] Elentari' = 'Elentari').
     Líder escolhido por você (usuario) ou herdado nunca é ignorado. Estado: liderRuimMeu.<nome> = { ate, rec }, meuSozinho.<nome> = { desde, ult }. */
  const liderAbsoluto = l => { const n = semTag(l), gu = LS.get('grupoUsuario', null), h = LS.get('herdarGrupo', null); if (!n) return false;
    return (!!gu && semTag(gu.lider) === n && gu.nome === nomePersonagem() && Date.now() - gu.t < 12 * 36e5) || (!!h && semTag(h.lider) === n && Date.now() - h.t < 30 * 60e3); };
  const minRuimMeu = () => { const v = +(cfg.liderRuimMeuMin ?? 20); return v >= 0 ? v : 20; };
  const ignorarMeu = (l, recusa = false) => { const n = semTag(l); if (!ehMeu(n) || liderAbsoluto(l)) return 0; // devolve os minutos (0 = não é meu ou é absoluto)
    const agora = Date.now(), st = LS.get('liderRuimMeu', {}), r = st[n] || {}, rec = (r.rec || []).filter(t => agora - t < 36e5); if (recusa) rec.push(agora);
    const min = minRuimMeu() * (recusa && rec.length >= 3 ? 2 : 1); st[n] = { ate: Math.max(r.ate || 0, agora + min * 60e3), rec }; LS.set('liderRuimMeu', st); return min; };
  const meuIgnorado = l => !liderAbsoluto(l) && ((LS.get('liderRuimMeu', {})[semTag(l)]?.ate || 0) > Date.now() || LS.get('liderRuim', {})[l] > Date.now() - minRuimMeu() * 60e3);
  const meuAceitou = l => { const n = semTag(l); if (!ehMeu(n)) return; // entrou no grupo: zera a sequência de não aceites e o relógio do 1/6
    const st = LS.get('liderRuimMeu', {}), so = LS.get('meuSozinho', {}); if (st[n]) { delete st[n]; LS.set('liderRuimMeu', st); } if (so[n]) { delete so[n]; LS.set('meuSozinho', so); } };
  const observarMeuSozinho = x => { if (!x.meu || x.usuario || x.herdado || meuIgnorado(x.lider)) return; const n = semTag(x.lider), so = LS.get('meuSozinho', {}), agora = Date.now(), r = so[n];
    if (x.n > 1) { if (r) { delete so[n]; LS.set('meuSozinho', so); } return; }
    const desde = r && agora - r.ult < 15 * 60e3 ? r.desde : agora; // 15 min sem ver o card: recomeça
    if (agora - desde > 10 * 60e3) { delete so[n]; LS.set('meuSozinho', so); const min = ignorarMeu(x.lider); log(`grupo de ${x.lider} (meu personagem) está ${x.n}/${x.lim} há ${Math.round((agora - desde) / 60e3)} min sem ninguém entrar: não peço por ${min} min`); return; }
    so[n] = { desde, ult: agora }; LS.set('meuSozinho', so); };
  const escolherGrupo = (nivel, soAmigos, amplo) => {
    const lidos = qa('.hunt-lfg-card').map(infoCard); lidos.forEach(observarMeuSozinho); /* v8.6 R-v86-4 */ lidos.forEach(logPenalidade); // v8.7 R-v87-6
    const cards = lidos.filter(x => !soAmigos || x.amigo)
      .filter(x => !x.custo || x.meu || x.usuario || (cfg.custoMaxGrupo ?? 0) >= x.custo) // v5.9.23: não entra em grupo que cobra ('Costs: ON')
      .filter(x => x.meu || x.usuario || x.herdado || x.nivLider == null || x.nivLider >= nivel - (cfg.liderAbaixoMax ?? 10) - (amplo === 2 ? 10 : 0)) // v7.7: amplo 2 = busca de quem não caça sozinho (líder até 10 níveis mais baixo que o normal)
      .filter(x => amplo !== 2 || x.meu || x.usuario || !morreuEm(familiaDoMonstro(x.monstro))) // v7.7: busca ampla sem solo respeita a família evitada por mortes // v5.9.25: líder muito abaixo = grupo fraco (Deadly Arrow 31 para o Minamoto 52)
      .filter(x => x.meu || x.n >= 2 || !soloEvita(x.fam, x.dif, slug(x.monstro || ''))) // v5.9: grupo de 2 (o líder + eu) é caçada solo: sem elementais nem magos
      .filter(x => !x.offline)
      .filter(x => !x.fora && !x.soGuildaOutra) // v5.9.26: fora da faixa de nível do líder / grupo só de outra guilda: o jogo não deixa pedir
      .filter(x => x.usuario || x.fbMeu /* v8.2 R10: o suporte acompanha o mago mesmo com penalidade de XP */ || (x.pen || 0) <= (x.meu ? (cfg.penMaxMeu ?? 10) : (cfg.penMaxGrupo ?? 40)) + (amplo === 2 ? 20 : 0)) // v7.7: sem solo aceita até +20 pontos de penalidade (menos XP, mas em grupo) // v5.9.27: grupo de personagem seu também respeita a penalidade (ZERO 30 com a Elentari 71 = −40%) // v5.9.26: penalidade alta (ex.: ZERO 30 no grupo de um 87 = −60%)
      .filter(x => x.meu || amplo === 2 || !(LS.get('famFraca.' + nomePersonagem(), {})[familiaDoMonstro(x.monstro)] > Date.now() - 60 * 60e3)) // v7.7: sem solo, família fraca ainda vale mais que ficar parado // v5.8.22: família que rendeu pouco na última hora
      .filter(x => !semProtecao() || (x.amigo && x.n >= 3)) // v5.8.20: sem as virtudes, só grupo da guilda/amigo/meu com 3+
      .filter(x => !cfg.cacaFixa?.monstro || slug(x.monstro || '') === slug(cfg.cacaFixa.monstro))
      .filter(x => x.botao && x.n < x.lim
      && (x.amigo ? (cfg.amigosSemLimite || (x.rec != null && x.rec <= nivel + cfg.margemGrupo + 10)) : (x.rec != null && x.rec <= nivel + cfg.margemGrupo))
      && (x.meu || x.usuario || x.herdado || (x.missao && missoesPendentes()) || x.rec == null || x.rec >= nivel - (amplo ? 30 : x.n >= 3 ? (cfg.abaixoGrupo ?? 15) : (cfg.abaixoMax ?? 12))) /* v5.9.4: volta o piso de 15 abaixo para grupos 3+ (na v5.9.3 sem piso entrou em Skeleton fácil rec 15 com nível 31); a SAÍDA por fácil demais continua desligada */ // grupo fácil demais rende pouco (só seus personagens são exceção); busca ampla (v5.8.22) aceita até 30 abaixo
      && !(nivel < (cfg.nivelProtecao || 0) && x.dif && DIFS.indexOf(x.dif) > DIFS.indexOf(cfg.difMaxProtegido || 'medio')) // personagem novo: nada pesado
      && !(pedidos.get(x.lider) > Date.now() - (x.amigo ? 2 : 10) * 60e3)
      && (x.usuario || x.herdado || (x.meu ? !meuIgnorado(x.lider) /* v8.6 R-v86-4: era sempre aceito */ : !(LS.get('liderRuim', {})[x.lider] > Date.now() - (x.amigo ? 30 : 60) * 60e3))) // não aceitou / grupo parado: ignora por 1 h (guilda/amigo: 30 min, v5.9.3)
      && (x.meu || amplo || !rendeBaixo(familiaDoMonstro(x.monstro), false)));
    // prioriza: amigos/guilda; depois caçada de missão da guilda; depois mais perto do seu nível; depois mais gente
    cards.sort(ordemGrupos); // v5.8.10: mais gente primeiro (até 4): grupo cheio reduz muito o risco de morte
    return cards[0];
  };
  const bonusXP = () => { const t = qa('[class*=bonus]').map(e => e.innerText).find(x => /Bonus/i.test(x) && /\+\s*[\d.]+\s*%/.test(x)); const m = t && t.match(/\+\s*([\d.]+)\s*%/); return m ? +m[1] / 100 : 0; }; // v5.9.3: soma dos bônus de XP da barra do topo
  const checarRendimentoBaixo = async (nome) => {
      /* v5.8.22 RENDIMENTO BAIXO: 1 h abaixo de xpMinimoHora (15%/h) na mesma caçada -> evita essa família por 1 h e sai (do grupo de outro líder, ignorando-o 1 h) */
    if (cfg.xpMinimoHora !== 0 && !grupoDoUsuario() && cacando() && !noBoss && !janelaBoss() && nome && Date.now() - LS.get('t.rendBaixo.' + nome, 0) > 60 * 60e3) {
        const hh = LS.get('xp.hist', []).filter(x => x.nome === nome && Date.now() - x.ts < 70 * 60e3);
        const minT = hh.reduce((a, x) => a + (x.min || 0), 0), ganhoT = hh.reduce((a, x) => a + (x.ganho || 0), 0), famU = hh.length ? hh[hh.length - 1].fam : null;
        const limiar = (cfg.xpMinimoHora ?? 15) * Math.min(1, 30 / Math.max(1, nivelPersonagem() || 30)); // v5.9.3: % de nível por hora cai com o nível (nível 50: 15 -> 9)
        const famMissao = new Set(criaturasMissao().map(c => familiaDoMonstro(c)).filter(Boolean)); // v5.9.18: missão sempre primeiro: caçada da missão não sai por rendimento baixo
        if (minT >= 55 && hh.every(x => x.fam === famU) && !famMissao.has(famU) && ganhoT / minT * 60 / (1 + bonusXP()) < limiar) { // v5.9.3: sem o bônus de XP ativo
          LS.set('t.rendBaixo.' + nome, Date.now());
          const ff = LS.get('famFraca.' + nome, {}); if (famU) { ff[famU] = Date.now(); LS.set('famFraca.' + nome, ff); }
          const ld = liderAtual(), lider = souLider();
          log(`rendimento baixo: ${nome} em ${famU || '?'} a ${(ganhoT / minT * 60).toFixed(0)}%/h por ${minT} min: trocando de caçada${ld && !lider ? ` (saindo do grupo de ${ld}, ignorado por 1 h)` : ''}`);
          await sairDaCacaEsperar();
          if (emGrupo() && !lider) { if (ld && !ehMeu(ld)) { const lr = LS.get('liderRuim', {}); lr[ld] = Date.now(); LS.set('liderRuim', lr); } await sairDoGrupo('rendimento baixo'); }
          LS.set('ultimoGrupo', {}); falhas = 0; ociosoDesde = Date.now() - 20e3; return true;
        }
      }
    return false;
  };
  /* v6.1: escolhido por você > herdado > MAIOR XP ESPERADO (com penalidade e medição; meus +25%, guilda/amigo +10%) > meus > amigo forte > 3+ > mais gente > mais difícil */
  const pesoGrupo = x => x.meu ? (cfg.bonusMeu ?? 1.25) : x.amigo ? (cfg.bonusGuilda ?? 1.1) : 1; // v6.1
  const ordemGrupos = (a, b) => cfg.prioridadeXP === false
    ? (!!b.fbMeu - !!a.fbMeu) || (b.meu - a.meu) || (b.amigo - a.amigo) || (b.missao - a.missao) || (Math.min(b.n, 4) - Math.min(a.n, 4)) || ((b.rec ?? 0) - (a.rec ?? 0)) || b.n - a.n
    : (!!b.usuario - !!a.usuario) || (!!b.herdado - !!a.herdado) || (!!b.fbMeu - !!a.fbMeu) /* v8.2 R10 */ || (missoesPendentes() ? (b.missao - a.missao) : 0) || (faixaXP(b.xph * pesoGrupo(b)) - faixaXP(a.xph * pesoGrupo(a))) || (b.meu - a.meu) || (!!b.forteAmigo - !!a.forteAmigo) || ((b.n >= 3) - (a.n >= 3)) || (b.missao - a.missao) || (b.amigo - a.amigo) || (Math.min(b.n, 4) - Math.min(a.n, 4)) || ((b.rec ?? 0) - (a.rec ?? 0)) || b.n - a.n; // v5.9.3: guilda/amigo = bônus no XP esperado (v5.9.26: +10%), não prioridade absoluta
  /* v5.8.22: a lista de grupos públicos tem páginas (8 por vez). Percorre todas, escolhe o melhor e volta à página dele. */
  const pagBtns = () => [...(q('[data-hunt-lfg-paginas]')?.querySelectorAll('button') || [])];
  const irPrimeiraPagina = async () => { for (let i = 0; i < 20; i++) { const b = pagBtns()[0]; if (!b || b.disabled) return; b.click(); await sleep(250); } };
  const proximaPagina = async () => { const bs = pagBtns(), b = bs[bs.length - 1]; if (!b || b.disabled || bs.length < 2) return false; b.click(); await sleep(350); return true; };
  const acharCard = async lider => {
    const achar = () => qa('.hunt-lfg-card').find(c => c.querySelector('.hunt-lfg-card-head strong')?.innerText.trim() === lider);
    if (achar()) return achar();
    if (q('[data-hunt-lfg-voltar]') || q('.hunt-lfg-criatura')) { // v5.9.14: lista por criatura: procura em cada uma
      await voltarCriaturas(); for (const cr of qa('.hunt-lfg-criatura[data-lfg-criatura]').map(b => b.dataset.lfgCriatura)) {
        q(`.hunt-lfg-criatura[data-lfg-criatura="${cr}"]`)?.click(); await aguardarCards();
        const c = achar(); if (c) return c; await voltarCriaturas(); }
      return null; }
    if (!q('[data-hunt-lfg-paginas]')) return null;
    await irPrimeiraPagina();
    for (let pg = 0; pg < 15; pg++) { const c = achar(); if (c) return c; if (!(await proximaPagina())) break; }
    return null;
  };
  /* v5.9.14 (jogo 04/12 16h): a lista pública agora é por criatura (.hunt-lfg-criatura[data-lfg-criatura] -> cards; '‹ Creatures' volta).
     Percorre cada criatura, guarda o melhor grupo de cada uma, ordena tudo e volta na criatura do vencedor para clicar. Sem a lista por criatura: layout antigo. */
  const voltarCriaturas = async () => { const b = q('[data-hunt-lfg-voltar]'); if (b) { b.click(); await sleep(500); } };
  /* v5.9.14: todos os cards públicos (todas as criaturas): { lider, vagas, temBotao } */
  const todosOsCards = async () => { const ler = () => qa('.hunt-lfg-card').map(c => ({ lider: c.querySelector('.hunt-lfg-card-head strong')?.innerText.trim(), vagas: (c.querySelector('.hunt-lfg-vagas')?.innerText || '0/6').split('/').map(Number), temBotao: [...c.querySelectorAll('button')].some(b => !b.disabled) }));
    await voltarCriaturas(); const crs = qa('.hunt-lfg-criatura[data-lfg-criatura]').map(b => b.dataset.lfgCriatura); if (!crs.length) return ler();
    const out = []; for (const cr of crs) { q(`.hunt-lfg-criatura[data-lfg-criatura="${cr}"]`)?.click(); await aguardarCards(); out.push(...ler()); await voltarCriaturas(); } return out; };
  const escolherGrupoTodas = async (nivel, soAmigos, amplo) => {
    await voltarCriaturas();
    const crs = qa('.hunt-lfg-criatura[data-lfg-criatura]').map(b => b.dataset.lfgCriatura);
    if (!crs.length) return escolherGrupoPaginas(nivel, soAmigos, amplo);
    const cands = [];
    for (const cr of crs) {
      const b = q(`.hunt-lfg-criatura[data-lfg-criatura="${cr}"]`); if (!b) continue;
      b.click(); await aguardarCards();
      const a = await escolherGrupoPaginas(nivel, soAmigos, amplo); if (a) cands.push({ ...a, criatura: cr });
      await voltarCriaturas();
    }
    cands.sort(ordemGrupos); const best = cands[0]; if (!best) return null;
    q(`.hunt-lfg-criatura[data-lfg-criatura="${best.criatura}"]`)?.click(); await aguardarCards();
    const card = await acharCard(best.lider); best.botao = card ? [...card.querySelectorAll('button')].find(x => !x.disabled) : null;
    return best.botao ? best : null;
  };
  const escolherGrupoPaginas = async (nivel, soAmigos, amplo) => {
    await soAtivas(); // v6.6
    if (!q('[data-hunt-lfg-paginas]')) return escolherGrupo(nivel, soAmigos, amplo);
    await irPrimeiraPagina();
    const cands = [];
    for (let pg = 0; pg < 15; pg++) { const a = escolherGrupo(nivel, soAmigos, amplo); if (a) cands.push({ ...a, pagina: pg }); if (!(await proximaPagina())) break; }
    cands.sort(ordemGrupos); const best = cands[0]; if (!best) return null;
    const card = await acharCard(best.lider); best.botao = card ? [...card.querySelectorAll('button')].find(b => !b.disabled) : null;
    return best.botao ? best : null;
  };

  /* v5.9: lê o XP/h das sessões no "?" de cada card (aba de monstros aberta, fora de caçada). No máximo 1 vez por hora por personagem. */
  const numK = t => { const m = String(t || '').match(/([\d.,]+)\s*([KkMm]?)/); if (!m) return null; const v = parseFloat(m[1].replace(/,/g, '')); return isNaN(v) ? null : Math.round(v * (/k/i.test(m[2]) ? 1e3 : /m/i.test(m[2]) ? 1e6 : 1)); };
  const lerTipSessoes = t => { const out = {}; const sec = String(t).split(/SESSIONS|SESSÕES/i)[1] || ''; for (const lin of sec.split('\n')) { const m = lin.match(/^\s*(Solo|Party|Grupo)\b(.*)$/i); if (!m) continue; const xs = [...m[2].matchAll(/([\d.,]+\s*[KkMm]?)\s*XP\/h/gi)].map(x => numK(x[1])); out[/solo/i.test(m[1]) ? 'solo' : 'party'] = { ult: xs[0] ?? null, rec: xs[1] ?? null }; } return out; };
  // "Group creatures": Rat / Giant Rat / from Médio / Alligator / from Difícil -> [{nome, dif}]
  const lerTipCriaturas = t => { const sec = (String(t).split(/Group creatures|Criaturas do grupo/i)[1] || '').split(/SESSIONS|SESSÕES/i)[0]; const out = [];
    for (const l of sec.split('\n').map(x => x.trim()).filter(Boolean)) { const m = l.match(/^(?:from|a partir de)\s+(.+)$/i); if (m) { if (out.length) out[out.length - 1].dif = difDeTexto(m[1]) || 'trivial'; } else out.push({ nome: l, dif: 'trivial' }); } return out; };
  const coletarSessoes = async (forcar) => {
    const nome = nomePersonagem(); if (!nome || cfg.lerSessoes === false || cacando()) return false;
    const atual = LS.get('sessoesMob.' + nome, null); if (!forcar && atual && Date.now() - atual.ts < 60 * 60e3) return false;
    const btns = qa('.hunt-mob-tip-btn'); if (btns.length < 5) return false;
    const dados = {}, mobs = LS.get('mobsCard', {});
    for (const b of btns) {
      const a = b.closest('.hunt-mob-tip-anchor'), card = a?.querySelector('.hunt-card[data-monstro]')?.dataset.monstro; if (!card) continue;
      if (!b.classList.contains('is-on')) b.click();
      let t = ''; for (let i = 0; i < 10 && !/SESSIONS|SESSÕES/i.test(t); i++) { await sleep(80); const id = a.getAttribute('aria-describedby'); t = (id && document.getElementById(id)?.innerText) || ''; }
      if (b.classList.contains('is-on')) b.click();
      if (t) { dados[card] = lerTipSessoes(t); const gc = lerTipCriaturas(t); if (gc.length) mobs[card] = gc; }
    }
    if (q('[data-hunt-escolhido]')) { q('[data-passo-trocar="1"]')?.click(); await sleep(400); }
    LS.set('mobsCard', mobs);
    LS.set('sessoesMob.' + nome, { ts: Date.now(), dados: Object.keys(dados).length >= 5 ? dados : (atual?.dados || {}) });
    const med = Object.values(dados).filter(d => d.party?.ult || d.solo?.ult).length;
    log(`sessões de XP lidas no "?": ${Object.keys(dados).length} caçadas, ${med} com medição`);
    return true;
  };
  /* v5.9.26: diálogo de grupo público: custos e 'só guilda' desligados; faixa mínima = nível - faixaMinAbaixo (a máxima fica no padrão do jogo, que evita a penalidade do próprio líder) */
  const ajustarConfirmPublica = async nivel => {
    const dlg = q('.hunt-lfg-confirm-publica'); if (!dlg) return null;
    const ligar = async (b, on) => { if (b && !b.disabled && (b.getAttribute('aria-checked') === 'true') !== on) { b.click(); await sleep(250); } };
    for (const cel of dlg.querySelectorAll('.hunt-lfg-confirm-cel')) { if (cel.querySelector('[data-party-faixa]')) continue; const t = cel.innerText || '';
      if (/cost|custo/i.test(t) && !((cfg.custoMaxGrupo ?? 0) > 0)) await ligar(cel.querySelector('button[role=switch]'), false);
      else if (/guild|guilda/i.test(t)) await ligar(cel.querySelector('button[role=switch]'), false); }
    const ab = cfg.faixaMinAbaixo ?? 25, inp = () => dlg.querySelector('[data-party-faixa-min]');
    if (ab > 0 && inp() && nivel - ab > 1) { await ligar(inp().closest('.party-faixa-linha')?.querySelector('button[role=switch]'), true);
      const i = inp(); if (i && !i.disabled) { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(i, String(nivel - ab)); i.dispatchEvent(new Event('input', { bubbles: true })); i.dispatchEvent(new Event('change', { bubbles: true })); await sleep(250); } }
    const mn = inp(), mx = dlg.querySelector('[data-party-faixa-max]');
    return { min: mn && !mn.disabled ? mn.value : null, max: mx && !mx.disabled ? mx.value : null };
  };
  /* v7.1 CAÇADA PRÓPRIA INÚTIL (12/12: Stornhad nv 80 reabria ratman/fácil rec 35 a 0,0%/h a cada 15 min). Olha o que o personagem mediu nessa família em grupo de até 2 (24 h, trechos de 10+ min):
     o último trecho ~0%/h, ou rec 30+ abaixo do nível com os 2 últimos abaixo de 1%/h = inútil. A família vai para famFraca (1 h, o mesmo do rendimento baixo) e melhorCaca dá a próxima;
     se a que sobrar for a do piso (a mais fácil da tabela, que ignora famFraca), não abre nada e o ciclo segue procurando grupo público. Caçada fixa (cacaFixa) não é tocada. */
  const cacaInutil = (alvo, nivel) => {
    if (!alvo || alvo.fixa || !alvo.fam) return null; const nome = nomePersonagem();
    const hs = LS.get('xp.hist', []).filter(h => h.nome === nome && h.fam === alvo.fam && (h.grupo || 1) <= 2 && (h.min || 0) >= 10 && Date.now() - h.ts < 24 * 36e5); if (!hs.length) return null;
    const ph = h => h.ganho / h.min * 60, ult = ph(hs[hs.length - 1]);
    if (ult < 0.1) return `rendeu ${ult.toFixed(1)}%/h da última vez`;
    if (alvo.rec != null && nivel && alvo.rec < nivel - 30 && hs.length >= 2 && hs.slice(-2).every(h => ph(h) < 1)) return `rec ${alvo.rec} muito abaixo do nível ${nivel} e as 2 últimas abaixo de 1%/h`;
    return null;
  };
  /* v7.3 DISJUNTOR DE GRUPO PRÓPRIO PARADO (MagoMerDin, 12 ciclos de 'abriu grupo público: lizardman / facil' → 5 min → 'grupo parado', sem XP).
     1ª falha: registra o começo do texto da janela da caçada (diagnóstico). 3 seguidas do mesmo personagem: ALERTA, família evitada 1 h (famFraca), passa a vez
     e, por 30 min, esse personagem só procura grupos de outros (não abre o próprio). O contador zera com uma caçada que ganhe XP ou em grupo que dure 10+ min. */
  const semTag = x => String(x || '').replace(/^\[[^\]]*\]\s*/, '').replace(/★/g, '').trim();
  const grupoProprioParado = ld => { const nm = nomePersonagem(); if (!nm) return false; if (ld && semTag(ld) === nm) return true; if (cardsGrupo().length) return false;
    const ab = LS.get('proprioAberto.' + nm, 0); return Date.now() - ab < 30 * 60e3 && ab > (LS.get('ultimoGrupo', {}).t || 0); }; // janela do grupo fechada: o último passo do script foi abrir o próprio
  const textoJanelaCaca = () => { try { const j = q('.hunt-gump') || q('[data-hunt-abas]')?.closest('.gump-frame') || q('[data-hunt-abas]') || q('.hunt-stop')?.closest('.gump-frame');
    return (j ? (j.innerText || j.textContent || '') : '').replace(/\s+/g, ' ').trim().slice(0, 300) || '(janela da caçada fechada)'; } catch { return '(erro ao ler a janela)'; } };
  const semProprio = (nome = nomePersonagem()) => LS.get('semProprio.' + nome, 0) > Date.now();
  /* v7.7 SEM SOLO (17/12: Stornhad, mago 95, abriu drake/fácil sozinho 2x e morreu 2x em 20 min, ~40 mil gp de virtudes por morte).
     Personagem em cfg.semSolo (ou com o disjuntor de solo ligado) nunca abre caçada própria nem fica caçando com 1 pessoa; sem grupo adequado procura numa faixa mais ampla,
     passa a vez a outro personagem livre com energia ou espera na cidade, reavaliando a cada 2 min. Caçada/grupo escolhido por você (grupoUsuario, 'manual', herança) não é mexido. */
  const naListaSemSolo = nome => !!nome && (Array.isArray(cfg.semSolo) ? cfg.semSolo : []).some(n => String(n).trim().toLowerCase() === String(nome).trim().toLowerCase());
  const disjSoloAte = nome => +LS.get('disjSolo.' + nome, 0) || 0;
  const soloProibido = (nome = nomePersonagem()) => !!nome && (naListaSemSolo(nome) || disjSoloAte(nome) > Date.now() || perfilSemSolo(nome)); // v8.1 R4: + perfil (mago/arqueiro) com as regras ligadas
  const motivoSemSolo = nome => naListaSemSolo(nome) ? '' : disjSoloAte(nome) > Date.now() ? ` (disjuntor de solo até ${new Date(disjSoloAte(nome)).toLocaleTimeString('pt-BR').slice(0, 5)})` : perfilSemSolo(nome) ? ` (perfil ${perfilDe(nome).papel}: sem caçada própria)` : '';
  /* ===== v8.1 REGRAS DE CAÇADA PRÓPRIA (R2 veto, R3 aprendizado por morte, R4 perfis, R5 pausa pós-morte, R6 modo observação) =====
     Valem SÓ para caçada própria aberta pelo script (abrirGrupoProprio / melhorCaca). Não mexem em: grupo de outros players, grupo/caçada escolhido por você, caçada fixa (cfg.cacaFixa), boss.
     Modo observação (padrão na v8.1): nada muda no jogo; só registra '[obs] teria vetado ...' / '[obs] teria esperado ...' (1x/10 min por motivo). */
  const regrasAgem = () => cfg.modoObservacao === false;
  const logObs = (chave, msg) => { const k = 't.obs.' + chave; if (Date.now() - LS.get(k, 0) < 10 * 60e3) return; LS.set(k, Date.now()); log(msg); };
  const VETO_GRUPOS = { dragoes: ['drake', 'dragon', 'wyrm', 'wyvern'], lancadores: ['mage', 'lich', 'daemon', 'shaman', 'necromancer', 'sorcerer', 'wizard', 'spectre'], gargoyles: ['gargoyle'] };
  const grupoDoTermo = t => Object.keys(VETO_GRUPOS).find(g => VETO_GRUPOS[g].includes(t)) || t;
  const vetoCfg = () => { const v = cfg.vetoCacadaPropria; if (v === false) return { ativo: false, familias: [] }; const o = { ...DEFAULTS.vetoCacadaPropria, ...(v && typeof v === 'object' ? v : {}) }; if (v === true) o.ativo = true; return o; };
  /* lista de termos {termo, grupo}: cfg.vetoCacadaPropria.familias (lista de termos ou objeto grupo -> termos) + extras do perfil do personagem */
  const termosVeto = nome => { const f = vetoCfg().familias, out = [];
    if (Array.isArray(f)) for (const t of f) { const x = String(t || '').trim().toLowerCase(); if (x) out.push({ termo: x, grupo: grupoDoTermo(x) }); }
    else if (f && typeof f === 'object') for (const [g, ts] of Object.entries(f)) for (const t of (Array.isArray(ts) ? ts : [ts])) { const x = String(t || '').trim().toLowerCase(); if (x) out.push({ termo: x, grupo: g }); }
    if (cfg.perfisAtivo !== false) for (const t of (perfilDe(nome).veto || [])) { const x = String(t || '').trim().toLowerCase(); if (x) out.push({ termo: x, grupo: 'perfil' }); }
    return out; };
  const casaTermo = (textos, termos) => { for (const tx of textos) { const l = String(tx || '').toLowerCase(); if (!l) continue; const h = termos.find(t => l.includes(t.termo)); if (h) return { ...h, texto: String(tx).trim() }; } return null; };
  /* R3: famílias vetadas por morte em caçada própria (por personagem, 12 h) */
  const vetoFamDe = nome => { const v = LS.get('vetoFam.' + nome, {}) || {}, agora = Date.now(); return Object.keys(v).filter(f => v[f] > agora); };
  /* textos da caçada candidata: família, card, texto do card na lista ('Drake ★ Destard') e criaturas que nascem até a dificuldade (lidas no '?': mobsCard) */
  const textosCaca = (fam, card, dif) => { const el = card ? document.querySelector(`.hunt-card[data-monstro="${card}"]`) : null, di = DIFS.indexOf(dif || 'trivial');
    const mobs = ((card && LS.get('mobsCard', {})[card]) || []).filter(c => DIFS.indexOf(c.dif) <= (di < 0 ? 0 : di)).map(c => c.nome);
    return [fam, card, el ? (el.innerText || el.textContent || '').replace(/\s+/g, ' ') : '', ...mobs]; };
  /* motivo do veto (R2 + R3) de uma caçada própria candidata; null = permitida. Não olha se as regras estão agindo (quem chama decide). */
  const motivoVeto = (fam, card, dif, nome = nomePersonagem()) => {
    const vc = vetoCfg();
    if (vc.ativo !== false) { const h = casaTermo(textosCaca(fam, card, dif), termosVeto(nome)); if (h) return { chave: 'veto.' + h.grupo, grupo: h.grupo, termo: h.termo, msg: `${card || fam} (família ${h.grupo}: ${h.termo})` }; }
    if (cfg.vetoAprendeMorte !== false) { const lf = vetoFamDe(nome).find(f => f === String(fam || '').toLowerCase() || textosCaca(fam, card, dif).some(t => String(t || '').toLowerCase().includes(String(f).toLowerCase()))); if (lf) return { chave: 'vetoAprendido.' + lf, grupo: 'aprendido', termo: lf, msg: `${card || fam} (família ${lf}: morte em caçada própria nas últimas 12 h)` }; }
    const vs = (LS.get('vetoSpawn.' + nome, {}) || {})[card]; if (vs && vs.ate > Date.now() && DIFS.indexOf(dif) >= vs.di && vc.ativo !== false) return { chave: 'veto.' + vs.grupo, grupo: vs.grupo, termo: vs.termo, msg: `${card} (família ${vs.grupo}: ${vs.termo} nasce na caçada)` };
    return null; };
  /* v8.4 D2: VETO FIXO da caçada própria = os grupos fixos de VETO_GRUPOS (dragões, lançadores, gargoyles), independentes do modo observação e da lista editável
     cfg.vetoCacadaPropria.familias (só cfg.vetoCacadaPropria.ativo = false desliga). Também vale uma marca de spawn (vetoSpawn) desses grupos. null = permitida. */
  const GRUPOS_VETO_FIXO = ['dragoes', 'lancadores', 'gargoyles'];
  const termosVetoFixo = () => GRUPOS_VETO_FIXO.flatMap(g => VETO_GRUPOS[g].map(t => ({ termo: t, grupo: g })));
  const vetoFixo = (fam, card, dif, nome = nomePersonagem()) => {
    if (vetoCfg().ativo === false) return null;
    const h = casaTermo(textosCaca(fam, card, dif), termosVetoFixo()); if (h) return { chave: 'veto.' + h.grupo, grupo: h.grupo, termo: h.termo, fixo: true, msg: `${card || fam} (família ${h.grupo}: ${h.termo})` };
    const vs = (LS.get('vetoSpawn.' + nome, {}) || {})[card]; if (vs && vs.ate > Date.now() && DIFS.indexOf(dif) >= vs.di && GRUPOS_VETO_FIXO.includes(vs.grupo)) return { chave: 'veto.' + vs.grupo, grupo: vs.grupo, termo: vs.termo, fixo: true, msg: `${card} (família ${vs.grupo}: ${vs.termo} nasce na caçada)` };
    return null; };
  /* R4 PERFIS: cfg.perfis[nome] ou inferido pela classe (personagem atual ou LS chars). Sem classe conhecida = sem regra de perfil. */
  const classeDe = nome => { const c = (nome === nomePersonagem() ? classeAtual() : '') || ((LS.get('chars', []) || []).find(x => x && x.nome === nome) || {}).classe || ''; return String(c).toLowerCase(); };
  const perfilDe = nome => { const p = (cfg.perfis && typeof cfg.perfis === 'object' && cfg.perfis[nome]) || {}, cl = classeDe(nome);
    const papel = p.papel || (/mage|mago/.test(cl) ? 'mago' : /ranger|archer|arqueiro/.test(cl) ? 'arqueiro' : /warrior|guerreir|tank/.test(cl) ? 'tank' : null);
    const podeSolo = typeof p.podeSolo === 'boolean' ? p.podeSolo : papel ? !['mago', 'arqueiro', 'boss'].includes(papel) : true;
    return { papel, podeSolo, veto: Array.isArray(p.veto) ? p.veto : [], aceitaGrupoDesconhecido: p.aceitaGrupoDesconhecido !== false, configurado: !!cfg.perfis?.[nome] }; };
  const perfilSemSoloBase = nome => !!nome && cfg.perfisAtivo !== false && !perfilDe(nome).podeSolo;
  const perfilSemSolo = nome => regrasAgem() && perfilSemSoloBase(nome); // só age com o modo observação desligado
  /* guerreiro (tank) sozinho ou em grupo < 3: caçada própria só com recomendado <= nível - 5 */
  const tetoPerfil = (nivel, nome = nomePersonagem()) => cfg.perfisAtivo !== false && perfilDe(nome).papel === 'tank' && tamanhoGrupo() < 3 ? nivel - 5 : Infinity;
  /* R5: pausa pós-morte (não soma com a pausa de 2 min existente: as duas contam da mesma morte) */
  const pausaPosMorteRestante = nome => { const min = +cfg.pausaPosMorteMin || 0; if (min <= 0) return 0; const t = +LS.get('t.ultimaMorte.' + nome, 0) || 0; return Math.max(0, t + min * 60e3 - Date.now()); };
  /* R2 (b): criaturas que nascem, lidas na janela da caçada escolhida ('Troll ×1 Ogre ×3 Cyclops ×3') */
  const janelaCacaEl = () => q('.hunt-gump') || q('[data-hunt-abas]')?.closest('.gump-frame') || q('[data-hunt-abas]') || null;
  const lerSpawnJanela = () => { const j = janelaCacaEl(); if (!j) return null; const t = (j.innerText || j.textContent || '').replace(/\s+/g, ' ');
    const out = [...t.matchAll(/([A-Z][A-Za-z'-]*(?: [A-Z][A-Za-z'-]*){0,3})\s*[×xX]\s?(\d+)/g)].map(m => m[1].trim()).filter(n => !/^(XP|Level)$/i.test(n)); return out.length ? [...new Set(out)] : null; };
  /* antes de abrir a caçada própria: R5, R4 e R2/R3 na melhor candidata. Agindo: bloqueia/filtra e registra; observando: só '[obs] ...'. true = pode seguir */
  const regrasAntesDeAbrir = async (nivel, comGrupo) => {
    const nome = nomePersonagem(); if (!nome || cfg.cacaFixa?.monstro || cacaSoloDoUsuario(nome) || noBoss) return true; // caçada fixa / escolhida por você / boss: absolutos
    const agir = regrasAgem();
    { const r = pausaPosMorteRestante(nome); if (r > 0) { const msg = `${nome} morreu há ${Math.max(0, Math.round((Date.now() - LS.get('t.ultimaMorte.' + nome, 0)) / 60e3))} min: sem nova caçada própria por ${+cfg.pausaPosMorteMin} min`;
      if (agir) { logObs('pausaMorte.' + nome, `pausa pós-morte: ${msg}`); return false; } logObs('obsPausa.' + nome, `[obs] teria esperado: ${msg}`); } }
    if (!agir && perfilSemSoloBase(nome) && !comGrupo) logObs('obsPerfil.' + nome, `[obs] teria esperado: ${nome} (perfil ${perfilDe(nome).papel}) não abre caçada própria; procuraria grupo, passaria a vez ou esperaria`);
    if (!agir && perfilSemSoloBase(nome) && !comGrupo) { const fb = avaliarFallback(nivel, nome); if (fb.alvo) logObs('obsFallback.' + nome, `[obs] teria aberto Terathan easy (fallback): ${nome}, ${fbRotulo(fb.alvo)} / ${fb.alvo.dif} (rec ${fb.alvo.rec}); mantenho o fluxo antigo`); } // v8.2 R10
    const livre = melhorCaca(nivel, true); // o que seria escolhido sem as regras novas
    if (livre && !livre.fixa) {
      const vf = vetoFixo(livre.fam, livre.card, livre.dif, nome); // v8.4 D2: o veto fixo age sempre
      const v = vf || motivoVeto(livre.fam, livre.card, livre.dif, nome), tp = tetoPerfil(nivel, nome), acimaTeto = livre.rec != null && livre.rec > tp;
      if (v) { if (agir || vf) logObs(v.chave, `veto: não abro caçada própria de ${v.msg}`); else logObs('obs.' + v.chave, `[obs] teria vetado ${v.msg}: não abriria caçada própria`); }
      if (acimaTeto) { const m = `${livre.card}/${livre.dif} (rec ${livre.rec} > nível ${nivel} - 5; ${nome} tank com grupo < 3)`; if (agir) logObs('perfilTeto.' + nome, `perfil: não abro caçada própria ${m}`); else logObs('obsTeto.' + nome, `[obs] teria vetado ${m}`); }
      if (((agir && (v || acimaTeto)) || vf) && !melhorCaca(nivel)) { logObs('vetoSemOpcao.' + nome, `veto: nenhuma caçada própria permitida para ${nome} no nível ${nivel}`); falhas = 0; if (agir) await semGrupoSemSolo(nome); return false; } // v8.4 D2: só o veto fixo (modo observação) = não abre e volta a procurar grupo, sem passar a vez
    }
    return true; };

  /* caçada própria/sozinha que VOCÊ escolheu: pausou, abriu e retomou (grupoUsuario com proprio), 'caçada aberta à mão' ou grupo seu herdado */
  const cacaSoloDoUsuario = (nome = nomePersonagem()) => { if (!nome) return false; const gu = LS.get('grupoUsuario', null), man = LS.get('manual', {}) || {}, h = LS.get('herdarGrupo', null);
    return (!!gu && gu.nome === nome && Date.now() - gu.t < 12 * 36e5 && (gu.proprio || grupoDoUsuario())) || (man.nome === nome && Date.now() < (man.ate || 0)) || (!!h && h.usuario && Date.now() - h.t < 30 * 60e3 && emGrupo() && semTag(liderAtual()) === semTag(h.lider)); }; // v8.4 G2
  /* caçando sozinho (ou líder de grupo de 1) com o solo proibido: sai da caçada e do grupo e deixa o ciclo procurar grupo */
  const semSoloNaCaca = async nome => {
    const sozinho = () => !(tamanhoGrupo() > 1 || (emGrupo() && !souLider()));
    if (!nome || !cacando() || !soloProibido(nome) || cacaSoloDoUsuario(nome) || noBoss || !sozinho()) return false;
    if (fbEsperandoSuporte(nome)) return false; /* v8.2 R10: caçada de fallback (Terathan easy) aberta há menos de esperaSuporteMin: fica sozinho esperando o suporte */
    if (!q('.party-slot-card')) { try { await abrirGrupo(); } catch (e) { if (estaPausado() || encerrado) throw e; } if (!sozinho()) return false; } // janela do grupo fechada: confere antes de sair
    { const cs = LS.get('cacaDoScript', {}); /* v8.2 R10: fim da espera do suporte na caçada de fallback */
      log(`${nome} não caça sozinho${motivoSemSolo(nome)}: caçada com ${Math.max(1, tamanhoGrupo())} pessoa: saindo para procurar grupo${cs.fallback && cs.nome === nome ? ` (fallback Terathan: ninguém entrou em ${+fbCfg().esperaSuporteMin || 0} min)` : ''}`); }
    falhas = 0; LS.set('semSoloProx.' + nome, 0); await sairDaCacaEsperar(); if (emGrupo() && !grupoDoUsuario()) await sairDoGrupo('não caça sozinho'); return true;
  };
  /* sem grupo adequado e solo proibido: passa a vez a outro personagem livre com energia; sem outro, espera na cidade (log 1x/10 min, ALERTA 1x/h) */
  const semGrupoSemSolo = async nome => {
    const agora = Date.now(); LS.set('semSoloProx.' + nome, agora + 2 * 60e3); LS.set('semGrupoEspera.' + nome, agora); marcarParada('sem grupo (não caça sozinho)');
    const outros = outrosDisponiveis(nome);
    if (cfg.trocarPersonagem !== false && outros.length && LS.get('chars', []).length > 1 && !janelaBoss() && !pertoDoBossTp() && agora - LS.get('ultimaTroca', 0) > (cfg.intervaloTroca || 3) * 60e3) {
      log(`sem grupo: ${nome} não caça sozinho${motivoSemSolo(nome)}; passo a vez a outro personagem (${outros.map(c => c.nome).join(', ')})`);
      LS.set('escolher', true); LS.set('ultimaTroca', agora); try { if (cacando()) await sairDaCacaEsperar(); } catch (e) { if (estaPausado() || encerrado) throw e; } await sairDoPersonagem(); return 'troca';
    }
    const alerta = agora - LS.get('t.alertaSemSolo.' + nome, 0) > 60 * 60e3;
    if (alerta || agora - LS.get('t.logSemSolo.' + nome, 0) > 10 * 60e3) { LS.set('t.logSemSolo.' + nome, agora); if (alerta) LS.set('t.alertaSemSolo.' + nome, agora);
      log(`${alerta ? 'ALERTA: ' : ''}sem grupo: ${nome} não caça sozinho${motivoSemSolo(nome)}; aguardando${outros.length ? ' (troca de personagem em ' + (cfg.intervaloTroca || 3) + ' min)' : ' (nenhum outro personagem com energia)'}; reavalio a cada 2 min`); }
    badge(`sem grupo: ${nome} não caça sozinho; aguardando`); return 'espera';
  };
  /* ===== v8.2 FALLBACK 'TERATHAN EASY' (R10) =====
     Pedido do usuário (20/12): sem hunt boa, mago/arqueiro que não caça sozinho pode abrir uma Terathan easy (aguenta sozinho, melhor ainda com ZeMarreta/ZERO junto).
     No ponto do 'nenhum grupo público adequado' (antes do semGrupoSemSolo), abre caçada própria PÚBLICA só da família Terathan na dificuldade easy, se: personagem elegível
     (papel/nome em cfg.fallbackTerathan.personagens), sem veto (R2 lista, R3 aprendido por morte, R2 b spawn já visto), rec <= nível + margemNivel (também a ficha do jogo, se lida),
     fora da pausa pós-morte (R5), do disjuntor de solo (v7.7), do disjuntor de grupo próprio (v7.3) e da família evitada por mortes (v7.5). Na janela, ANTES de confirmar, criatura
     vetada nascendo = não abre (marca por 12 h como o R2 b) e segue o fluxo antigo. Modo observação: só '[obs] teria aberto Terathan easy (fallback)'. */
  const fbCfg = () => { const v = cfg.fallbackTerathan; if (v === false) return { ...DEFAULTS.fallbackTerathan, ativo: false }; const o = { ...DEFAULTS.fallbackTerathan, ...(v && typeof v === 'object' ? v : {}) }; if (v === true) o.ativo = true; return o; };
  const fbDif = () => { const d = String(fbCfg().dif || 'easy'); return DIFS.includes(d) ? d : (difDeTexto(d) || 'facil'); };
  const fbElegivel = nome => { const l = (Array.isArray(fbCfg().personagens) ? fbCfg().personagens : []).map(x => String(x).trim().toLowerCase()), p = perfilDe(nome).papel;
    return !!nome && (l.includes(String(nome).trim().toLowerCase()) || (!!p && l.includes(p))); };
  const fbEhSuporte = (nome = nomePersonagem()) => !!nome && (Array.isArray(fbCfg().suporte) ? fbCfg().suporte : []).some(n => String(n).trim().toLowerCase() === String(nome).trim().toLowerCase());
  /* grupo público (card da lista) que parece fallback de um personagem meu: líder meu (não eu), sozinho, Terathan na dificuldade do fallback, líder mago/arqueiro (ou classe não lida) */
  const fbGrupoDoMeu = x => { const c = fbCfg(), fm = String(c.familia || 'terathan').toLowerCase(); if (c.ativo === false || !x || !x.lider || semTag(x.lider) === nomePersonagem() || !ehMeu(x.lider) || (x.n || 0) > 1) return false;
    if (!(String(x.fam || '').toLowerCase().includes(fm) || String(x.monstro || '').toLowerCase().includes(fm))) return false; if (x.dif && x.dif !== fbDif()) return false;
    const cl = String(x.classeLider || '').toLowerCase(); return !cl || /mage|mago|ranger|archer|arqueiro/.test(cl); };
  /* avaliação (sem efeito no jogo): { alvo, motivo } */
  const avaliarFallback = (nivel, nome = nomePersonagem()) => {
    const c = fbCfg(), dif = fbDif(), fm = String(c.familia || 'terathan').toLowerCase(), margem = Number.isFinite(+c.margemNivel) ? +c.margemNivel : 5;
    if (c.ativo === false) return { alvo: null, motivo: 'desligado (cfg.fallbackTerathan.ativo)' };
    if (!nome || !nivel) return { alvo: null, motivo: 'personagem/nível não lido' };
    if (!fbElegivel(nome)) return { alvo: null, motivo: `perfil ${perfilDe(nome).papel || '?'} fora de cfg.fallbackTerathan.personagens` };
    if (noBoss) return { alvo: null, motivo: 'boss' };
    if (disjSoloAte(nome) > Date.now()) return { alvo: null, motivo: `disjuntor de solo até ${new Date(disjSoloAte(nome)).toLocaleTimeString('pt-BR').slice(0, 5)}` };
    { const r = pausaPosMorteRestante(nome); if (r > 0) return { alvo: null, motivo: `pausa pós-morte (${Math.ceil(r / 60e3)} min)` }; }
    if (semProprio(nome)) return { alvo: null, motivo: 'grupo próprio suspenso (disjuntor v7.3)' };
    let alvo = null, motivo = `nenhuma família ${fm} no bestiário`;
    for (const [fam, f] of Object.entries(BESTIARIO)) {
      if (!f || !f.card || !(fam.toLowerCase().includes(fm) || String(f.card).toLowerCase().includes(fm))) continue;
      const v = motivoVeto(fam, f.card, dif, nome); if (v) { motivo = `veto: ${v.msg}`; continue; }
      if (semProprioFam(fam, nome) || morreuEm(fam)) { motivo = `${fam} evitada por mortes recentes`; continue; }
      const rec = recEfetivo(fam, dif); if (rec == null) { motivo = `${f.card}/${dif} sem nível recomendado`; continue; }
      if (rec > nivel + margem) { motivo = `${f.card}/${dif} rec ${rec} > nível ${nivel} + ${margem}`; continue; }
      const fr = fichaRecDe(f.card, dif); if (fr && (fr.indisp || fr.rec > nivel + margem)) { motivo = `ficha do jogo: ${f.card}/${dif} ${fr.indisp ? 'indisponível' : `rec ${fr.rec} > nível ${nivel} + ${margem}`}`; continue; }
      if (!alvo || rec < alvo.rec) alvo = { fam, card: f.card, dif, rec, fallback: true };
    }
    return alvo ? { alvo, motivo: '' } : { alvo: null, motivo };
  };
  const fbRotulo = a => { const el = a && document.querySelector(`.hunt-card[data-monstro="${a.card}"]`); return ((el && (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim()) || a.card); };
  /* chamada no lugar do semGrupoSemSolo: true = abriu a caçada de fallback (o ciclo segue); false = fluxo antigo (passa a vez ou espera) */
  const fallbackTerathan = async (nivel, nome = nomePersonagem()) => {
    const r = avaliarFallback(nivel, nome); LS.set('fbUlt.' + nome, { t: Date.now(), alvo: r.alvo, motivo: r.motivo, agindo: regrasAgem() });
    if (!r.alvo) { if (regrasAgem() && fbCfg().ativo !== false && fbElegivel(nome)) logObs('fbNao.' + nome, `fallback: não abro Terathan ${fbCfg().dif} para ${nome} (${r.motivo})`); return false; }
    if (!regrasAgem()) { logObs('obsFallback.' + nome, `[obs] teria aberto Terathan easy (fallback): ${nome}, ${fbRotulo(r.alvo)} / ${r.alvo.dif} (rec ${r.alvo.rec}); mantenho o fluxo antigo`); return false; }
    if (Date.now() - LS.get('t.logFallback.' + nome, 0) > 10 * 60e3) { LS.set('t.logFallback.' + nome, Date.now()); log(`fallback: sem grupo adequado; abro Terathan easy público (${fbRotulo(r.alvo)}, rec ${r.alvo.rec})`); }
    return abrirGrupoProprio(nivel, false, 0, r.alvo);
  };
  /* caçada de fallback aberta por este personagem há menos de esperaSuporteMin: semSoloNaCaca não o tira (espera ZeMarreta/ZERO) */
  const fbEsperandoSuporte = nome => { const c = fbCfg(), cs = LS.get('cacaDoScript', {}) || {}; return c.ativo !== false && regrasAgem() && !!cs.fallback && cs.nome === nome && Date.now() - (cs.t || 0) < (+c.esperaSuporteMin || 0) * 60e3; };
  const diagFallback = (nome = nomePersonagem(), nivel = nivelPersonagem()) => { const cs = LS.get('cacaDoScript', {}) || {}, c = fbCfg();
    return { cfg: c, dif: fbDif(), nome, nivel, elegivel: fbElegivel(nome), agindo: regrasAgem(), suporte: fbEhSuporte(nome), avaliacao: nivel ? avaliarFallback(nivel, nome) : null,
      cacaAberta: cs.fallback && cs.nome === nome ? { card: cs.card || null, fam: cs.fam, dif: cs.dif, rec: cs.rec, t: cs.t, esperaSuporteAte: (cs.t || 0) + (+c.esperaSuporteMin || 0) * 60e3, esperando: fbEsperandoSuporte(nome) } : null,
      ultimo: LS.get('fbUlt.' + nome, null) }; };
  /* ===== v8.2 R11: proteção (virtudes) confirmada depois de 'sem grupo' causado por semProtecao: reavalia os grupos já no próximo ciclo ===== */
  const protegidoDeNovo = nome => { if (cfg.reavaliaAoProteger === false || !nome) return false; const m = +LS.get('semGrupoProtecao.' + nome, 0) || 0; if (!m || Date.now() - m > 30 * 60e3) return false;
    LS.set('semGrupoProtecao.' + nome, 0); LS.set('semSoloProx.' + nome, 0); if (nome === nomePersonagem()) ociosoDesde = Math.min(ociosoDesde ?? Infinity, Date.now() - 20e3);
    log('protegido: reavalio os grupos agora'); return true; };
  /* v7.7 DISJUNTOR DE SOLO: 2 mortes em caçada com ≤1 pessoa em 30 min (registro da morte com 'grupo') = sem caçada própria por 60 min (mesmo fluxo do semSolo) */
  const checarDisjSolo = (nome, hist, agora) => {
    const lim = Math.max(1, +cfg.disjSoloMortes || 2), n = hist.filter(x => agora - x.t < 30 * 60e3 && x.solo).length; if (n < lim) return '';
    const durMin = +cfg.disjSoloMin || 60; LS.set('disjSolo.' + nome, agora + durMin * 60e3);
    const alerta = agora - LS.get('t.alertaDisjSolo.' + nome, 0) > 60 * 60e3; if (alerta) LS.set('t.alertaDisjSolo.' + nome, agora);
    log(`${alerta ? 'ALERTA: ' : ''}disjuntor de solo: ${n} mortes sozinho em 30 min; sem caçada própria por ${durMin} min (${nome}, até ${new Date(agora + durMin * 60e3).toLocaleTimeString('pt-BR').slice(0, 5)})`);
    return 'disjuntor';
  };
  /* v7.7: 2 mortes em 30 min, caça conservadora e sem grupo: a virtude de ouro mais cara (Spirituality) só é comprada ao entrar num grupo. Fora do boss. */
  const mortes30 = nome => (LS.get('mortes.hist.' + nome, []) || []).filter(x => x && Date.now() - x.t < 30 * 60e3).length;
  const adiarVirtude = (v, nome = nomePersonagem()) => cfg.adiarVirtudeSemGrupo !== false && (Array.isArray(cfg.virtudesAdiar) ? cfg.virtudesAdiar : ['Spirituality']).some(x => String(x).toLowerCase() === String(v).toLowerCase())
    && semProtecao(nome) && mortes30(nome) >= 2 && !(emGrupo() && tamanhoGrupo() >= 2) && !noBoss && !janelaBoss() && !pertoDoBossTp();
  /* caçada de 10+ min que ganhou XP ou com 2+ no grupo: zera o contador do disjuntor */
  const checarCacaBoa = nome => { if (!sessXP || sessXP.nome !== nome || !cacando() || Date.now() - sessXP.inicio < 10 * 60e3) return false; const pr = progresso();
    const xp = pr != null && pr > sessXP.p0 + 1e-6, grp = tamanhoGrupo() >= 2; if (!xp && !grp) return false; zerarParadoProprio(nome, xp ? 'caçada com XP' : 'caçada em grupo por 10+ min'); return true; };
  const zerarParadoProprio = (nome, motivo) => { const c = LS.get('paradoProprio.' + nome, null); if (c && c.n) { LS.set('paradoProprio.' + nome, { n: 0, t: Date.now() }); log(`disjuntor de grupo próprio de ${nome} zerado (${motivo})`); } };
  const disjuntorProprio = async diag => {
    const nome = nomePersonagem(); if (!nome) return;
    const c = LS.get('paradoProprio.' + nome, { n: 0, t: 0 }); if (Date.now() - (c.t || 0) > 6 * 36e5) c.n = 0;
    c.n = (c.n || 0) + 1; c.t = Date.now(); LS.set('paradoProprio.' + nome, c);
    const fam = LS.get('cacaDoScript', {}).nome === nome ? LS.get('cacaDoScript', {}).fam : null;
    if (c.n === 1) log(`diagnóstico: grupo próprio de ${nome}${fam ? ` (${fam})` : ''} parado; janela da caçada: "${diag}"`);
    if (c.n < 3) return;
    LS.set('paradoProprio.' + nome, { n: 0, t: Date.now() });
    if (fam) { const ff = LS.get('famFraca.' + nome, {}); ff[fam] = Date.now(); LS.set('famFraca.' + nome, ff); }
    LS.set('semProprio.' + nome, Date.now() + 30 * 60e3);
    log(`ALERTA: ${nome}: 3 grupos próprios parados seguidos${fam ? ` (${fam})` : ''}, sem XP: evito ${fam || 'a caçada'} por 1 h, só entro em grupo de outros por 30 min e passo a vez; janela da caçada: "${diag}"`);
    const chars = LS.get('chars', []), zs = LS.get('zerados', {});
    const livre = x => x.nome !== nome && !foraRotacao(x) && !(zs[x.nome] > Date.now() - cfg.energiaMinimaVoltar * 60e3 * 3) && !semEnergiaParaVoltar(x.nome) && !pesadoAtivo(x.nome) && !semEquipAtivo(x.nome) && !(LS.get('parado.' + x.nome, 0) > Date.now() - 3 * 36e5);
    if (cfg.trocarPersonagem !== false && chars.length > 1 && chars.some(livre) && !janelaBoss() && !grupoDoUsuario() && Date.now() - LS.get('ultimaTroca', 0) > (cfg.intervaloTroca || 3) * 60e3) {
      LS.set('escolher', true); LS.set('ultimaTroca', Date.now()); try { if (cacando()) await sairDaCacaEsperar(); } catch (e) { if (estaPausado() || encerrado) throw e; } await sairDoPersonagem(); }
  };
  const abrirGrupoProprio = async (nivel, comGrupo = false, tentVeto = 0, forcado = null) => { /* v8.2 R10: forcado = caçada de fallback (Terathan easy) já avaliada por avaliarFallback */
    if (soloProibido() && !comGrupo && !cacaSoloDoUsuario() && !forcado) { const nm = nomePersonagem(); if (Date.now() - LS.get('t.logSemSoloProprio.' + nm, 0) > 10 * 60e3) { LS.set('t.logSemSoloProprio.' + nm, Date.now()); log(`${nm} não caça sozinho${motivoSemSolo(nm)}: não abro caçada própria`); } return false; } // v7.7
    if (semProprio()) { if (Date.now() - LS.get('t.logSemProprio', 0) > 10 * 60e3) { LS.set('t.logSemProprio', Date.now()); log(`${nomePersonagem()}: grupo próprio suspenso (disjuntor, até ${new Date(LS.get('semProprio.' + nomePersonagem(), 0)).toLocaleTimeString('pt-BR').slice(0, 5)}): só grupos de outros`); } return false; } // v7.3
    if (!forcado && !(await regrasAntesDeAbrir(nivel, comGrupo))) return false; // v8.1 R2/R3/R4/R5 (modo observação: só registra); v8.2: o fallback já passou pelas mesmas regras em avaliarFallback
    if (!forcado && !melhorCaca(nivel)) { if (Date.now() - LS.get('t.logSemCaca', 0) > 10 * 60e3) { LS.set('t.logSemCaca', Date.now()); log(`sem caçada própria adequada${bestiarioPronto() ? '' : ' (bestiário vazio: tento ler de novo em 5 min)'}`); } return false; }
    if (!(await abrirCaca())) { log('não consegui abrir a janela de caça'); return false; }
    q('.hunt-aba[data-hunt-aba=mobs]')?.click(); await sleep(500);
    if (q('[data-hunt-escolhido]')) { q('[data-passo-trocar="1"]')?.click(); await sleep(500); }
    try { await coletarSessoes(); } catch (e) { if (estaPausado()) throw e; } // v5.9
    let alvo = null; // v5.9.26: confere a ficha do jogo; recomendada acima do teto -> próxima melhor (até 5)
    for (let i = 0; i < 5; i++) { alvo = forcado ? { ...forcado } : melhorCaca(nivel); if (!alvo || alvo.fixa) break;
      if (forcado) { /* v8.2 R10: fallback não troca de caçada: ficha do jogo acima de nível + margemNivel (ou indisponível) = não abre */
        let fr = null; try { fr = await lerFicha(alvo.card, alvo.dif); } catch (e) { if (estaPausado()) throw e; }
        const mg = Number.isFinite(+fbCfg().margemNivel) ? +fbCfg().margemNivel : 5; if (fr) alvo.recJogo = fr.rec;
        if (fr && (fr.indisp || fr.rec > nivel + mg)) { log(`fallback: ficha do jogo ${alvo.card}/${alvo.dif} ${fr.indisp ? 'indisponível' : `recomenda nível ${fr.rec} (> ${nivel} + ${mg})`}: não abro`); alvo = null; }
        break; }
      { const mot = cacaInutil(alvo, nivel); /* v7.1: caçada própria que já rendeu ~0%/h não é reaberta em loop */
        if (mot && alvo.piso) { if (Date.now() - LS.get('t.logInutil', 0) > 30 * 60e3) { LS.set('t.logInutil', Date.now()); log(`nenhuma caçada própria que renda XP no nível ${nivel}: não reabro ${alvo.card}/${alvo.dif} (${mot}); sigo procurando grupo público`); } alvo = null; break; }
        if (mot) { const ff = LS.get('famFraca.' + nomePersonagem(), {}); ff[alvo.fam] = Date.now(); LS.set('famFraca.' + nomePersonagem(), ff); log(`caçada própria ${alvo.card}/${alvo.dif} sem XP (${mot}): evito por 1 h e escolho outra`); alvo = null; continue; } }
      if (alvo.piso) break;
      let fr = null; try { fr = await lerFicha(alvo.card, alvo.dif); } catch (e) { if (estaPausado()) throw e; }
      if (fr) alvo.recJogo = fr.rec;
      if (!fr || !fichaAlta(alvo.card, alvo.dif, nivel)) break;
      log(`ficha do jogo: ${alvo.card}/${alvo.dif} recomenda nível ${fr.rec}${fr.indisp ? ' (indisponível)' : ''}, acima do teto do nível ${nivel}: escolho outra`); alvo = null; }
    if (!alvo) return false;
    const card = q(`.hunt-card[data-monstro="${alvo.card}"]`);
    if (!card) { log('sem card de caçada para ' + alvo.fam + ', ignorando'); BESTIARIO[alvo.fam].card = null; return false; }
    card.click(); await sleep(700);
    q('[data-passo-trocar="2"]')?.click(); await sleep(400);
    try { await lerDifInfo(); } catch (e) { if (estaPausado()) throw e; } // v5.9.16
    /* v8.5 R-v85-1: se a saída da caçada anterior falhou, estes botões seriam os da caçada em andamento: não clica */
    if (cacando()) { logVetoDif(nomePersonagem(), q('.hunt-niveis-vivos .hunt-nivel[aria-pressed="true"], .hunt-niveis-vivos .hunt-nivel.chrome-btn-active')?.dataset.nivel || LS.get('cacaDoScript', {}).dif || '?'); return false; }
    q(`.hunt-nivel[data-nivel="${alvo.dif}"]`)?.click(); await sleep(700);
    /* v8.1 R2 (b): ANTES de confirmar, lê na janela as criaturas que nascem ('Troll ×1 Ogre ×3'); termo vetado = não abre (agindo: volta, marca a caçada por 12 h e tenta a próxima, até 3) */
    if (!alvo.fixa && !cacaSoloDoUsuario() && (forcado || vetoCfg().ativo !== false)) { /* v8.2: o fallback sempre confere as criaturas que nascem */ const nm = nomePersonagem(), sp = lerSpawnJanela();
      const hf = sp && vetoCfg().ativo !== false ? casaTermo(sp, termosVetoFixo()) : null, h = hf || (sp && casaTermo(sp, termosVeto(nm))); // v8.4 D2: termo do veto fixo nascendo = age sempre
      if (h) { const msg = `${alvo.card}/${alvo.dif} (família ${h.grupo}: ${h.texto} nasce na caçada)`;
        if (regrasAgem() || hf) { const vs = LS.get('vetoSpawn.' + nm, {}) || {}; vs[alvo.card] = { di: DIFS.indexOf(alvo.dif), ate: Date.now() + 12 * 36e5, grupo: h.grupo, termo: h.termo }; LS.set('vetoSpawn.' + nm, vs);
          logObs('veto.' + h.grupo, `veto: não abro caçada própria de ${msg}`); q('[data-passo-trocar="1"]')?.click(); await sleep(400);
          if (forcado) { log(`fallback: ${alvo.card}/${alvo.dif} mostra ${h.texto} nascendo: não abro; sigo o fluxo antigo`); return false; } // v8.2 R10: sem outra tentativa
          return tentVeto < 2 ? abrirGrupoProprio(nivel, comGrupo, tentVeto + 1) : false; }
        logObs('obs.veto.' + h.grupo, `[obs] teria vetado ${msg}: não abriria caçada própria`); } }
    let faixa = null; const jaPublica = qa('button').some(b => /cancel/i.test(b.innerText) && /p[úu]blic/i.test(b.innerText));
    if (!jaPublica) {
      const pub = qa('button').find(b => /p[úu]blic/i.test(b.innerText) && !/cancel/i.test(b.innerText) && !b.classList.contains('hunt-aba'));
      if (pub) {
        pub.click(); await sleep(900);
        try { faixa = await ajustarConfirmPublica(forcado ? 0 : nivel); } /* v8.2 R10: fallback sem faixa mínima de nível (ZeMarreta/ZERO podem ter nível bem menor) */ catch (e) { if (estaPausado()) throw e; log('ajuste da faixa falhou: ' + e.message); }
        const conf = q('.hunt-lfg-tp-acoes .chrome-btn-active');
        if (conf && !conf.disabled) { conf.click(); await sleep(1500); }
      } else log('botão de caçada pública não encontrado, iniciando mesmo assim');
    }
    const start = q('.hunt-start'); if (start) { start.click(); await sleep(1500); }
    try { await ajustarLoot(true); } catch (e) { if (estaPausado() || encerrado) throw e; } // v7.1: a janela da caçada já está aberta: aplica o filtro de loot na caçada nova
    LS.set('cacaDoScript', { fam: alvo.fam, nome: nomePersonagem(), t: Date.now(), dif: alvo.dif, rec: alvo.rec, proprio: true, ...(forcado ? { fallback: true, card: alvo.card } : {}) }); // v8.2: fallback marca a caçada (espera do suporte); v8.1: dif/rec/proprio para o registro de mortes (mortes.v2)
    LS.set('proprioAberto.' + nomePersonagem(), Date.now()); // v7.3; v8.4 G4 (parte3 A1): estava dentro do comentário da linha acima desde a v8.2 (nunca era gravado): disjuntor v7.3 e R3 (morte em caçada própria com 2+ pessoas) voltam a contar
    LS.set('t.trocarParaGrupo', Date.now()); // v5.9.18: o relógio dos 15 min começa ao abrir (saía 3 s depois de abrir a caçada da missão)
    log(`abriu grupo público: ${alvo.card} / ${alvo.dif}${alvo.missao ? ' [missão da guilda]' : ''} (rec ${alvo.rec}${alvo.recJogo != null ? `, jogo ${alvo.recJogo}` : ''}, você ${nivel})${faixa && (faixa.min || faixa.max) ? ` faixa ${faixa.min || '-'}–${faixa.max || '-'}` : ''}`);
    return true;
  };

  /* v5.9.21 REAVALIAÇÃO DE GRUPO: sai só da caçada (fica no grupo), olha os grupos públicos e troca se o melhor render >= 1,5x o atual
     (estimativa do card corrigida pelo que o personagem mediu). Disparada por missão concluída, alguém da guilda online ou a cada 45 min. */
  const reavaliarGrupo = async motivo => {
    const nivel = nivelPersonagem(), ld = liderAtual(); if (!nivel || !ld) return;
    const ug = LS.get('ultimoGrupo', {}), famAtual = LS.get('cacaDoScript', {}).fam;
    const naMissao = !!ug.missao && missoesPendentes() && criaturasMissao().some(cr => familiaDoMonstro(cr) === famAtual);
    log(`reavaliando o grupo de ${ld} (${motivo}): saio da caçada sem sair do grupo`);
    await sairDaCacaEsperar(); await abrirCaca(); q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
    let atual = null, g = null;
    try { const c = await acharCard(ld) || (semTag(ld) !== ld ? await acharCard(semTag(ld)) : null); if (c) atual = infoCard(c); g = await escolherGrupoTodas(nivel); } // v8.4 G2: o card mostra o nome sem a tag
    catch (e) { if (estaPausado()) throw e; log('reavaliação falhou: ' + e.message); }
    const fator = cfg.reavaliarFator ?? 1.5, k = x => Math.round((x || 0) / 1000);
    const melhor = g && semTag(g.lider) !== semTag(ld) /* v8.4 G2 */ && (!naMissao || g.missao) && (atual?.xph ? g.xph >= fator * atual.xph : motivo === 'missão concluída' && g.xph > 0);
    if (melhor && emGrupo() && semTag(liderAtual()) === semTag(ld)) {
      log(`reavaliação: troco ${ld}${atual?.xph ? ` (~${k(atual.xph)}K/h)` : ''} por ${g.lider}: ${g.monstro}/${g.dif} ~${k(g.xph)}K/h${g.missao ? ' [missão]' : ''}`);
      const lr = LS.get('liderRuim', {}); lr[ld] = Date.now(); LS.set('liderRuim', lr);
      LS.set('herdarGrupo', { lider: g.lider, usuario: false, t: Date.now() });
      await sairDoGrupo('reavaliação'); ociosoDesde = null; falhas = 0; return;
    }
    if (motivo === 'missão concluída') LS.set('ultimoGrupo', { ...ug, missao: false }); // não redispara a cada leitura da guilda
    log(`reavaliação: fico com ${ld}${g && semTag(g.lider) !== semTag(ld) ? ` (melhor opção: ${g.lider} ~${k(g.xph)}K/h${atual?.xph ? ` vs ~${k(atual.xph)}K/h aqui` : ''})` : ' (nenhum grupo melhor)'}`);
    if (emGrupo()) { await sleep(500); await voltarAoGrupo('reavaliação'); } // v8.4 S2
  };

  const cuidarCaca = async () => {
    if (!cfg.grupoPublico || energiaZerada()) return;
    const nivel = nivelPersonagem(); if (!nivel) return;
    await abrirCaca();
    const pedidoAceito = () => { if (pedidoPendente && ehMeu(semTag(pedidoPendente.lider)) && emGrupo() && semTag(liderAtual()) === semTag(pedidoPendente.lider)) { meuAceitou(pedidoPendente.lider); pedidoPendente = null; } }; // v8.6 R-v86-4
    if (cacando()) { pedidoAceito(); ociosoDesde = null; falhas = 0; pedidoPendente = null; return; }
    await abrirGrupo();
    if (emGrupo()) {
      pedidoAceito();
      // Sou o líder (o jogo me mostra "Iniciar caça")? Então reconfiguro pelo nível e inicio.
      q('.hunt-aba[data-hunt-aba=mobs]')?.click(); await sleep(500);
      if ((q('.hunt-start') || q('[data-hunt-escolhido]')) && souLider()) { // v6.3: a tela nova mostra o passo 1 também para quem não é líder (ZERO achava que liderava o grupo do Rion)
        ociosoDesde ??= Date.now();
        if (Date.now() - ociosoDesde < 15e3) return; // 15 s caso você esteja mexendo
        if (soloProibido() && tamanhoGrupo() <= 1 && !cacaSoloDoUsuario()) { /* v7.7: líder de grupo de 1 que não caça sozinho: sai do grupo e procura outro */
          log(`${nomePersonagem()} não caça sozinho${motivoSemSolo(nomePersonagem())}: grupo de 1 parado, saindo do grupo para procurar outro`); await sairDoGrupo('grupo de 1 parado'); ociosoDesde = null; falhas = 0; return; }
        log('sou o líder e o grupo está parado: reiniciando a caça');
        if (await abrirGrupoProprio(nivel, tamanhoGrupo() >= 2)) ociosoDesde = null;
        return;
      }
      /* v5.9.1: líder 'In town' (morreu ou voltou para a cidade sem desfazer o grupo): de desconhecido, sai em 2 min; de amigo/guilda, em 5 */
      { const ld = liderAtual() || LS.get('ultimoGrupo', {}).lider, naCidade = !!q('.party-slot-card.is-lead .party-onde-cidade');
        if (naCidade && !souLider()) { cidadeDesde ??= Date.now(); const conhecido = (ld && (ehMeu(ld) || ehAmigo(ld) || ehGuilda(ld))) || grupoProtegido(); // v8.4 G1: também o grupo herdado do seu /* v5.9.28: grupo escolhido por você espera os 15 min (em 10/12 o líder Ultimo Online foi à cidade e a Elentari e o Minamoto saíram em 2 min) */
          if (!conhecido && Date.now() - cidadeDesde > 120e3) { if (ld) { const lr = LS.get('liderRuim', {}); lr[ld] = Date.now(); LS.set('liderRuim', lr); } q('.party-sair')?.click(); log(`líder ${ld || '?'} na cidade há 2 min sem caçar: saindo do grupo (ignorado por 1 h)`); cidadeDesde = null; ociosoDesde = null; await sleep(1000); return; }
        } else cidadeDesde = null; }
      ociosoDesde ??= Date.now();
      { const limMin = grupoDoUsuario() ? (cfg.esperaGrupoUsuarioMin ?? 15) : 5; // v5.9.20: grupo escolhido por você espera mais (o líder pode estar reabastecendo)
        /* v8.4 D1 (parte3 A4): grupo escolhido por você é ABSOLUTO: parado não sai mais (antes saía com 15 min); só ALERTA 1x/30 min */
        if (grupoProtegido() && Date.now() - ociosoDesde > limMin * 60e3) { const nMin = Math.round((Date.now() - ociosoDesde) / 60e3);
          if (Date.now() - LS.get('t.alertaGrupoParado', 0) > 30 * 60e3) { LS.set('t.alertaGrupoParado', Date.now()); log(`ALERTA: grupo escolhido parado há ${nMin} min (mantenho)${liderAtual() ? ` — líder ${liderAtual()}` : ''}`); }
          badge(`grupo escolhido por você parado há ${nMin} min (mantenho)`); return; }
        if (Date.now() - ociosoDesde > limMin * 60e3) { const ugrL = liderAtual() || LS.get('ultimoGrupo', {}).lider; /* v5.9.20: era o último grupo pedido pelo script (ignorou o Vert estando no grupo do ast) */
          const proprio = grupoProprioParado(ugrL); // v7.3: o grupo é deste personagem (a janela mostra '[SA2] MagoMerDin')
          const diag = proprio ? textoJanelaCaca() : ''; // lido antes de sair do grupo
          if (ugrL && !ehMeu(ugrL) && !proprio) { const lr = LS.get('liderRuim', {}); lr[ugrL] = Date.now(); LS.set('liderRuim', lr); } const minMeu = ugrL && !proprio ? ignorarMeu(ugrL) : 0; /* v8.6 R-v86-4 */ q('.party-sair')?.click(); log(`grupo parado há ${limMin} min, saindo${ugrL && !proprio ? ' (' + ugrL + ' ignorado por ' + (minMeu ? minMeu + ' min' : '1 h') + ')' : proprio ? ' (grupo próprio)' : ''}`); ociosoDesde = null; await sleep(1000);
          if (proprio) await disjuntorProprio(diag); } }
      return;
    }
    cidadeDesde = null; // fora de grupo: zera o relógio do líder na cidade
    if (pedidoPendente && Date.now() - pedidoPendente.t < cfg.esperaPedido * 1000) return;
    if (pedidoPendente) { falhas++; const l = pedidoPendente.lider; pedidoPendente = null;
      if (liderAbsoluto(l)) log(`${l} não aceitou (grupo escolhido por você: não ignoro)`); // v8.6 R-v86-4
      else { const lr = LS.get('liderRuim', {}); lr[l] = Date.now(); LS.set('liderRuim', lr); const min = ignorarMeu(l, true); log(`${l} não aceitou (ignorado por ${min ? min + ' min' : '1 h'})`); } }
    ociosoDesde ??= Date.now();
    if (Date.now() - ociosoDesde < 20e3) return;
    const nomeCc = nomePersonagem(), semSoloCc = soloProibido(nomeCc) && !cacaSoloDoUsuario(nomeCc); // v7.7
    if (semSoloCc && Date.now() < LS.get('semSoloProx.' + nomeCc, 0)) { LS.set('semGrupoEspera.' + nomeCc, Date.now()); marcarParada('sem grupo (não caça sozinho)'); badge(`sem grupo: ${nomeCc} não caça sozinho; aguardando (reavalio a cada 2 min)`); return; }
    { const { h, m } = brt(); if (cfg.boss && HORAS_BOSS.includes((h + 1) % 24) && m >= (cfg.semGrupoAntesBossMin ?? 54)) { badge('boss em instantes: não entro em grupo agora'); return; } } // v5.9.18: Stornhad entrou num grupo às 15:58
    // não sou o líder da guilda: dou 90 s para o grupo dele aparecer antes de aceitar desconhecidos
    if (cfg.focarMissoes && cfg.guildaPrioridade && liderMissoes() && nomePersonagem() !== liderMissoes() && Date.now() - ociosoDesde < 90e3) { // v6.0: só esperando o líder das missões se elas estiverem ligadas
      q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1200);
      if (!(await todosOsCards()).some(x => x.lider === liderMissoes())) return;
    }

    if (falhas < cfg.tentativasAntesDeAbrir || semSoloCc) { // v7.7: quem não caça sozinho sempre procura grupo (nunca pula direto para a própria)
      { const ss = LS.get('sessoesMob.' + nomePersonagem(), null); if (cfg.lerSessoes !== false && (!ss || Date.now() - ss.ts > 60 * 60e3)) { // v5.9: XP/h do "?" antes de escolher o grupo
        q('.hunt-aba[data-hunt-aba=mobs]')?.click(); await sleep(600); if (q('[data-hunt-escolhido]')) { q('[data-passo-trocar="1"]')?.click(); await sleep(500); }
        try { await coletarSessoes(); } catch (e) { if (estaPausado()) throw e; } } }
      q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
      let g = await escolherGrupoTodas(nivel);
      const xpPropria = (() => { const mc = melhorCaca(nivel); return mc && mc.fam && mc.dif ? xpHora(mc.fam, mc.dif, true) * fatorMedido(mc.fam) : 0; })(); // v6.1
      if (g && !g.meu && lideraDupla() && !g.herdado && !g.usuario && g.xph >= xpPropria * (cfg.bonusMeu ?? 1.25)) { if (Date.now() - LS.get('t.logDupla2', 0) > 10 * 60e3) { LS.set('t.logDupla2', Date.now()); log(`líder de dupla: o grupo de ${g.lider} (~${Math.round(g.xph / 1e3)}K/h) rende mais que a própria caçada (~${Math.round(xpPropria / 1e3)}K/h): entro nele e o parceiro segue`); } } else
      if (g && !g.meu && lideraDupla() && !(g.amigo && g.n >= 3) && !g.forteAmigo && !g.herdado && !g.usuario) { if (Date.now() - LS.get('t.logDupla', 0) > 10 * 60e3) { LS.set('t.logDupla', Date.now()); log(`líder de dupla: ${nomePersonagem()} abre a própria caçada para o parceiro entrar (em vez do grupo de ${g.lider})`); } g = null; falhas = cfg.tentativasAntesDeAbrir; } // v5.9.20
      if (!g && lideraDupla()) { /* abre a própria abaixo */ } else
      if (!g) { g = await escolherGrupoTodas(nivel, false, true); if (g) g.amplo = true; if (g) log('busca ampla: nenhum grupo no nível ideal, aceitando um mais fácil antes de caçar sozinho'); } // v5.8.22: caçar sozinho é o último recurso
      if (!g && semSoloCc) { g = await escolherGrupoTodas(nivel, false, 2); if (g) { g.amplo = true; log(`busca ampla (não caça sozinho): ${nomeCc} aceita o grupo de ${g.lider} (${g.monstro}/${g.dif} rec ${g.rec ?? '?'}, ${g.n}/${g.lim})`); } } // v7.7
      // v5.9.2: qualquer grupo (mesmo a 2) vale mais que caçar sozinho: a regra da v5.9.1 (abrir a própria se rendesse mais) saiu
      /* v8.1 R4: perfil com aceitaGrupoDesconhecido: false só entra em grupo de personagem seu, amigo, guilda ou herdado/escolhido por você (padrão: aceita) */
      if (g && cfg.perfisAtivo !== false && !perfilDe(nomeCc).aceitaGrupoDesconhecido && !(g.meu || g.amigo || g.daGuilda || g.herdado || g.usuario)) {
        if (regrasAgem()) { logObs('perfilDesc.' + nomeCc, `perfil: ${nomeCc} não entra em grupo de desconhecido (${g.lider})`); g = null; } else logObs('obsPerfilDesc.' + nomeCc, `[obs] teria esperado: ${nomeCc} não entraria no grupo de desconhecido ${g.lider} (perfil)`); }
      if (g) {
        LS.set('semGrupoProtecao.' + nomeCc, 0); // v8.2 R11
        g.botao.click(); pedidos.set(g.lider, Date.now());
        pedidoPendente = { lider: g.lider, t: Date.now() };
        LS.set('ultimoGrupo', { lider: g.lider, missao: !!g.missao, rec: g.rec, nome: nomePersonagem(), t: Date.now(), amplo: !!g.amplo });
        if (g.herdado) { const h = LS.get('herdarGrupo', {}); if (h.usuario) LS.set('grupoUsuario', { lider: g.lider, nome: nomePersonagem(), t: Date.now() }); LS.set('herdarGrupo', null); log(`herdando o grupo de ${g.lider}${h.usuario ? ' (escolhido por você: continua protegido)' : ''}`); } // v5.9.21
        LS.set('cacaDoScript', { fam: familiaDoMonstro(g.monstro) || g.monstro, nome: nomePersonagem(), t: Date.now() });
        log(`pediu grupo de ${g.lider}${g.meu ? ' (meu personagem)' : g.daGuilda ? ' (guilda)' : g.amigo ? ' (amigo)' : ''}${g.missao ? ' [missão]' : ''}: ${g.monstro}/${g.dif} rec ${g.rec ?? '?'} (${g.n}/${g.lim})${g.xph ? `, ~${Math.round(g.xph / 1000)}K XP/h esperado` : ''}`);
        return;
      }
      falhas = cfg.tentativasAntesDeAbrir; // nenhum serve: abre o próprio já
      log('nenhum grupo público adequado ao nível ' + nivel);
      LS.set('semGrupoProtecao.' + nomeCc, semProtecao(nomeCc) ? Date.now() : 0); // v8.2 R11: 'sem grupo' com a proteção pendente (filtro só amigo/guilda/meu com 3+)
      if (semSoloCc) { falhas = 0; if (await fallbackTerathan(nivel, nomeCc)) { ociosoDesde = null; return; } await semGrupoSemSolo(nomeCc); return; } // v7.7: nunca abre a própria; passa a vez ou espera; v8.2 R10: antes, a exceção Terathan easy
    }
    if (await abrirGrupoProprio(nivel)) { falhas = 0; ociosoDesde = null; }
    else { falhas = 0; } // v5.9.6: sem caçada própria possível (ex.: bestiário vazio), volta a procurar grupo em vez de repetir a falha a cada 5 s
  };

  /* ===== TICK (dono da aba) ===== */
  // =====================================================================
  // LOOP
  // =====================================================================
  // Uma aba só por conta: se houver duas abas do jogo no mesmo navegador, só uma controla
  const minhaId = Math.random().toString(36).slice(2);
  const souDono = () => {
    const d = LS.get('dono', null), agora = Date.now();
    if (!d || d.id === minhaId || agora - d.t > 20e3) { LS.set('dono', { id: minhaId, t: agora }); return true; }
    return false;
  };
  let ultRenovaDono = 0;
  function renovarDono() { if (encerrado || !ocupado || Date.now() - ultRenovaDono < 5e3) return; const d = LS.get('dono', null); if (!d || d.id !== minhaId) return; ultRenovaDono = Date.now(); LS.set('dono', { id: minhaId, t: Date.now() }); } // v8.4 H3
  window.addEventListener('beforeunload', () => { const d = LS.get('dono', null); if (d && d.id === minhaId) localStorage.removeItem('uoAuto.dono'); });

  let ocupado = false, timer = null, ocupadoDesde = 0, logAntes = '';
  let ultimaLeitura = 0, ultimoSup = 0, ultimoProgresso = Date.now(), ultimoTick = Date.now(), ultimaConexao = 0, tentativasConexao = 0;
  /* ===== LEITURA DO JOGO (XP/h) ===== */
  // =====================================================================
  // XP/h: mede quanto de nível cada caçada rende (em % de nível por hora)
  // Lê o anel de XP do retrato (% do nível atual) + o nível; fecha um trecho a cada 30 min
  // ou quando a caçada/grupo/personagem muda. Histórico em uoAuto.xp.hist.
  // =====================================================================
  const progresso = () => { const n = nivelPersonagem(), pct = parseFloat(q('[data-anel-xp]')?.getAttribute('data-anel-xp')); return n && !isNaN(pct) ? n + pct / 100 : null; };
  let sessXP = null;
  const fecharXP = (motivo) => {
    const x = sessXP; sessXP = null; if (!x) return;
    const min = (Date.now() - x.inicio) / 60e3, p = progresso(), fim = x.nome === nomePersonagem() && p != null ? p : x.ultimo;
    if (min < 5 || fim == null) return;
    const contagem = {}; for (const [a, k] of Object.entries(x.alvos)) { const f = familiaDoMonstro(a) || a; contagem[f] = (contagem[f] || 0) + k; }
    const fam = x.caca || Object.entries(contagem).sort((a, b) => b[1] - a[1])[0]?.[0] || '?';
    const grupo = x.tam.length ? Math.round(x.tam.reduce((a, b) => a + b, 0) / x.tam.length) : 1;
    const ganho = (fim - x.p0) * 100, porH = ganho / min * 60;
    const hist = LS.get('xp.hist', []); hist.push({ nome: x.nome, nivel: Math.floor(x.p0), fam, grupo, min: Math.round(min), ganho: +ganho.toFixed(1), ts: Date.now() });
    while (hist.length > 500) hist.shift(); LS.set('xp.hist', hist);
    log(`XP/h ${x.nome}: ${fam}, grupo de ${grupo}: ${ganho >= 0 ? '+' : ''}${ganho.toFixed(1)}% de nível em ${Math.round(min)} min = ${porH.toFixed(1)}%/h (${motivo})`);
  };
  const registrarXP = () => {
    const nome = nomePersonagem(), p = progresso();
    if (!cacando() || !nome || p == null) { if (sessXP) fecharXP('parou de caçar'); return; }
    if (sessXP && sessXP.nome !== nome) fecharXP('trocou de personagem');
    if (sessXP && Date.now() - sessXP.inicio > 30 * 60e3) fecharXP('trecho de 30 min');
    if (!sessXP) sessXP = { nome, inicio: Date.now(), p0: p, alvos: {}, tam: [] };
    sessXP.ultimo = p;
    // caçada atual: pela janela de caça quando ela está aberta (o script a abre a cada 2 min); senão, pelos alvos
    const trio = qa('.hunt-trio-nome').map(n => n.innerText.trim()).filter(Boolean);
    if (trio.length) { const f = trio.map(familiaDoMonstro).find(Boolean) || trio[0]; if (sessXP.caca && sessXP.caca !== f) { fecharXP('caçada mudou'); return; } sessXP.caca = f; }
    const alvo = q('.alvo-nome')?.innerText.trim(); if (alvo && !ehAmigo(alvo) && !guilda().membros.includes(alvo)) sessXP.alvos[alvo] = (sessXP.alvos[alvo] || 0) + 1;
    sessXP.tam.push(tamanhoGrupo() || 1); if (sessXP.tam.length > 400) sessXP.tam.shift();
  };
  // resumo do período: __uoAuto.resumo(10) = últimas 10 h, por personagem (níveis ganhos, horas caçando, %/h, quedas de XP)
  const resumoPeriodo = (horas = 10) => {
    const ini = Date.now() - horas * 36e5, g = {};
    for (const h of LS.get('xp.hist', [])) { if (h.ts < ini) continue; const p = g[h.nome] = g[h.nome] || { inicio: h.nivel, fim: h.nivel, min: 0, ganho: 0, quedas: 0 }; p.min += h.min; p.ganho += h.ganho; p.fim = h.nivel; if (h.ganho < 0) p.quedas++; }
    const linhas = Object.entries(g).map(([nome, p]) => ({ personagem: nome, nivelInicio: p.inicio, nivelFim: p.fim, niveisGanhos: +(p.ganho / 100).toFixed(2), horasCacando: +(p.min / 60).toFixed(1), porHora: +(p.ganho / p.min * 60).toFixed(0) + '%', quedasDeXP: p.quedas }));
    const tot = Object.values(g).reduce((a, p) => a + p.min, 0);
    console.table(linhas); console.log(`Conta caçou ${(tot / 60).toFixed(1)} h de ${horas} h (${Math.round(tot / (horas * 60) * 100)}%).`); return linhas;
  };
  // resumo: __uoAuto.xp() ou __uoAuto.xp('Stornhad') — melhores caçadas por %/h
  const resumoXP = (quem) => {
    const g = {}; for (const h of LS.get('xp.hist', [])) { if (quem && h.nome !== quem) continue; const k = `${h.nome} | ${h.fam} | grupo ${h.grupo}`; g[k] = g[k] || { min: 0, ganho: 0, nivel: h.nivel }; g[k].min += h.min; g[k].ganho += h.ganho; g[k].nivel = h.nivel; }
    const linhas = Object.entries(g).filter(([, v]) => v.min >= 10).map(([k, v]) => ({ caca: k, nivel: v.nivel, horas: +(v.min / 60).toFixed(1), porHora: +(v.ganho / v.min * 60).toFixed(1) })).sort((a, b) => b.porHora - a.porHora);
    console.table(linhas); return linhas;
  };

  /* ===== LEITURA DO JOGO (autochecagem) ===== */
  // =====================================================================
  // AUTOCHECAGEM: avisa (selo + log) se um elemento-chave do jogo sumiu — sinal de que o jogo mudou
  // =====================================================================
  const CHAVES = { '.chrome-id-boss': 'botão do boss', '.chrome-portrait-wrap': 'retrato', '.chrome-suprimentos-botao': 'suprimentos', '.settings-trigger': 'configurações', '[data-anel-xp]': 'anel de XP' };
  const faltando = {};
  const autochecar = () => {
    if (!nomePersonagem()) return null;
    const sumiram = [];
    for (const [sel, nome] of Object.entries(CHAVES)) {
      if (q(sel)) { delete faltando[sel]; continue; }
      faltando[sel] = faltando[sel] || Date.now();
      if (Date.now() - faltando[sel] > 2 * 60e3) sumiram.push(nome);
    }
    if (sumiram.length && Date.now() - LS.get('t.autocheck', 0) > 60 * 60e3) { LS.set('t.autocheck', Date.now()); log(`ATENÇÃO: elementos do jogo não encontrados há 2+ min: ${sumiram.join(', ')}. O jogo pode ter sido atualizado.`); }
    return sumiram.length ? sumiram : null;
  };

  /* ===== BOSS (personagem do boss e aviso de ticket) ===== */
  // Personagem do boss: o de maior nível QUE TENHA ENERGIA (o boss gasta energia), ou o de melhor desempenho em dano (v8.7).
  // O personagem atual é avaliado pela barra; os outros, pela marca de "zerado" (recupera em ~3 h).
  /* v8.7 R-v87-8: filtros únicos de personagemDoBoss e candidatoBossTickets (eram repetidos nas duas). Os 5/5 do Dark Father ficam só em personagemDoBoss. */
  const bossSemEnergia = c => c.nome === nomePersonagem() ? (energiaMin() ?? Infinity) <= 5 : !!((LS.get('zerados', {}) || {})[c.nome] > Date.now() - cfg.energiaMinimaVoltar * 60e3 * 3); // v8.4 B5: energia ilegível não tira o logado do boss (era ?? 0)
  const bossParado = c => LS.get('parado.' + c.nome, 0) > Date.now() - 3 * 36e5;
  const bossSemEquip = c => LS.get('semEquip.' + c.nome, 0) > Date.now() - 2 * 36e5 || LS.get('faltaEquip.' + c.nome, 0) > Date.now() - 12 * 36e5;
  const elegivelBoss = c => !!c && !!c.nome && !foraRotacao(c) && !bossSemEnergia(c) && !bossParado(c) && !bossSemEquip(c) && (c.nivel || 0) >= (cfg.nivelMinBoss ?? 25); // v5.8.12: nível mínimo para o boss (Elentari nv 14 morreu na arena em 33 s)
  /* v8.7 R-v87-3 DESEMPENHO: média de lugar/total dos últimos 6 bosses (menor é melhor; vale com 3+). Só troca a escolha por nível se 2+ candidatos têm média e o melhor está 0,15 ou
     mais abaixo do de maior nível (sem média do de maior nível não há comparação: fica a regra de nível). cfg.personagemGauntlet definido desliga esta parte. */
  const mediaLugar = nome => { const l = bossLugares(nome).filter(x => x && x.pos >= 1 && x.total >= x.pos).slice(-6); return l.length >= 3 ? l.reduce((a, x) => a + x.pos / x.total, 0) / l.length : null; };
  const escolherBoss = livres => { const ord = livres.slice().sort((a, b) => b.nivel - a.nivel), topo = ord[0] || null;
    if (cfg.personagemGauntlet) return { esc: livres.find(c => c.nome === cfg.personagemGauntlet) || topo, desempenho: false };
    if (cfg.bossPorDesempenho === false || !topo) return { esc: topo, desempenho: false };
    const ms = ord.map(c => ({ c, m: mediaLugar(c.nome) })).filter(x => x.m != null), mt = ms.find(x => x.c === topo), best = ms.slice().sort((a, b) => a.m - b.m)[0];
    if (ms.length < 2 || !mt || mt.m - best.m < 0.15 - 1e-9) return { esc: topo, desempenho: false };
    const h = proximoBossH(), u = LS.get('bossDesempLog', null);
    if (HORAS_BOSS.includes(h) && !(u && u.h === h && Date.now() - u.t < 2 * 36e5)) { LS.set('bossDesempLog', { h, t: Date.now() }); log(`boss: escolhi ${best.c.nome} por desempenho (média #${Math.round(best.m * 100)}% contra ${topo.nome} ${Math.round(mt.m * 100)}%)`); }
    return { esc: best.c, desempenho: true }; };
  let bossDesempenho = false; // a última escolha foi por desempenho (só para o texto do log da troca)
  const personagemDoBoss = () => {
    const chars = LS.get('chars', []);
    const df = proximoBossH() === horaDF(); // v5.9.18: no Dark Father só vai quem tem 5/5 tickets (lidos quando o personagem esteve logado); v8.3: hora do DF lida do jogo (00:00), não mais 16h fixo
    const livres = chars.filter(c => elegivelBoss(c) && (!df || ticketsDF(c.nome) >= 5));
    const ord = chars.filter(c => !foraRotacao(c)).sort((a, b) => b.nivel - a.nivel), topo = ord[0];
    const { esc, desempenho } = escolherBoss(livres); bossDesempenho = desempenho; // v8.7 R-v87-3
    // v5.8: avisa (no máximo a cada 10 min) quando o de maior nível fica fora do boss e por quê
    if (df && !esc && topo && Date.now() - LS.get('t.bossSkipDF', 0) > 30 * 60e3) { LS.set('t.bossSkipDF', Date.now()); log(`Dark Father: nenhum personagem com 5/5 tickets conhecido (${topo.nome}: ${ticketsDF(topo.nome) ?? '?'}/5); ninguém sai da caçada`); }
    if (topo && esc && topo.nome !== esc.nome && !(desempenho && livres.includes(topo)) /* v8.7: já registrado por escolherBoss */ && LS.get('bossSkipMsg', '') !== topo.nome + '>' + esc.nome && Date.now() - LS.get('t.bossSkip', 0) > 10 * 60e3) { LS.set('t.bossSkip', Date.now()); LS.set('bossSkipMsg', topo.nome + '>' + esc.nome); log(`boss: ${topo.nome} (nível ${topo.nivel}) fora do boss por ${bossSemEnergia(topo) ? 'energia zerada' : bossParado(topo) ? 'parado por perda de XP' : bossSemEquip(topo) ? 'falta de equipamento' : df && !(ticketsDF(topo.nome) >= 5) ? `tickets do Dark Father (${ticketsDF(topo.nome) ?? '?'}/5)` : 'regra'}; vai ${esc.nome}`); }
    return esc;
  };
  /* v8.3: o aviso abaixo agora vale só para o boss do Dark Father (horaDF(), 00:00); antes disparava para toda hora de boss. */
  /* v7.8 AVISO DE TICKET DO BOSS: entre 60 e 10 min antes de cada boss confere os tickets do personagem do boss (o de maior nível com energia e nível mínimo, sem olhar tickets).
     Personagem logado: leitura existente (lerTickets); sem o contador na tela, abre o painel do boss no máx. 1x por boss, só fora de ação crítica, e fecha o que abriu.
     Outro personagem: último valor gravado. Faltando: log 1x por boss e ALERTA no máx. 1x/h por conta. Só registra quem poderia entrar; a regra do boss não muda. */
  const candidatoBossTickets = () => escolherBoss((LS.get('chars', []) || []).filter(elegivelBoss)).esc; // v8.7: mesma regra do personagemDoBoss, sem olhar tickets
  const avisoTicketsBoss = async () => {
    if (!cfg.boss || noBoss || comprando) return null;
    const { h, m } = brt(), hb = (h + 1) % 24; if (!HORAS_BOSS.includes(hb) || m >= 50) return null; // de 60 a 10 min antes do boss
    if (hb !== horaDF()) return null; // v8.3 R4: só o boss do Dark Father (00:00) pede 5/5; os outros não geram aviso nem ALERTA de ticket (o que falta sai na linha informativa do lerTickets)
    const d = new Date(Date.now() + 70 * 60e3), chave = `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}-${hb}`, hh = String(hb).padStart(2, '0');
    if (LS.get('avisoTicket.feito', '') === chave) return null;
    const alvo = candidatoBossTickets(); if (!alvo) return null;
    const nome = nomePersonagem(); let n = null;
    if (alvo.nome === nome) {
      try { lerTickets(); } catch {}
      const lido = (LS.get('tickets', {}) || {})[nome];
      if (!(lido && Date.now() - (lido.t || 0) < 10 * 60e3) && LS.get('avisoTicket.abriu', '') !== chave && !fantasma() && !LS.get('consertando.' + nome, 0) && !LS.get('trocaPend', null) && !q('.item-bag-menu') && !grupoDoUsuario()) { // grupo escolhido por você: nem abre o painel (usa o valor gravado)
        LS.set('avisoTicket.abriu', chave); // no máx. 1x por boss
        const antes = !!(q('.boss-acoes') || q('.boss-info'));
        if (!antes) { q('.chrome-id-boss')?.click(); await sleep(700); }
        try { lerTickets(); } catch {}
        if (!antes) { const g = (q('.boss-info') || q('.boss-acoes') || q('[data-boss-df-tickets]'))?.closest('.gump-frame'); g?.querySelector('.gump-frame-close')?.click(); }
      }
    }
    n = ticketsDF(alvo.nome); // v8.4 B9: mesma validade (5/5 com mais de 20 h = desconhecido)
    if (n == null) { if (alvo.nome === nome && LS.get('avisoTicket.abriu', '') !== chave) return null; // ainda não deu para abrir o painel: tenta no próximo ciclo
      LS.set('avisoTicket.feito', chave); log(`boss das ${hh}h: tickets de ${alvo.nome} desconhecidos (não lidos desde que entrou); sem aviso`); return 'desconhecido'; }
    LS.set('avisoTicket.feito', chave);
    if (n >= 5) return 'ok';
    const conta = (LS.get('chars', []) || []).map(c => c && c.nome).filter(Boolean).sort().join('|') || alvo.nome, kA = 't.alertaTicketBoss.' + conta;
    const alerta = Date.now() - (+LS.get(kA, 0) || 0) >= 36e5; if (alerta) LS.set(kA, Date.now());
    log(`${alerta ? 'ALERTA: ' : ''}boss das ${hh}h: faltam tickets (${n}/5) em ${alvo.nome}; aviso antecipado`);
    const outro = (LS.get('chars', []) || []).filter(c => c && c.nome && c.nome !== alvo.nome && !foraRotacao(c) && (c.nivel || 0) >= (cfg.nivelMinBoss ?? 25) && ticketsDF(c.nome) >= 5).sort((a, b) => b.nivel - a.nivel)[0];
    if (outro) log(`boss das ${hh}h: ${outro.nome} (nível ${outro.nivel}, ${ticketsDF(outro.nome)}/5 tickets) poderia entrar; no Dark Father vai o de maior nível entre os que têm 5/5`); // v8.3 R3
    return 'falta';
  };
  /* ===== TICK (janelas do script e entrada do usuário) ===== */
  /* v5.9.12: janelas que o script abriu neste ciclo (NPCs, loja, coleta, equipamento, mochila, virtudes, guilda) são fechadas no fim; as que já estavam abertas ficam */
  const JANELAS_DO_SCRIPT = /npcs-gump|city-shop-gump|mina-gump|couro-gump|fazenda|lenhador|equipamento-gump|inventory-gump|virtude|guild|guilda|missao|bestiario|wiki/i;
  let janelasAntes = new Set();
  /* v7.6: o fim do ciclo fechava a mochila que o usuário abriu no meio do ciclo (até com o script pausado). Agora: pausado/encerrado = não fecha nada; entrada real do usuário
     (clique, tecla, rolagem com isTrusted) nos últimos 90 s = não fecha nada; janela que surge logo depois de uma entrada real ou mochila já aberta sem o script = do usuário, nunca fechada. */
  const ENTRADA_USUARIO_MS = 90e3;
  let ultimaEntrada = 0, ultMarca = 0;
  const janelasDoUsuario = new WeakSet(), janelasAbertasPeloScript = new WeakSet();
  const aoEntradaUsuario = ev => {
    if (!ev || ev.isTrusted !== true || encerrado) return;
    const agora = Date.now(); ultimaEntrada = agora; if (agora - ultMarca < 250) return; ultMarca = agora;
    const antes = new Set(document.querySelectorAll('.gump-frame'));
    const marcar = () => { try { for (const g of document.querySelectorAll('.gump-frame')) if (!antes.has(g) && !janelasAbertasPeloScript.has(g)) janelasDoUsuario.add(g); } catch {} };
    setTimeout(marcar, 400); setTimeout(marcar, 1500);
  };
  for (const tp of ['pointerdown', 'mousedown', 'keydown', 'click', 'wheel']) document.addEventListener(tp, aoEntradaUsuario, { capture: true, passive: true });
  const fecharJanelasDoScript = antes => {
    if (encerrado || estaPausado()) return 0;
    if (Date.now() - ultimaEntrada < ENTRADA_USUARIO_MS) return 0;
    let n = 0;
    const tb = janelaTestBuild(); // v8.1 R9: a janela Test build nunca é fechada pelo script
    for (const g of document.querySelectorAll('.gump-frame')) { if (g === tb || antes.has(g) || janelasDoUsuario.has(g) || !JANELAS_DO_SCRIPT.test(g.className) || /party|chat|hud|hunt-gump|changelog/.test(g.className)) continue; const x = g.querySelector('.gump-frame-close'); if (x) { x.click(); n++; } }
    return n;
  };
  /* v5.9.27: grupo em que o personagem entrou SEM ser pelo script (você clicou, sem pausar) = escolhido por você.
     Antes só valia depois de pausar e retomar; sem isso a reavaliação, o rendimento baixo e a saída por nível tiravam o personagem do grupo. */
  const detectarEscolhaUsuario = () => {
    try {
      if (!emGrupo() || souLider() || noBoss) return; const ld = liderAtual(), nm = nomePersonagem(); if (!ld || !nm || ehMeu(ld)) return;
      const st = semTag; // v6.3: a janela do grupo mostra '[ATR] Rion', o card da lista só 'Rion'; v8.4 G2: semTag (tira também a ★) dos dois lados em todas as comparações
      const gu = LS.get('grupoUsuario', null); if (gu && st(gu.lider) === st(ld) && gu.nome === nm && Date.now() - gu.t < 12 * 36e5) return;
      /* v8.4 G3 (parte3 A2): logo depois de uma morte (15 min) ou na pausa pós-morte o personagem pode estar no grupo que o script está deixando: não é escolha sua */
      if (Date.now() - (+LS.get('mortes.recente', 0) || 0) < 15 * 60e3 || LS.get('pausa.' + nm, 0) > Date.now()) return;
      const ug = LS.get('ultimoGrupo', {}), h = LS.get('herdarGrupo', null);
      if (st(ug.lider) === st(ld)) return; // o script pediu este grupo
      if (pedidoPendente && st(pedidoPendente.lider) === st(ld) && Date.now() - pedidoPendente.t < 10 * 60e3) return; // v8.4 G3 (parte4 M2): pedido feito pelo script (missão/guilda/juntar)
      if (h && st(h.lider) === st(ld) && Date.now() - h.t < 30 * 60e3) return; // herança: tratada na entrada
      if (Date.now() - LS.get('t.aceitouConvite', 0) < 3 * 60e3) return; // convite aceito pelo script
      if ([...pedidos.entries()].some(([l, t]) => st(l) === st(ld) && Date.now() - t < 10 * 60e3)) return;
      LS.set('grupoUsuario', { lider: ld, nome: nm, t: Date.now() }); LS.set('ultimoGrupo', { lider: ld, nome: nm, t: Date.now(), usuario: true });
      log(`${nm} entrou no grupo de ${ld} por você: mantenho (só saio se o grupo acabar, o líder parar, 2 mortes em 10 min ou para o boss)`);
    } catch {}
  };
  /* ===== TICK ===== */
  /* v8.1 R7 SENTINELAS DE LEITURA: 1x/min confere se o que o script lê ainda existe quando deveria existir. Faltando por 3+ min seguidos: ALERTA (1x/h por item;
     mesmo caminho de ALERTA/webhook). Estado em __uoAuto.saude(). Itens: cartões do grupo com data-party-onde (com cartões na tela), lista de monstros da janela HUNT
     (aba NEW HUNT aberta, sem caçada escolhida), energia ([data-party-energia] nos cartões ou o tempo de energia do retrato). */
  let ultSentinela = 0;
  const abaMobsAtiva = () => { const a = q('.hunt-aba[data-hunt-aba=mobs]'); if (!a) return false; return /(^|\s)(ativ\w*|active|is-on|is-active|selected|on)(\s|$)/i.test(a.className || '') || a.getAttribute('aria-selected') === 'true' || a.getAttribute('aria-pressed') === 'true'; };
  const checarSentinelas = () => {
    const agora = Date.now(), st = LS.get('sentinelas', {}) || {}, nome = nomePersonagem();
    const cs = [...document.querySelectorAll('.party-slot-card')].filter(c => c.querySelector('strong'));
    const itens = {
      'cartões do grupo (data-party-onde)': { aplicavel: cs.length > 0, ok: cs.length > 0 && cs.every(c => c.querySelector('span.party-onde[data-party-onde]')) },
      'lista de monstros da janela HUNT': { aplicavel: !!q('[data-hunt-abas]') && abaMobsAtiva() && !cacando() && !q('[data-hunt-escolhido]'), ok: !!document.querySelector('.hunt-card[data-monstro]') },
      'energia': { aplicavel: !!nome, ok: !!document.querySelector('[data-party-energia]') || !!document.querySelector('.chrome-id-energia-tempo') },
    };
    verificarOndes(); // valores novos de data-party-onde (registro 1x por valor)
    for (const [k, v] of Object.entries(itens)) {
      const e = st[k] || {}; e.aplicavel = v.aplicavel; e.ultimaChecagem = agora;
      if (!v.aplicavel || v.ok) { if (v.aplicavel) e.ultimoOk = agora; e.falhaDesde = null; e.ok = v.aplicavel ? true : null; }
      else { e.ok = false; e.falhaDesde = e.falhaDesde || agora;
        if (agora - e.falhaDesde >= 3 * 60e3 && agora - (e.alertou || 0) >= 36e5) { e.alertou = agora; log(`ALERTA: leitura ${k} falhou há ${Math.round((agora - e.falhaDesde) / 60e3)} min (o jogo mudou a tela?)`); } }
      st[k] = e; }
    LS.set('sentinelas', st); return st;
  };
  const saude = () => { const st = LS.get('sentinelas', {}) || {}, out = {};
    for (const [k, e] of Object.entries(st)) out[k] = { estado: e.aplicavel === false ? 'não se aplica agora' : e.ok === false ? `falhando há ${Math.round((Date.now() - (e.falhaDesde || Date.now())) / 60e3)} min` : 'ok', ...e };
    return { versao: VERSAO, sentinelasLigadas: cfg.sentinelas !== false, modoObservacao: cfg.modoObservacao !== false, itens: out, valoresNovosPartyOnde: LS.get('pondeNovos', []) || [] }; };
  /* v8.1 R8: resumo curto das mortes registradas em mortes.v2 */
  const resumoMortes = (dias = 3) => {
    const lim = Date.now() - (+dias || 3) * 864e5, l = (LS.get('mortes.v2', []) || []).filter(x => x && x.t >= lim && !x.simulada);
    if (!l.length) return `mortes (${dias} dias): nenhuma registrada`;
    const conta = f => { const m = {}; for (const x of l) { const k = f(x) || '?'; m[k] = (m[k] || 0) + 1; } return Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '); };
    const prop = l.filter(x => x.propria).length, xp = l.reduce((a, x) => a + (+x.xp || 0), 0);
    return `mortes (${dias} dias): ${l.length} | por personagem: ${conta(x => x.nome)} | por família: ${conta(x => x.familia)} | caçada própria ${Math.round(prop * 100 / l.length)}% (${prop}) x terceiros/grupo ${Math.round((l.length - prop) * 100 / l.length)}% (${l.length - prop}) | perda de XP somada: ${xp.toLocaleString('pt-BR')}`;
  };
  /* v8.5 R-v85-1 VETO FIXO: a dificuldade só é escolhida ao ABRIR a caçada. O antigo 'dificuldade ao vivo' (v5.9.16) subiu o Terathan easy do Stornhad para pesadelo com 5 no grupo
     e ele morreu (21/12). Aqui fica só o registro do veto: nenhum clique; cfg.difAoVivo é ignorado. 1 log por sessão e personagem (e no máx. 1/h entre recargas). */
  const difVetoLogado = new Set();
  const logVetoDif = (nome, atual) => { if (difVetoLogado.has(nome) || Date.now() - LS.get('t.logVetoDif.' + nome, 0) < 36e5) return false;
    difVetoLogado.add(nome); LS.set('t.logVetoDif.' + nome, Date.now()); log(`veto: não mudo a dificuldade com a caçada em andamento (era ${atual})`); return true; };
  const vetarDifAoVivo = nome => { // v8.7 R-v87-8: só o registro (o cálculo da dificuldade 'ideal' não tinha mais efeito)
    const cs = LS.get('cacaDoScript', {}); if (!(cacando() && souLider() && cs.nome === nome && cs.fam && !noBoss)) return false;
    const atual = q('.hunt-niveis-vivos .hunt-nivel[aria-pressed="true"], .hunt-niveis-vivos .hunt-nivel.chrome-btn-active')?.dataset.nivel;
    return !!atual && logVetoDif(nome, atual);
  };
  /* v9.0 R-v90-2 VIGIA DE OCIOSIDADE: só lê estado e avisa (nenhum clique, nenhuma decisão de caçada). Mais de 25 min sem caçar = 1 ALERTA com o motivo mais provável (máx. 1/h por conta);
     script pausado por você há mais de 30 min = 1 ALERTA por pausa e mais um a cada 2 h, em qualquer horário (o aviso de ociosidade por pausa conta como o dessa pausa).
     Não contam como ociosidade (o relógio para, sem zerar): pausa de morte, janela do boss (hh:55 a hh:05), troca de personagem em andamento, compra/reparo (até 10 min).
     vigiaOcio = { ms: tempo ocioso acumulado, t: última amostra, pausado, alerta: último ALERTA }: gravado porque as recargas da página fazem parte da ociosidade. */
  const nomeSemLog = () => { const n = (q('.chrome-portrait-wrap')?.parentElement?.innerText.split('\n')[1] || '').trim(); return nomeValido(n) ? n : ''; }; // nomePersonagem() grava log quando o nome é inválido
  const pausadoDesde = () => +(LS.get('pausaEstado', null) || {}).t || 0;
  const ultimoLog = re => { for (let i = logs.length - 1; i >= 0; i--) if (re.test(logs[i])) return String(logs[i]); return null; };
  let ocioCompraDesde = null;
  const motivoNaoOcioso = (nome, agora) => {
    if (LS.get('pausa.' + (nome || LS.get('ativo', '')), 0) > agora) return 'pausa de morte';
    if (cfg.boss) { const { h, m } = brt(), antes = HORAS_BOSS.includes((h + 1) % 24);
      if ((antes && m >= 55) || (HORAS_BOSS.includes(h) && m < 5)) return 'janela do boss';
      if (!nome && antes && m >= 48) return 'esperando o boss'; } // tela de personagens: mesma folga do esperaBoss (:48)
    if (!nome) { const tp = LS.get('trocaPend', null); if (agora - LS.get('ultimaTroca', 0) < 5 * 60e3 || (tp && agora - (+tp.t || 0) < 10 * 60e3)) return 'troca de personagem'; }
    if (comprando || (nome && LS.get('consertando.' + nome, 0) > agora - 10 * 60e3)) { ocioCompraDesde ??= agora; if (agora - ocioCompraDesde <= 10 * 60e3) return 'compra ou reparo'; } else ocioCompraDesde = null;
    return null;
  };
  /* todos os personagens que poderiam caçar estão sem energia; energia desconhecida não conta como falta */
  const semEnergiaGeral = (nome, agora) => {
    const pode = c => c && c.nome && c.nome !== nome && !foraRotacao(c) && !semEquipAtivo(c.nome) && !pesadoAtivo(c.nome) && !(LS.get('parado.' + c.nome, 0) > agora - 3 * 36e5) && !faltaConhecida(c.nome);
    const outros = (LS.get('chars', []) || []).filter(pode); if (!nome && !outros.length) return false;
    const e = energiaMin(), eu = !nome || energiaZerada() || (e != null && (e <= 0 || ((LS.get('zerados', {}) || {})[nome] > agora - 12 * 36e5 && e < (+cfg.energiaMinimaVoltar || 60))));
    return eu && outros.every(c => semEnergiaParaVoltar(c.nome));
  };
  const motivoLojaBloqueada = (nome, desde) => { let ult = null;
    for (const k of Object.keys(localStorage)) { const m = /^uoAuto\.falhaItem\.([^.]+)(?:\.(.+))?$/.exec(k); if (!m || (m[2] && nome && m[2] !== nome)) continue;
      const t = +LS.get(k.slice(7), 0) || 0; if (t >= desde && (!ult || t > ult.t)) ult = { t, id: m[1] }; }
    const tr = nome ? +LS.get('t.alertaReparo.' + nome, 0) || 0 : 0; if (tr >= desde && (!ult || tr > ult.t)) return "'Repair all' bloqueado (falta ouro ou material?)";
    if (!ult) return null;
    const l = ultimoLog({ test: x => x.includes(`${ult.id}: bloqueado nessa loja`) || x.includes(`sem o item ${ult.id};`) || /loja de \S+ não abriu/.test(x) });
    return ult.id + (l ? ` (${l.slice(15).replace(/; ids:.*$/, '').slice(0, 120)})` : ''); };
  const motivoOcioso = (nome, ms, agora) => {
    if (estaPausado()) { const p = pausadoDesde(); return `script pausado${p ? ` há ${Math.floor((agora - p) / 60e3)} min` : ''}; retome ou ignore`; }
    if (!q('.chrome-id-boss') && (document.hidden || !document.hasFocus())) return 'janela escondida ou minimizada, na tela de personagens; deixe a janela visível';
    if (semEnergiaGeral(nome, agora)) return 'sem energia em todos os personagens da rotação';
    if (nome && (LS.get('semGrupoEspera.' + nome, 0) > agora - 5 * 60e3 || LS.get('t.logSemCaca', 0) > agora - 15 * 60e3)) return 'sem grupo seguro (só caçadas vetadas ou acima do nível)';
    { const l = motivoLojaBloqueada(nome, agora - ms - 10 * 60e3); if (l) return `loja, reparo ou reabastecimento bloqueado: ${l}`; }
    /* a linha citada não pode ser contada de novo pelo diário (morte, perda de XP) nem citar um aviso deste vigia */
    const l = ultimoLog({ test: x => !/ALERTA: (ocioso há|script pausado há)/.test(x) });
    return `motivo não identificado; última linha do log: ${l ? l.replace(/ALERTA: /g, '').replace(/MORTE \(log do jogo\)/g, 'morte').replace(/PERDA DE XP/g, 'perda de XP').slice(0, 160) : '-'}`;
  };
  const vigiaOcio = () => {
    { const d = LS.get('dono', null); if (d && d.id !== minhaId && Date.now() - d.t < 20e3) return; } // aba em espera
    const agora = Date.now(), pausado = estaPausado(), gravado = LS.get('vigiaOcio', null), v = gravado || { ms: 0, t: agora, pausado, alerta: 0 }, dt = agora - v.t;
    const ativo = cacando() || (noBoss && !!q('.chrome-id-boss'));
    if (gravado && dt >= 0 && dt < 30e3 && v.pausado === pausado && !(ativo && v.ms > 0)) return; // amostra a cada 30 s (o ciclo roda a cada 5 s)
    const nome = nomeSemLog();
    if (ativo || v.pausado !== pausado || dt < 0 || dt > 10 * 60e3) v.ms = 0; // pausar/retomar = você estava aqui; buraco de mais de 10 min = navegador fechado ou computador dormindo
    else if (!motivoNaoOcioso(nome, agora)) v.ms += dt;
    v.t = agora; v.pausado = pausado; let msg = null;
    const pd = pausadoDesde(), ap = LS.get('avisoPausaLonga', null) || {}, pausaLivre = !(ap.p === pd && agora - ap.t < 2 * 36e5);
    if (!ativo && v.ms > 25 * 60e3 && agora - (v.alerta || 0) >= 36e5 && !motivoNaoOcioso(nome, agora) && (!pausado || pausaLivre)) {
      v.alerta = agora; msg = `ALERTA: ocioso há ${Math.floor(v.ms / 60e3)} min${nome ? ` (${nome})` : ''}: ${motivoOcioso(nome, v.ms, agora)}`; }
    else if (pausado && pd && pausaLivre && agora - pd > 30 * 60e3) msg = `ALERTA: script pausado há ${Math.floor((agora - pd) / 60e3)} min; retome ou ignore`;
    if (msg && pausado) LS.set('avisoPausaLonga', { p: pd, t: agora });
    LS.set('vigiaOcio', v); if (msg) log(msg);
  };
  /* v9.0 R-v90-3 DIAGNÓSTICO: só leitura (não grava nada, não clica). Devolve e imprime um JSON de até 1500 caracteres. */
  const diag = () => {
    const nome = nomeSemLog(), pausado = estaPausado(), pd = pausadoDesde(), caca = cacando(), cs = LS.get('cacaDoScript', {}) || {}, pz = peso(), ec = LS.get('energiaChars', {}) || {};
    const lider = emGrupo() && !souLider() ? liderAtual() : null, tipoDe = l => (EVENTOS.find(([re]) => re.test(l)) || [])[1];
    const energia = Object.fromEntries((LS.get('chars', []) || []).filter(c => c && c.nome).slice(0, 12).map(c => [c.nome, c.nome === nome && energiaMin() != null ? energiaMin() : energiaEstimada(c.nome)]));
    for (const n of Object.keys(ec).slice(0, 12)) if (!(n in energia)) energia[n] = energiaEstimada(n);
    const monta = n => { const ult = f => { const l = ultimoLog({ test: f }); return l ? l.slice(0, n) : null; };
      return JSON.stringify({ version: VERSAO, pausado, pausadoMin: pausado && pd ? Math.floor((Date.now() - pd) / 60e3) : null, personagem: nome || null, cacando: caca,
        onde: noBoss ? 'boss' : !caca ? null : String((lider ? `grupo de ${lider}` : 'caçada própria') + (cs.nome === nome && cs.fam ? `: ${cs.fam}` : '')).slice(0, 80),
        hidden: document.hidden, hasFocus: document.hasFocus(), peso: pz ? `${pz.atual}/${pz.max}` : null, energiaMin: energia, webhookLigado: webhookLigado(),
        ultimos: { morte: ult(l => tipoDe(l) === 'morte'), troca: ult(l => tipoDe(l) === 'troca'), ALERTA: ult(l => /ALERTA/.test(l)), loja: ult(l => tipoDe(l) === 'loja') } }); };
    let n = 180, t = monta(n); while (t.length > 1500 && n > 0) { n -= 20; t = monta(n); }
    console.log(t); return t;
  };
  const tick = async () => {
    if (encerrado) return; // v7.1: cópia substituída por outra mais nova
    ultimoTick = Date.now();
    try { vigiaOcio(); } catch { /* v9.0 R-v90-2: o vigia nunca derruba o ciclo */ }
    if (estaPausado()) { avisoPausaBoss(); badgePausado(); return; } // v5.8.20; v8.5 R-v85-2
    /* v5.8.15: um passo que espera algo da tela que nunca aparece prendia o ciclo para sempre (o jogo seguia caçando, o script parava: virtudes, troca, reparo). Preso há mais de 5 min: registra o último passo e recarrega a página (o mesmo recurso do vigia de 15 min). Não libera o ciclo sem recarregar, para não rodar dois ao mesmo tempo. */
    if (ocupado) { if (Date.now() - ocupadoDesde > 5 * 60e3 && Date.now() - LS.get('ultimoReload', 0) > 5 * 60e3) { log(`ciclo travado há ${Math.round((Date.now() - ocupadoDesde) / 60e3)} min (último registro antes: ${String(logAntes).slice(0, 120)}): recarregando`); LS.set('ultimoReload', Date.now()); location.reload(); } return; }
    ocupado = true; ocupadoDesde = Date.now(); cicloN++; logAntes = logs[logs.length - 1] || ''; janelasAntes = new Set(document.querySelectorAll('.gump-frame'));
    try {
      // só a aba dona da conta reconecta e entra com personagem (duas abas entrando derrubam uma à outra — código 1005)
      if (!souDono()) { badge('outra aba já controla esta conta — esta está em espera (feche-a se não for usar)'); return; }
      if (!q('.chrome-id-boss')) {
        // Tela "Welcome back / Connect" (servidor derrubou a conexão): reconecta
        const conectar = qa('button').find(b => /^(Connect|Conectar|Reconnect|Reconectar)$/i.test(b.innerText.trim()));
        if (conectar && !conectar.disabled && Date.now() - ultimaConexao > 60e3) {
          ultimaConexao = Date.now(); tentativasConexao++;
          log(`conexão caiu: reconectando (tentativa ${tentativasConexao})`);
          if (tentativasConexao > 5) { tentativasConexao = 0; LS.set('ultimoReload', Date.now()); location.reload(); return; }
          conectar.click(); await sleep(8000); return;
        }
        await entrarPersonagem(); return; // tela de personagem ou carregando
      }
      tentativasConexao = 0;
      if (!souDono()) { badge('outra aba já controla esta conta — esta está em espera'); return; }
      if (tratarFantasma()) return; // v6.7
      await tratarPrompts();
      detectarEscolhaUsuario(); // v5.9.27
      { const { h, m } = brt(); if (cfg.boss && HORAS_BOSS.includes((h + 1) % 24) && m >= 55) anotarEnergiaBoss(nomePersonagem()); } // v8.7 R-v87-4: às :55 (quem entrar depois da troca também registra)
      { const { h, m, s } = brt();
        if (cfg.boss && HORAS_BOSS.includes((h + 1) % 24) && m === 59 && s >= 25 && cacando() && Date.now() - LS.get('t.saiuPreBoss', 0) > 10 * 60e3) { // v8.4 B1 (parte4 A1): começa às :59:25 (era :59:40, depois de a janela do boss abrir às :59:30)
          const eu = personagemDoBoss(); if (eu && eu.nome === nomePersonagem()) { /* v5.8.12: sem candidato = não sai da caça */ LS.set('t.saiuPreBoss', Date.now()); log(`boss em ${60 - s} s: saindo da caça para entrar primeiro`); await sairDaCacaEsperar(); return; } } }
      if (await cuidarBoss()) { ultimoProgresso = Date.now(); return; }
      if (noBoss) { noBoss = false; LS.set('t.bossFim', Date.now()); log('boss terminou'); ticketFim(); /* v8.5 */ logResumoBoss(); /* v8.6 R-v86-7 */ ociosoDesde = Date.now() - 20e3; await reabastecer('depois do boss'); if (Date.now() - LS.get('t.coleta', 0) > 60 * 60e3) await coletarWorkers(); }
      if (!bestiarioPronto() && Date.now() - ultimaLeitura > 5 * 60e3) { ultimaLeitura = Date.now(); await lerBestiario(); return; } // v5.9.6: era 30 min (a VIP ficou 20 min parada em 04/12)
      const nome = nomePersonagem(); if (nome) { LS.set('ativo', nome); registrarSessao(nome); if (LS.get('esperarVisivel', 0) || LS.get('carregPreso', null)) { if (q('.chrome-id-boss') && !/Placing .* in the world|Colocando .* no mundo/i.test(q('main')?.innerText || '')) { LS.set('esperarVisivel', 0); LS.set('carregPreso', null); } } }
      if (nome && Date.now() - LS.get('t.tickets', 0) > 60e3) { LS.set('t.tickets', Date.now()); try { lerTickets(); } catch {} }
      if (nome) { try { await conferirTicketBoss(); } catch (e) { if (e && e.message === 'pausado') throw e; } } // v8.5 R-v85-4
      if (nome) { try { await avisoTicketsBoss(); } catch (e) { if (e && e.message === 'pausado') throw e; } } // v7.8: aviso de ticket ~60 min antes do boss
      if (nome) { try { registrarEnergia(nome); } catch {} } // v8.0: energia conhecida por personagem (escolha da troca)
      if (nome && cfg.sentinelas !== false && Date.now() - ultSentinela >= 60e3) { ultSentinela = Date.now(); try { checarSentinelas(); } catch {} } // v8.1 R7: 1x/min
      if (nome && (LS.get('energiaLog', {}).n !== nome || Date.now() - LS.get('energiaLog', {}).t > 60 * 60e3) && energiaMin() != null) { LS.set('energiaLog', { n: nome, t: Date.now() }); log(`energia de ${nome}: ${Math.floor(energiaMin() / 60)}h${String(energiaMin() % 60).padStart(2, '0')}`); } // v5.9.18: para medir gasto e recarga
      { const nvAtual = nivelPersonagem(); if (nome && nvAtual) { const cs = LS.get('chars', []), c = cs.find(x => x.nome === nome); if (c && c.nivel !== nvAtual) { c.nivel = nvAtual; LS.set('chars', cs); } } } // v5.8: o ranking do boss usa o nível de agora, não o da última tela de personagens
      try { registrarXP(); const falta = autochecar(); if (falta) badge(`⚠ jogo mudou? faltando: ${falta.join(', ')}`); } catch (e) { /* medição nunca derruba o loop */ }
      try { if (nome) checarCacaBoa(nome); } catch { /* v7.3 */ }
      ultimoProgresso = cacando() || noBoss || comprando ? Date.now() : ultimoProgresso;
      { const fl = !cacando() && emFila(); if (fl) { ultimoProgresso = Date.now(); ociosoDesde = null; if (Date.now() - LS.get('t.logFila', 0) > 10 * 60e3) { LS.set('t.logFila', Date.now()); log(`fila do servidor (${fl}): esperando, sem recarregar nem trocar`); } badge('⏳ fila do servidor: ' + fl); return; } } // v5.8.22
      // personagem do Gauntlet: 10 min antes do boss, a conta fica com o personagem de maior nível
      { const { h, m } = brt(); const chars = LS.get('chars', []); const maior = personagemDoBoss();
        if (cfg.boss && chars.length > 1 && HORAS_BOSS.includes((h + 1) % 24) && m >= (cfg.trocaBossMin ?? 56) && m < 59 && maior && nome && maior.nome !== nome && Date.now() - LS.get('ultimaTroca', 0) > 60e3) { // v5.9.9: troca para o boss só aos :56 (era :48; o boss dorme 30 s ao nascer)
          log(`boss chegando: trocando para ${maior.nome} (${bossDesempenho ? 'melhor desempenho' : 'maior nível'} com energia)`); { const fc = faltaConhecida(maior.nome); if (fc) log(`boss: ${maior.nome} tem falta de equipamento conhecida (${fc}); regra do boss mantida (maior nível com energia)`); } LS.set('antesDoBoss', { nome, ate: Date.now() + 15 * 60e3 }); LS.set('forcar', maior.nome); LS.set('ultimaTroca', Date.now()); await sairDoPersonagem(); return; } }
      // depois do boss, devolve a conta para quem estava jogando antes dele (se ainda tiver energia)
      { const ab = LS.get('antesDoBoss', null); const antes = typeof ab === 'string' ? ab : ab?.nome, ate = typeof ab === 'string' ? 0 : (ab?.ate || 0);
        if (antes && antes === nome) LS.set('antesDoBoss', null);
        // só depois que o boss começou e a janela dele fechou (antes disso, "fora da janela" é o pré-boss — bug da v5.0.10)
        else if (antes && ate && Date.now() > ate + 75 * 60e3) { LS.set('antesDoBoss', null); log(`volta pós-boss para ${antes} expirou (antiga): sigo com ${nome}`); }
        else if (antes && nome && !noBoss && (Date.now() > ate || (Date.now() - LS.get('t.bossFim', 0) > 60e3 && Date.now() - LS.get('t.bossFim', 0) < 30 * 60e3)) && (!janelaBoss() || Date.now() - LS.get('t.bossFim', 0) < 30 * 60e3) && Date.now() - LS.get('ultimaTroca', 0) > (cfg.intervaloTroca || 3) * 60e3) {
          const z = LS.get('zerados', {})[antes]; LS.set('antesDoBoss', null);
          { const em = energiaMin(); if ((em ?? 0) > (cfg.energiaFicarPosBoss ?? 60)) { log(`boss passou: ${nome} tem ${Math.floor(em / 60)}h${String(em % 60).padStart(2, '0')} de energia, joga até acabar e depois segue o revezamento (não volto para ${antes})`); return; } } // v5.9.18: regra do usuário (05/12)
          if (grupoDoUsuario()) { log(`boss passou: ${nome} está no grupo que você escolheu (${liderAtual()}), fico com ele em vez de voltar para ${antes}`); return; } // v5.9.17
          if (!(z > Date.now() - 6 * 36e5)) { log(`boss passou: voltando para ${antes}`); LS.set('forcar', antes); LS.set('ultimaTroca', Date.now()); await sairDaCacaEsperar(); await sairDoPersonagem(); return; }
          log(`boss passou: ${antes} está sem energia, sigo com ${nome}`);
        } }
      // rotinas de tempos em tempos
      if (nome && Date.now() - LS.get('t.mortesLog', 0) > 45e3) { LS.set('t.mortesLog', Date.now()); try { await lerMortesLog(); } catch (e) { log('leitura do log de mortes falhou: ' + e.message); } }
      /* v5.5.5 DISJUNTOR DE PERDA DE XP: compara com o último valor guardado do personagem (sobrevive a trocar de caçada e de sessão). 2 mortes em 1 h (>=60% de nível) ou queda de 1 nível = para 3 h e passa a vez. */
      { const pr = progresso(); if (nome && pr != null && pr > 0) {
          const u = LS.get('prog.' + nome, null);
          if (u && u.v - pr > 2) { log(`leitura de XP impossível para ${nome} (${u.v.toFixed(2)} -> ${pr.toFixed(2)}): ignorada`); LS.set('prog.' + nome, { v: pr, t: Date.now() }); } // v5.9.2: '4893%' em 03/12 tirou o Stornhad do boss
          else if (u && Date.now() - u.t < 6 * 36e5 && pr < u.v - 0.03) {
            const pp = LS.get('perdas.' + nome, []).filter(x => Date.now() - x.t < 36e5); pp.push({ t: Date.now(), v: u.v - pr }); LS.set('perdas.' + nome, pp);
            const total = pp.reduce((a, x) => a + x.v, 0);
            LS.set('mortes.recente', Date.now());
            log(`PERDA DE XP: ${nome} caiu ${((u.v - pr) * 100).toFixed(0)}% de nível (última hora: ${(total * 100).toFixed(0)}%)`);
            if (u.v - pr >= 0.08 && u.v - pr <= 0.5) marcarPendentes(VIRT_MORTE, Date.now(), 'queda de XP típica de morte', nome); // v5.9.3: 2º caminho, se o log do jogo falhar
            if (total >= 0.6 || u.v - pr >= 1) {
              LS.set('parado.' + nome, Date.now()); log(`ALERTA: ${nome} perdeu XP demais: parando por 3 h e passando a vez`);
              if (cacando()) await sairDaCacaEsperar(); if (emGrupo()) await sairDoGrupo('perda de XP'); // v8.4 G1: grupo escolhido por você: a trava fica
              LS.set('prog.' + nome, { v: pr, t: Date.now() });
              if (LS.get('chars', []).length > 1) { LS.set('escolher', true); LS.set('ultimaTroca', Date.now()); await sairDoPersonagem(); }
              return;
            }
          }
          LS.set('prog.' + nome, { v: pr, t: Date.now() });
        }
        if (nome && LS.get('parado.' + nome, 0) > Date.now() - 3 * 36e5) { if (cacando()) await sairDaCacaEsperar(); return; } }
      /* v5.8.20 virtudes; v7.3: roda antes das rotinas que encerram o ciclo (mochila pesada, equipamento, reparo), senão a checagem periódica podia passar horas sem rodar.
         Pendência de morte primeiro (confere todas); senão a checagem periódica a cada cfg.virtudesPeriodoMin (30) min por personagem: lê o painel e só compra a que estiver desligada. */
      if (cfg.manterVirtudes !== false && nome && !noBoss) await cuidarVirtudes(nome);
      if (nome && !noBoss && await tratarPesado(nome)) return; // v7.1: mochila pesada: não caça, passa a vez
      if (nome && !noBoss) { try { await ajustarLoot(); } catch (e) { if (estaPausado() || encerrado) throw e; } } // v7.1: filtro de loot (só com o painel da caçada aberto)
      /* v5.7 EQUIPAMENTO: a cada 30 min, no login e logo depois de morrer. Sem arma/cajado/peito não caça; passa a vez. Leitura que falha não bloqueia.
         v7.4: logo depois da morte espera o jogo devolver as peças (relê a cada 60 s por até 8 min); falta real reconfere a cada 10 min. */
      if (cfg.checarEquipamento !== false && nome && await cuidarEquipamento(nome)) return;
      /* v5.7 reparo agendado a cada 3 h (a conta VIP não passa pelo reabastecimento): sai da caça só se houver peça gasta */
      if (cfg.reparar && nome && !janelaBoss() && Date.now() - LS.get('t.reparoAgendado.' + nome, 0) > 60 * 60e3) { LS.set('t.reparoAgendado.' + nome, Date.now()); const it = await lerEquipamento(); if (it && !it.leituraInvalida && (it.some(i => i.dur != null && i.durMax && i.dur / i.durMax <= (cfg.reparoMin ?? 0.15)) || (() => { const ps = it.filter(i => i.dur != null && i.durMax).map(i => i.dur / i.durMax); return ps.length && ps.reduce((a, r) => a + r, 0) / ps.length <= (cfg.reparoMedia ?? 0.35); })())) { log('reparo agendado: peças gastas (média 35% ou alguma 15%)'); await sairDaCacaEsperar(); await repararTudo(true); return; } }
      /* v5.7 PAUSA após morte: fora da caça e do grupo por pausaMorteMin */
      if (nome && LS.get('pausa.' + nome, 0) > Date.now() && (grupoDoUsuario() || (emGrupo() && cacando() && grupoConfiavel()))) { LS.set('pausa.' + nome, 0); log('pausa pós-morte dispensada: grupo bom/escolhido, sigo caçando (virtudes seguem sendo reativadas)'); } // v5.9.3
      if (nome && LS.get('pausa.' + nome, 0) > Date.now()) { if (cacando()) await sairDaCacaEsperar(); if (emGrupo() && (LS.get('pausaSair.' + nome, true) || !grupoConfiavel())) await sairDoGrupo('pausa pós-morte'); badge(`pausa após morte: volta em ${Math.ceil((LS.get('pausa.' + nome, 0) - Date.now()) / 60e3)} min`); return; }
      const quieto = quietoBoss(); // v8.4 B6: uma checagem para as rotinas longas abaixo (não gasta o relógio delas)
      if (cfg.resgatarCorreio && !quieto && Date.now() - LS.get('t.correio', 0) > 30 * 60e3) { LS.set('t.correio', Date.now()); await resgatarCorreio(); }
      if (cfg.diaria && !quieto && Date.now() - LS.get('t.diaria.' + nome, 0) > 3 * 36e5) { LS.set('t.diaria.' + nome, Date.now()); await resgatarDiaria(); }
      // estoque dos workers enche em 12 h: se passaram 8 h sem coletar e não estou em grupo, vou coletar
      // v5.9.8: a cada 30 min olha a lista de NPCs; worker pronto -> sai só da caçada (fica no grupo), coleta e volta ao líder
      if (cfg.coletarWorkers && !temVip() && !janelaBoss() && !quieto && Date.now() - LS.get('t.workersCheck', 0) > 30 * 60e3) { LS.set('t.workersCheck', Date.now());
        const prontos = await workersProntos();
        if (prontos && prontos.length) { const estavaEmGrupo = emGrupo(); log(`workers prontos para coletar: ${prontos.join(', ')}: saindo da caçada (fico no grupo) para coletar`);
          await sairDaCacaEsperar(); await coletarWorkers(prontos);
          if (estavaEmGrupo && emGrupo()) { await sleep(800); await voltarAoGrupo('coleta dos workers'); } // v8.4 S2
          return; } }
      if (cfg.coletarWorkers && !temVip() && !emGrupo() && !quieto && Date.now() - LS.get('t.coleta', 0) > 3 * 36e5) { LS.set('t.coleta', Date.now()); await sairDaCacaEsperar(); await coletarWorkers(); return; } // com VIP a coleta é automática (antes isto travava a conta VIP fora de grupo)
      if ((cfg.guildaPrioridade || cfg.focarMissoes) && !quieto && Date.now() - LS.get('t.guilda.' + nome, 0) > 20 * 60e3) { /* v5.9.21: relê também caçando no grupo de outro (a noite toda no Lizardman sem saber se a missão tinha acabado) */ LS.set('t.guilda.' + nome, Date.now()); await lerGuilda(); try { await lerAmigos(); } catch (e) { if (estaPausado()) throw e; } return; }
      if (cfg.reavaliarGrupo !== false && nome && cacando() && emGrupo() && !souLider() && !grupoDoUsuario() && !janelaBoss() && !noBoss && !semProtecao() && !temMeuNoGrupo()) {
        const { h, m } = brt(), pertoBoss = HORAS_BOSS.includes((h + 1) % 24) && m >= 45;
        const gat = LS.get('gatilhoReavaliar', null), ult = LS.get('t.reavaliar.' + nome, 0), entrou = LS.get('ultimoGrupo', {}).t || 0;
        const motivo = gat && Date.now() - gat.t < 30 * 60e3 && Date.now() - ult > 10 * 60e3 ? gat.motivo
          : Date.now() - ult > (cfg.reavaliarMin ?? 45) * 60e3 && Date.now() - entrou > 30 * 60e3 ? 'checagem periódica' : null;
        if (motivo && !pertoBoss) { LS.set('t.reavaliar.' + nome, Date.now()); LS.set('gatilhoReavaliar', null); await reavaliarGrupo(motivo); return; } } // v5.9.21
      // Missão nova da guilda: o líder da guilda troca a caçada; os outros membros seguem o grupo dele
      if (cfg.focarMissoes && !cfg.cacaFixa && cacando() && !quieto && !grupoProtegido() /* v8.4 G1 (parte4 C3): grupo/caçada sua nunca troca por missão */ && Date.now() - LS.get('t.missaoTroca', 0) > 10 * 60e3 && Date.now() - LS.get('t.missaoCheck', 0) > 2 * 60e3) {
        LS.set('t.missaoCheck', Date.now()); // checa no máximo a cada 2 min (abrir janelas a cada 5 s travava a tela)
        await abrirCaca(); await abrirGrupo();
        if (!qa('.hunt-trio-nome').length) { q('[data-hunt-toggle=caca]')?.click(); await sleep(700); } // painel com os monstros da caçada atual
        const ehLiderGuilda = !liderMissoes() || nome === liderMissoes();
        const ug = LS.get('ultimoGrupo', {}); const grupoDeMissao = emGrupo() && ug.missao && ug.lider !== nome && Date.now() - ug.t < 4 * 36e5;
        // caçada que VOCÊ abriu à mão: o script respeita por 2 h (não troca para a missão)
        const famAtual = qa('.hunt-trio-nome').map(n => familiaDoMonstro(n.innerText.trim())).find(Boolean);
        const cs = LS.get('cacaDoScript', {});
        if (famAtual && (souLider() || !emGrupo()) && Date.now() - (cs.t || 0) > 120e3 /* v5.9.28: o painel mostra a caçada anterior por alguns segundos (ZERO abriu Giant Spider e leu RATS 5 s depois) */ && !(cs.nome === nome && cs.fam === famAtual) && !(LS.get('manual', {}).nome === nome && LS.get('manual', {}).fam === famAtual)) {
          LS.set('manual', { nome, fam: famAtual, ate: Date.now() + 2 * 36e5 }); log(`caçada aberta à mão (${famAtual}): mantenho por 2 h`);
        }
        const man = LS.get('manual', {}); const respeitarManual = man.nome === nome && man.fam === famAtual && Date.now() < man.ate;
        const comMeu = cfg.juntarMeus && temMeuNoGrupo() && !souLider(); // junto com outro personagem meu que lidera: sigo ele
        if (ehLiderGuilda && !grupoDeMissao && !respeitarManual && !comMeu && !cacaAtualEhMissao()) { // já está num grupo de missão de outro jogador: fica
          const alvo = melhorCaca(nivelPersonagem() || 1);
          if (alvo?.missao && (souLider() || !emGrupo())) { // v5.8.22: não sai do grupo de outro líder para caçar a missão sozinho
            LS.set('t.missaoTroca', Date.now());
            const lider = souLider();
            log(`missão da guilda aberta (${alvo.card}): ${lider ? 'trocando a caçada do grupo' : 'saindo do grupo de fora para puxar a missão'}`);
            await sairDaCacaEsperar();
            if (!lider && emGrupo()) { q('.party-sair')?.click(); await sleep(2000); } // num grupo de outro líder não dá para trocar a caçada
            ociosoDesde = Date.now() - 20e3; falhas = cfg.tentativasAntesDeAbrir;
            await abrirGrupoProprio(nivelPersonagem() || 1); return;
          }
        }
        // membro da guilda num grupo de fora, e o líder da guilda tem grupo público: vai para o grupo dele
        if (!ehLiderGuilda && !temAmigoNoGrupo() && !(cfg.juntarMeus && temMeuNoGrupo())) {
          q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
          const card = await acharCard(liderMissoes());
          const botao = card && [...card.querySelectorAll('button')].find(b => !b.disabled);
          q('.hunt-aba[data-hunt-aba=mobs]')?.click();
          if (botao) {
            LS.set('t.missaoTroca', Date.now());
            log(`indo para o grupo de ${liderMissoes()} (líder da guilda)`);
            await sairDaCacaEsperar(); if (emGrupo()) { q('.party-sair')?.click(); await sleep(1500); }
            await abrirCaca(); q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
            const c2 = await acharCard(liderMissoes());
            [...(c2?.querySelectorAll('button') || [])].find(b => !b.disabled)?.click();
            pedidos.set(liderMissoes(), Date.now()); LS.set('ultimoGrupo', { lider: liderMissoes(), missao: true, nome, t: Date.now() }); // v8.4 G3 (parte4 M2): pedido do script, não 'escolhido por você'
            pedidoPendente = { lider: liderMissoes(), t: Date.now() }; return;
          }
        }
      }
      // Juntar meus personagens: se outro personagem meu (de prioridade maior, ou qualquer um se estou no grupo de um estranho) puxa um grupo público, vou para o dele
      if (cfg.juntarMeus && cacando() && !quieto && !temMeuNoGrupo() && !grupoDoUsuario() && !cacaSoloDoUsuario(nome) /* v8.4 B6; G1 (parte4 C2): caçada solo sua também não é largada */ && Date.now() - LS.get('t.juntarMeus', 0) > 2 * 60e3) {
        LS.set('t.juntarMeus', Date.now());
        await abrirCaca(); q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
        const lider = souLider() || !emGrupo();
        const alvo = (await todosOsCards())
          .filter(x => x.lider && semTag(x.lider) !== nome /* v8.7 R-v87-7 */ && ehMeu(x.lider) && !meuIgnorado(x.lider) /* v8.6 R-v86-4 */ && x.vagas[0] < x.vagas[1] && x.temBotao)
          .sort((a, b) => rankMeu(a.lider) - rankMeu(b.lider))
          .find(x => !lider || rankMeu(x.lider) < rankMeu(nome));
        let vale = !!alvo; // v6.1: juntar só se o grupo do meu personagem (com +25%) render pelo menos o atual; nunca sai do grupo escolhido por você
        if (alvo && grupoDoUsuario()) vale = false;
        if (alvo && vale) { const cm = await acharCard(alvo.lider), im = cm ? infoCard(cm) : null;
          if (im && im.fbMeu && !noBoss) { if (Date.now() - LS.get('t.logFbSuporte', 0) > 10 * 60e3) { LS.set('t.logFbSuporte', Date.now()); log(`suporte: ${alvo.lider} abriu Terathan ${im.dif || ''} sozinho (fallback): vou junto`); } } // v8.2 R10: sem comparar XP nem penalidade
          else if (im && (im.pen || 0) > (cfg.penMaxMeu ?? 10)) vale = false;
          else if (im && emGrupo() && !lider) { const ca = liderAtual() && await acharCard(liderAtual()), ia = ca ? infoCard(ca) : null;
            if (ia && ia.xph > im.xph * (cfg.bonusMeu ?? 1.25)) vale = false; }
          if (!vale && Date.now() - LS.get('t.logJuntarMeus', 0) > 30 * 60e3) { LS.set('t.logJuntarMeus', Date.now()); log(`não vou para o grupo de ${alvo.lider}: o grupo atual rende mais (ou a penalidade é alta)`); } }
        q('.hunt-aba[data-hunt-aba=mobs]')?.click();
        if (alvo && vale) {
          log(`juntando meus personagens: indo para o grupo de ${alvo.lider}`);
          await sairDaCacaEsperar(); if (emGrupo()) { q('.party-sair')?.click(); await sleep(1500); }
          await abrirCaca(); q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
          const c2 = await acharCard(alvo.lider);
          [...(c2?.querySelectorAll('button') || [])].find(b => !b.disabled)?.click();
          LS.set('ultimoGrupo', { lider: alvo.lider, missao: false, nome, t: Date.now() }); pedidos.set(alvo.lider, Date.now()); // v8.4 G3
          pedidoPendente = { lider: alvo.lider, t: Date.now() }; return;
        }
      }
      // Líder de grupo vazio e há grupo público de alguém da guilda: junta-se a ele (desempate pelo nome evita os dois saírem)
      if (cfg.guildaPrioridade && cacando() && !quieto && tamanhoGrupo() <= 1 && !cacaSoloDoUsuario(nome) && !grupoDoUsuario() /* v8.4 B6; G1 (parte4 C2) */ && Date.now() - LS.get('t.juntar', 0) > 5 * 60e3) {
        LS.set('t.juntar', Date.now());
        await abrirCaca(); q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
        const outro = (await todosOsCards())
          .find(x => x.lider && x.lider !== nome && ehGuilda(x.lider) && x.lider.localeCompare(nome) < 0);
        if (outro) { log(`sozinho: indo para o grupo de ${outro.lider} (guilda)`); q('.hunt-stop')?.click(); await sleep(1500); qa('button').find(b => /cancel/i.test(b.innerText) && /p[úu]blic/i.test(b.innerText))?.click(); await sleep(800); [...((await acharCard(outro.lider))?.querySelectorAll('button') || [])].find(b => !b.disabled)?.click(); pedidos.set(outro.lider, Date.now()); LS.set('ultimoGrupo', { lider: outro.lider, missao: false, nome, t: Date.now() }); /* v8.4 G3 (parte4 M2) */ pedidoPendente = { lider: outro.lider, t: Date.now() }; return; }
        q('.hunt-aba[data-hunt-aba=mobs]')?.click();
      }
      if (await semSoloNaCaca(nome)) return; // v7.7: não caça sozinho: grupo caiu para 1 (ou caçada própria) -> sai e procura grupo
      /* v5.9.15: caçando na própria caçada com menos de 3 pessoas: a lista pública só aparece fora da caçada, então a cada 15 min sai da própria
         e deixa o ciclo normal procurar grupo (missão > XP); sem grupo adequado, reabre a própria caçada (agora no nível certo) */
      if (cacando() && souLider() && lideraDupla() && tamanhoGrupo() < 2 && Date.now() - LS.get('t.trocarParaGrupo', 0) > 30 * 60e3) { LS.set('t.duplaDesiste.' + nome, Date.now()); log(`líder de dupla: ${nome} sozinho há 30 min, nenhum parceiro entrou: procuro grupos públicos por 1 h`); } // v5.9.20
      if (cacando() && souLider() && tamanhoGrupo() < 3 && !(lideraDupla() || temMeuNoGrupo()) && !cacaSoloDoUsuario(nome) /* v7.7: caçada sua não é largada */ && !noBoss && !janelaBoss() && Date.now() - LS.get('t.trocarParaGrupo', 0) > (cfg.buscaGrupoMin ?? 15) * 60e3) {
        LS.set('t.trocarParaGrupo', Date.now()); log(`caçada própria com ${tamanhoGrupo()} pessoa(s): saindo para procurar um grupo público melhor`);
        falhas = 0; await sairDaCacaEsperar(); if (emGrupo()) { q('.party-sair')?.click(); await sleep(1500); } return;
      }
      try { vetarDifAoVivo(nome); } catch { /* só registro */ } // v8.5 R-v85-1
      if (cfg.prey && cacando() && !quieto && Date.now() - LS.get('t.prey.' + nome, 0) > 30 * 60e3) { LS.set('t.prey.' + nome, Date.now()); await cuidarPrey(); }
      // grupo de estranho fácil demais (pelo rec visto ao entrar; não depende da janela de caça aberta)
      { const ug = LS.get('ultimoGrupo', {}), nv = nivelPersonagem();
        if (cfg.sairFacil === true && cacando() && emGrupo() && !souLider() && !grupoProtegido() /* v8.4 G1 (parte4 M7) */ && ug.nome === nome && !ug.amplo && ug.rec != null && nv && ug.rec < nv - (cfg.abaixoMax ?? 12) && !ehMeu(ug.lider) && !temMeuNoGrupo() && Date.now() - LS.get('t.saiuFacil', 0) > 10 * 60e3) {
          LS.set('t.saiuFacil', Date.now()); log(`grupo de ${ug.lider} fácil demais (rec ${ug.rec}, você ${nv}): saindo para uma caçada do meu nível`);
          await sairDaCacaEsperar(); q('.party-sair')?.click(); await sleep(1500); falhas = cfg.tentativasAntesDeAbrir; return; } }
      // no grupo de outro jogador: sai se a caçada ficou acima do nível
      // v5.7: líder ou sozinho: se o nível caiu (ou a caçada ficou pesada), PARA a própria caçada e deixa escolher outra do nível atual
      if (cacando() && (souLider() || !emGrupo())) { const rec = conferirCacaAtual(), nv = nivelPersonagem();
        if (rec != null && nv && rec > tetoSolo(nv) + 3 && Date.now() - LS.get('t.paroPesada', 0) > 5 * 60e3) { LS.set('t.paroPesada', Date.now()); log(`minha caçada ficou pesada (rec ${rec}, nível ${nv}): parando para escolher outra`); await sairDaCacaEsperar(); falhas = cfg.tentativasAntesDeAbrir; return; } }
      if (cacando() && emGrupo() && (!temAmigoNoGrupo() || (() => { const rr = conferirCacaAtual(), nn = nivelPersonagem(); return rr != null && nn && rr > nn + 10; })())) {
        const rec = conferirCacaAtual(), nv = nivelPersonagem();
        if (rec != null && nv && !grupoProtegido() /* v8.4 G1: era só grupoDoUsuario */ && rec > nv + cfg.margemGrupo) { /* v5.9.27: grupo escolhido por você não sai por nível */ log(`caçada do grupo acima do nível (rec ${rec}, você ${nv}): saindo do grupo`); q('.party-sair')?.click(); await sleep(1500); return; }
        if (cfg.sairFacil === true && rec != null && nv && !grupoProtegido() /* v8.4 G1 (parte4 M7) */ && rec < nv - (cfg.abaixoMax ?? 12) && !temMeuNoGrupo() && !LS.get('ultimoGrupo', {}).amplo && Date.now() - LS.get('t.saiuFacil', 0) > 10 * 60e3) { LS.set('t.saiuFacil', Date.now()); log(`caçada do grupo fácil demais (rec ${rec}, você ${nv}): saindo para uma do meu nível`); await sairDaCacaEsperar(); q('.party-sair')?.click(); await sleep(1500); return; }
      }
      const pertoDoBoss = (() => { const { h, m } = brt(); return HORAS_BOSS.includes((h + 1) % 24) && m >= 45; })();
      if (nome && await checarRendimentoBaixo(nome)) return; // v5.8.22
      /* v5.8 JUNTAR AMIGOS/GUILDA: já caçando sozinho ou só com estranhos, se um amigo/guilda/meu abrir grupo público que caiba no nível (mesmos limites do escolherGrupo), vai para ele. Não abandona grupo com 3+ pessoas que lidero; empate entre dois solitários: entra quem vem antes no alfabeto. */
      if (cfg.juntarAmigos !== false && cacando() && !noBoss && !janelaBoss() && !pertoDoBoss && !grupoDoUsuario() && !cacaSoloDoUsuario(nome) /* v8.4 G1 (parte4 C1) */ && !temAmigoNoGrupo() && !temMeuNoGrupo() && !(emGrupo() && souLider() && tamanhoGrupo() >= 3) && Date.now() - LS.get('t.juntarAmigos', 0) > 3 * 60e3) {
        LS.set('t.juntarAmigos', Date.now());
        await abrirCaca(); q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
        const alvo = await escolherGrupoTodas(nivelPersonagem() || 1, true);
        q('.hunt-aba[data-hunt-aba=mobs]')?.click();
        if (alvo && alvo.lider !== nome && (alvo.n >= 2 || alvo.lider.localeCompare(nome) < 0)) {
          log(`juntando amigos: indo para o grupo de ${alvo.lider}${alvo.meu ? ' (meu personagem)' : alvo.daGuilda ? ' (guilda)' : ' (amigo)'}: ${alvo.monstro}/${alvo.dif} rec ${alvo.rec ?? '?'} (${alvo.n}/${alvo.lim})`);
          await sairDaCacaEsperar(); if (emGrupo()) { q('.party-sair')?.click(); await sleep(1500); }
          await abrirCaca(); q('.hunt-aba[data-hunt-aba=lfg]')?.click(); await sleep(1500);
          const c2 = await acharCard(alvo.lider);
          const b2 = [...(c2?.querySelectorAll('button') || [])].find(b => !b.disabled);
          if (b2) { b2.click(); pedidos.set(alvo.lider, Date.now()); LS.set('ultimoGrupo', { lider: alvo.lider, missao: !!alvo.missao, rec: alvo.rec, nome, t: Date.now() }); pedidoPendente = { lider: alvo.lider, t: Date.now() }; }
          return;
        }
      }
      if (Date.now() - ultimoSup > 60e3 && !quieto) { // v8.4 B6: perto do boss nem lê os suprimentos (abre o painel)
        ultimoSup = Date.now();
        const sup = await lerSuprimentos(); registrarConsumo(sup);
        // essencial acabando no meio da caça -> sai e compra; o resto espera estar fora do grupo
        if (vipFicaNaCacada()) { if (await cuidarSupVip(nome, sup)) return; } // v8.8 R-v88-1/2: VIP caçando não sai para comprar
        else { zerarContagemVip(nome); if (precisaRepor(sup, true) && await reabastecer(motivoReab('item essencial acabando: '))) return; }
        if (!emGrupo() && !cacando() && precisaRepor(sup, false) && await reabastecer(motivoReab('fora do grupo: '))) return;
      }
      // só segura a troca enquanto o boss está para nascer ou vivo; depois que ele morre, troca na hora
      // nos minutos antes do boss, o personagem do Gauntlet espera aqui mesmo sem energia (não volta para o outro)
      const esperaBoss = (() => { if (!cfg.boss) return false; const { h, m } = brt(); if (!HORAS_BOSS.includes((h + 1) % 24) || m < 48) return false;
        const maior = personagemDoBoss(); return !!maior && maior.nome === nomePersonagem(); })();
      const bossAgora = esperaBoss || janelaBoss() && (noBoss || (tentBoss < 6 && (!!q('[data-boss-entrar]') || brt().m >= 59 || brt().m < 2))); // boss sem tickets (Dark Father) não segura a troca
      if (cfg.trocarPersonagem && energiaZerada() && !bossAgora) { await trocarPersonagem(); if (q('.chrome-id-boss')) marcarParada('descansando por energia'); return; }
      if (energiaZerada() || descansando()) {
        marcarParada('descansando por energia');
        if (cfg.trocarPersonagem && !bossAgora && nome && outrosDisponiveis(nome).length && LS.get('chars', []).length > 1) { await trocarPersonagem(); if (!q('.chrome-id-boss')) return; } // v7.5: retenta a troca a cada 3 min (intervaloTroca) enquanto descansa
        const mn = energiaMinima(nome); if (descansando.avisado !== mn) { log(`descansando até ter ${mn} min de energia${mn < (+cfg.energiaMinimaVoltar || 60) ? ' (nenhum outro personagem disponível na rotação)' : ''}`); descansando.avisado = mn; }
        return;
      }
      descansando.avisado = false;
      await cuidarCaca();
    } catch (e) { if (encerrado) { /* v7.1: cópia encerrada */ } else if (e && e.message === 'pausado') badgePausado(); else log('erro: ' + e.message); }
    finally { ocupado = false; try { fecharJanelasDoScript(janelasAntes); } catch {} }
  };

  /* ===== TICK (selo, vigia e amostra do diário) ===== */
  let el = null, rapido = null;
  function badge(msg, vermelho = false) {
    if (!document.body) return;
    if (!el) {
      el = document.getElementById('uoauto-badge') || document.createElement('div');
      el.id = 'uoauto-badge';
      el.style.cssText = 'position:fixed;left:8px;bottom:64px;z-index:99999;background:rgba(20,10,5,.88);color:#e8c56a;font:11px sans-serif;padding:4px 8px;border:1px solid #8a6a2a;border-radius:4px;max-width:300px;cursor:pointer';
      el.title = 'UO Idle Auto — clique para pausar/retomar';
      el.onclick = () => estaPausado() ? window.__uoAuto.retomar() : window.__uoAuto.pausar(); // v5.8.20: pausa gravada, sobrevive a recarga
      document.body.appendChild(el);
    }
    el.style.background = vermelho ? 'rgba(170,20,20,.95)' : 'rgba(20,10,5,.88)'; el.style.color = vermelho ? '#fff' : '#e8c56a'; // v8.5 R-v85-2
    el.textContent = '🤖 ' + msg;
    if (vermelho && estaPausado()) { /* v8.6 R-v86-6: só o clique retoma (mesmo caminho do selo); o script nunca retoma sozinho */
      const b = document.createElement('span'); b.id = 'uoauto-retomar'; b.textContent = 'retomar agora'; b.style.cssText = 'margin-left:6px;text-decoration:underline;font-weight:bold;cursor:pointer';
      b.onclick = ev => { ev.stopPropagation(); if (estaPausado()) window.__uoAuto.retomar(); }; el.append(' ', b); }
  }

  // Vigia: se travar (sem progresso, carregamento preso ou o loop parado), recarrega a página
  /* v7.5: parada legítima (o script segurou a caçada de propósito): o vigia não recarrega por '15 min sem caçar' */
  let paradaLeg = null;
  function marcarParada(m) { paradaLeg = { m, t: Date.now() }; }
  const motivoParadaLegitima = () => {
    const agora = Date.now(), nome = q('.chrome-id-boss') ? nomePersonagem() : '';
    if (nome) {
      if (energiaZerada() || descansando()) return 'descansando por energia';
      if (LS.get('consertando.' + nome, 0) > agora - 10 * 60e3) return 'reparo em andamento';
      if (LS.get('semEquip.' + nome, 0) > agora - 2 * 36e5 || LS.get('faltaEp.' + nome, null) || LS.get('equipEspera.' + nome, 0)) return 'sem equipamento';
      if (LS.get('pausa.' + nome, 0) > agora) return 'pausa de morte';
      if (pesadoAtivo(nome)) return 'mochila pesada';
      if (LS.get('parado.' + nome, 0) > agora - 3 * 36e5) return 'parado por perda de XP';
      if (soloProibido(nome) && LS.get('semGrupoEspera.' + nome, 0) > agora - 5 * 60e3 && !cacando()) return 'sem grupo (não caça sozinho)'; // v7.7
    }
    if (noBoss || janelaBoss() || pertoDoBossTp()) return 'janela do boss';
    if (agora - LS.get('t.todosBloq', 0) < 10 * 60e3) return 'todos os personagens bloqueados';
    { const tp = LS.get('trocaPend', null); if (tp && agora - (tp.t || 0) < 60 * 60e3) return 'aguardando troca'; }
    if (paradaLeg && agora - paradaLeg.t < 2 * 60e3) return paradaLeg.m;
    return null;
  };
  const carregandoMundo = () => /Placing .* in the world|Colocando .* no mundo|Reading the map|Lendo o mapa/i.test(document.querySelector('main')?.innerText || '');
  const contarCarregPreso = () => { const cp = LS.get('carregPreso', { n: 0, t: 0 }); const n = Date.now() - cp.t < 60 * 60e3 ? cp.n + 1 : 1; LS.set('carregPreso', { n, t: Date.now() });
    /* v9.0 R-v90-1: ALERTA já na 1ª vez (antes só na 2ª); no máx. 1 a cada 30 min por conta, contando as duas mensagens (a 2ª dentro do prazo fica só no log) */
    const avisa = Date.now() - LS.get('t.alertaJanela', 0) >= 30 * 60e3, pre = avisa ? 'ALERTA: ' : ''; if (avisa) LS.set('t.alertaJanela', Date.now());
    if (n >= 2) { LS.set('esperarVisivel', Date.now()); log(`${pre}o jogo não termina de carregar com a janela escondida ou minimizada (${n}ª vez): volto para a tela de personagens e só entro quando a janela estiver em primeiro plano (ou a cada 30 min)`); }
    else if (avisa) log(`${pre}carregamento preso: o jogo não carrega com a janela escondida ou minimizada: deixe a janela visível`); };
  /* v8.5 R-v85-3 RECARGA RÁPIDA NA JANELA DO BOSS (hh:58 a hh:05): jogo preso no carregamento há mais de 45 s recarrega já, com limite próprio de 90 s entre recargas (no resto do tempo
     valem os 5 min e os 10 min do vigia). Conta como 'carregamento preso': a partir da 2ª na última hora segue só a lógica de janela escondida. */
  let carregBossDesde = null;
  const janelaRecargaBoss = () => { if (!cfg.boss) return false; const { h, m } = brt(); return (HORAS_BOSS.includes((h + 1) % 24) && m >= 58) || (HORAS_BOSS.includes(h) && m < 5); };
  const recargaRapidaBoss = (semDono) => {
    if (!cfg.autoRecarregar || !timer || encerrado || estaPausado() || !janelaRecargaBoss() || !carregandoMundo()) { carregBossDesde = null; return false; }
    const d = LS.get('dono', null); if (!semDono && d && d.id !== minhaId && Date.now() - d.t < 20e3) return false; // aba em espera
    carregBossDesde ??= Date.now(); if (Date.now() - carregBossDesde <= 45e3 || Date.now() - LS.get('ultimoReload', 0) < 90e3) return false;
    const cp = LS.get('carregPreso', { n: 0, t: 0 }); if (cp.n >= 2 && Date.now() - cp.t < 60 * 60e3) return false;
    contarCarregPreso(); carregBossDesde = null; LS.set('ultimoReload', Date.now());
    log('boss: jogo travado no carregamento, recarregando rápido (janela do boss)'); location.reload(); return true;
  };
  const vigia = (semDono) => {
    if (recargaRapidaBoss(semDono)) return; // v8.5 R-v85-3
    if (!cfg.autoRecarregar || !timer || estaPausado()) return;
    const d = LS.get('dono', null); if (!semDono && d && d.id !== minhaId && Date.now() - d.t < 20e3) return; // aba em espera
    const ultRel = LS.get('ultimoReload', 0); if (Date.now() - ultRel < 10 * 60e3) return;
    const carregando = carregandoMundo();
    if (carregando) { carregandoDesde ??= Date.now(); } else carregandoDesde = null;
    const motivos = [];
    if (carregandoDesde && Date.now() - carregandoDesde > 5 * 60e3) motivos.push('carregamento preso');
    if (Date.now() - ultimoTick > 3 * 60e3) motivos.push('loop parado');
    if (!q('.chrome-id-boss') && !(Date.now() - LS.get('esperarVisivel', 0) < 6 * 36e5) && !(LS.get('trocaPend', null) && Date.now() - (LS.get('trocaPend', null).t || 0) < 60 * 60e3) && !(Date.now() - LS.get('t.todosBloq', 0) < 10 * 60e3)) { foraDoJogoDesde ??= Date.now(); /* v7.5: aguardando a troca pendente ou todos bloqueados não é travamento */ /* v5.9.21: esperando a janela ficar visível não é travamento */ if (Date.now() - foraDoJogoDesde > 10 * 60e3) motivos.push('fora do jogo há 10 min'); } else foraDoJogoDesde = null;
    const parado = q('.chrome-id-boss') && !filaRecente() && Date.now() - ultimoProgresso > 15 * 60e3;
    const leg = q('.chrome-id-boss') ? motivoParadaLegitima() : null;
    if (parado) { if (leg) { if (Date.now() - LS.get('t.logParadaLeg', 0) >= 30 * 60e3) { LS.set('t.logParadaLeg', Date.now()); log(`parada legítima (${leg}) há ${Math.round((Date.now() - ultimoProgresso) / 60e3)} min: não recarrego`); } } else motivos.push(`${Math.round((Date.now() - ultimoProgresso) / 60e3)} min sem caçar`); } // v7.5
    // bug do jogo: membro no grupo, mas o botão de teleporte/entrar na caçada não aparece. F5 resolve.
    const membroParado = q('.chrome-id-boss') && emGrupo() && !souLider() && !cacando() && !noBoss && !comprando && !janelaBoss() && !leg && !filaRecente();
    if (membroParado) { membroParadoDesde ??= Date.now(); if (Date.now() - membroParadoDesde > (grupoDoUsuario() ? (cfg.esperaGrupoUsuarioMin ?? 15) : 4) * 60e3) motivos.push('no grupo há 4 min sem entrar na caçada'); } else membroParadoDesde = null;
    if (!motivos.length) return;
    if (motivos.includes('carregamento preso')) { /* v5.9.21: janela escondida não termina de carregar o mapa (ZeMarreta ~5 h em ciclo, gastando energia) */
      contarCarregPreso(); }
    LS.set('ultimoReload', Date.now());
    log('recarregando: ' + motivos.join(', '));
    location.reload();
  };
  TW.interval(() => vigia(), 30e3);
  TW.interval(() => recargaRapidaBoss(), 5e3); // v8.5: a cada 30 s os 45 s virariam até 75 s
  let carregandoDesde = null, foraDoJogoDesde = null, membroParadoDesde = null;

  // v5.9: amostra do diário a cada minuto (independe do ciclo, roda também pausado): estado da conta e XP do personagem
  let ultAmostra = Date.now(), progAnt = null;
  const amostrarDia = () => { try { avisoPausaBoss(); } catch { /* v8.5 R-v85-2: roda também pausado */ } try {
    const d0 = LSD.get('dono', null); if (d0 && d0.id !== minhaId && Date.now() - d0.t < 20e3) return; // só a aba que controla a conta
    const agora = Date.now(), dm = Math.min((agora - ultAmostra) / 60e3, 3); ultAmostra = agora; if (dm <= 0) return;
    const man = estaPausado(), noJogo = !!q('.chrome-id-boss'), nome = noJogo ? nomePersonagem() : null, caca = !!nome && cacando();
    const est = noBoss ? 'boss' : caca ? 'cacando' : !noJogo ? 'fora do jogo/trocando' : filaRecente() ? 'fila' : energiaZerada() ? 'sem energia' : 'parado';
    const d = diaGet(), k = (man ? 'manual: ' : 'script: ') + est; d.min[k] = +((d.min[k] || 0) + dm).toFixed(2);
    if (nome) { const c = d.chars[nome] ??= { min: 0, minManual: 0, ganho: 0, ganhoManual: 0, mortes: 0 }; const p = progresso();
      if (caca) c[man ? 'minManual' : 'min'] = +((c[man ? 'minManual' : 'min'] || 0) + dm).toFixed(2);
      if (p != null) { if (progAnt && progAnt.nome === nome) { const dx = (p - progAnt.p) * 100; if (dx > -100 && dx < 100) { c[man ? 'ganhoManual' : 'ganho'] = +((c[man ? 'ganhoManual' : 'ganho'] || 0) + dx).toFixed(2); c.ganhoBase = +((c.ganhoBase || 0) + dx / (1 + bonusXP())).toFixed(2); } } c.nivelIni ??= Math.floor(p); c.nivel = Math.floor(p); progAnt = { nome, p }; } }
    diaSet(d); } catch { /* nunca derruba nada */ }
    try { resumoDiarioWebhook(); } catch { /* v7.3 */ } };
  TW.interval(amostrarDia, 60e3);

  /* ===== AVISOS / WEBHOOK (diário em texto e aviso externo) ===== */
  /* v7.3 DIÁRIO EM TEXTO: __uoAuto.resumo(3) = últimos 3 dias, uma linha por dia e personagem (nível, min de caça, XP, mortes, virtudes reativadas, reposições, alertas) */
  const diaChave = (deslocDias = 0) => { const d = new Date(); d.setDate(d.getDate() - deslocDias); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const linhaChar = (n, c) => { const min = Math.round((c.min || 0) + (c.minManual || 0)), xp = (c.ganho || 0) + (c.ganhoManual || 0);
    return `${n} nv ${c.nivelIni ?? '?'}→${c.nivel ?? '?'}, ${min} min caça, ${xp >= 0 ? '+' : ''}${xp.toFixed(1)}% XP, ${c.mortes || 0} morte(s), ${c.virtudes || 0} virtude(s) reativada(s), ${c.reposicoes || 0} reposição(ões), ${c.alertas || 0} alerta(s)`; };
  const resumoDiaTexto = (k, comAlertas = false) => { const d = LSD.get('dia.' + k, null); if (!d) return `${k}: sem registro`;
    const cs = Object.entries(d.chars || {}).filter(([n, c]) => n !== '-' || c.alertas); const linhas = cs.map(([n, c]) => '  ' + linhaChar(n === '-' ? '(sem personagem)' : n, c));
    let t = `${k}:` + (linhas.length ? '\n' + linhas.join('\n') : ' nada registrado');
    if (comAlertas && (d.alertas || []).length) t += `\n  alertas do dia (${d.alertas.length}):\n` + d.alertas.slice(-10).map(a => '   - ' + String(a).slice(0, 180)).join('\n');
    return t; };
  const resumoDias = (dias = 3) => { const n = Math.max(1, Math.min(DIAS_DIARIO, parseInt(dias, 10) || 3)), out = []; for (let i = 0; i < n; i++) out.push(resumoDiaTexto(diaChave(i))); return out.join('\n'); };

  /* v7.3 AVISO EXTERNO (webhook), DESLIGADO por padrão (cfg.webhookUrl = ''). Só texto: as linhas ALERTA do log (a mesma no máx. 1 vez a cada 30 min; no máx. 20 envios por hora)
     e um resumo diário às 07:00 BRT (dia anterior, do diário). fetch assíncrono com tempo limite de 8 s; nunca bloqueia o ciclo; falha registrada no máx. 1 vez por hora, sem repetir o envio.
     Sem @grant: se o site bloquear (CSP connect-src ou CORS), o envio falha e fica no log; a alternativa seria GM_xmlhttpRequest + @connect (decisão do usuário). */
  const webhookLigado = () => typeof cfg.webhookUrl === 'string' && /^https:\/\/\S+$/i.test(cfg.webhookUrl.trim());
  const montarEnvio = texto => { const url = cfg.webhookUrl.trim(), tipo = String(cfg.webhookTipo || 'discord').toLowerCase();
    if (tipo === 'telegram') { const b = new URLSearchParams(); b.set('chat_id', String(cfg.webhookChatId || '')); b.set('text', String(texto).slice(0, 4000)); return { url, body: b }; }
    if (tipo === 'generico' || tipo === 'genérico') return { url, body: String(texto).slice(0, 4000), headers: { 'Content-Type': 'text/plain;charset=UTF-8' } };
    const fd = new FormData(); fd.append('content', String(texto).slice(0, 1900)); return { url, body: fd }; }; // Discord: multipart (pedido simples, sem preflight de CORS)
  const enviarWebhook = async (texto, timeoutMs = 8000) => {
    if (!webhookLigado()) return { ok: false, erro: 'desligado (cfg.webhookUrl vazio ou sem https)' };
    if (typeof fetch !== 'function') return { ok: false, erro: 'fetch indisponível' };
    let env; try { env = montarEnvio(texto); } catch (e) { return { ok: false, erro: 'montagem: ' + (e?.message || e) }; }
    const tentar = async modo => { const ac = typeof AbortController === 'function' ? new AbortController() : null; const to = TW.timeout(() => { try { ac?.abort(); } catch {} }, timeoutMs);
      try { const r = await fetch(env.url, { method: 'POST', body: env.body, headers: env.headers, mode: modo, signal: ac?.signal, credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store', keepalive: true }); // v9.0: keepalive = o aviso da janela escondida sai mesmo com a recarga da página logo depois
        return modo === 'no-cors' ? { ok: true, opaco: true } : { ok: !!r.ok, status: r.status, ...(r.ok ? {} : { erro: 'HTTP ' + r.status }) }; }
      finally { TW.clear(to); } };
    try { return await tentar('cors'); }
    catch (e) { const m1 = e?.name === 'AbortError' ? 'tempo esgotado (8 s)' : String(e?.message || e); if (e?.name === 'AbortError') return { ok: false, erro: m1 };
      try { const r = await tentar('no-cors'); return { ...r, aviso: `resposta bloqueada (${m1}): enviado sem confirmação` }; } // CORS: o pedido simples sai, a resposta fica opaca
      catch (e2) { return { ok: false, erro: `${m1} / ${e2?.name === 'AbortError' ? 'tempo esgotado' : String(e2?.message || e2)} (CSP/CORS do site? veja o relatório da v7.3)` }; } }
  };
  const falhaWebhook = erro => { try { if (Date.now() - LS.get('t.webhookFalha', 0) < 36e5) return; LS.set('t.webhookFalha', Date.now()); log(`webhook falhou: ${String(erro || '?').slice(0, 160)}`); } catch {} };
  const enviarSemBloquear = texto => { try { enviarWebhook(texto).then(r => { if (!r.ok) falhaWebhook(r.erro); }, e => falhaWebhook(e?.message || e)); } catch (e) { falhaWebhook(e?.message || e); } };
  function avisarAlerta(m) {
    if (!webhookLigado()) return false; const agora = Date.now(), st = LS.get('webhook.env', { h: [], ult: {} }); st.h = (st.h || []).filter(t => agora - t < 36e5); st.ult = st.ult || {};
    for (const [k, t] of Object.entries(st.ult)) if (agora - t >= 30 * 60e3) delete st.ult[k];
    const chave = String(m).slice(0, 200); if (st.ult[chave] || st.h.length >= 20) return false;
    st.h.push(agora); st.ult[chave] = agora; LS.set('webhook.env', st);
    enviarSemBloquear(`[uoAuto] ${new Date().toLocaleTimeString('pt-BR').slice(0, 5)} ${String(m).slice(0, 1800)}`); return true;
  }
  const resumoDiarioWebhook = (forcar = false) => {
    if (!webhookLigado()) return false; const { h } = brt(), marca = diaChave(0);
    if (!forcar && (h !== 7 || LS.get('webhook.resumoDia', '') === marca)) return false;
    LS.set('webhook.resumoDia', marca); // marca antes de enviar: falha não repete em loop
    enviarSemBloquear(`[uoAuto] resumo diário (${diaChave(1)})\n${resumoDiaTexto(diaChave(1), true)}`); return true;
  };

  /* ===== API window.__uoAuto ===== */
  const api = {
    version: VERSAO, // v5.9.21: lia '5.9.17' fixo; v7.1: VERSAO (compara cópias duplicadas)
    simularMorte: (monstro = 'gargoyle') => processarMorte(nomePersonagem(), monstro, '1.000', 0, 0, true), lerMortes: lerMortesLog, lerEquipamento: async () => { await lerEquipamento(); return resumoEquip(); },
    get cfg() { return cfg; },
    set(n) { const estAntes = cfg.estoqueFixo, avisos = []; cfg = { ...cfg, ...n };
      if (n && Object.prototype.hasOwnProperty.call(n, 'estoqueFixo')) { cfg.estoqueFixo = mesclarEstoque(estAntes, n.estoqueFixo, avisos); avisos.forEach(a => log(a)); } // v8.9 R-v89-1
      save(); log('config atualizada'); if (n && Object.prototype.hasOwnProperty.call(n, 'modoObservacao')) log(`v8.1: modo observação ${cfg.modoObservacao === false ? 'DESLIGADO: veto, perfis, pausa pós-morte e aprendizado por morte agem de verdade' : 'ligado: essas regras só registram [obs]'}`); },
    start() { encerrado = false; if (!timer) { timer = TW.interval(tick, 5000); rapido = TW.interval(() => { const { h, m, s } = brt(); if ((HORAS_BOSS.includes((h + 1) % 24) && m === 59 && s >= 25) || (HORAS_BOSS.includes(h) && m === 0 && s < 40)) tick(); }, 1000); /* v8.4 B1: desde :59:25 */ log('ativo'); } }, // v7.1: 'ativo' só quando liga de fato (cópia duplicada religando não repete)
    async trocar(nome) { /* v6.2: __uoAuto.trocar('ZERO') sai do personagem atual e entra com o escolhido */ if (!nome) return 'informe o nome'; LS.set('forcar', nome); LS.set('ativo', nome); LS.set('ultimaTroca', Date.now()); log(`troca pedida pelo usuário: ${nome}`); try { await sairDaCacaEsperar(); } catch {} await sairDoPersonagem(); return 'ok'; },
    pausar() { LS.set('pausado', true); try { LS.set('pausaEstado', { t: Date.now(), cacando: !!cacando(), nome: nomePersonagem() }); } catch {} /* v7.7 */ log('pausado pelo usuário'); avisoPausaBoss(); badgePausado(); /* v8.5 */ },
    retomar() { LS.set('pausado', false); try { if (emGrupo() && !souLider() && liderAtual()) { LS.set('grupoUsuario', { lider: liderAtual(), nome: nomePersonagem(), t: Date.now() }); log(`grupo escolhido por você: ${liderAtual()} (mantenho; só saio se acabar, o líder parar ou para o boss)`); } else if (cacando() && nomePersonagem() && (souLider() || !emGrupo()) && (() => { const pe = LS.get('pausaEstado', null); return !!pe && pe.nome === nomePersonagem() && !pe.cacando; })()) { /* começou a caçada durante a pausa: é sua */ LS.set('grupoUsuario', { lider: nomePersonagem(), nome: nomePersonagem(), t: Date.now(), proprio: true }); log(`caçada própria escolhida por você (${nomePersonagem()}): mantenho, mesmo sozinho`); } } catch {} /* v7.7 */ ultimoProgresso = Date.now(); ultimoTick = Date.now(); membroParadoDesde = null; ociosoDesde = null; log('retomado pelo usuário'); badge('retomando…'); if (!timer) window.__uoAuto.start(); }, // v5.9: o tempo pausado não conta como '15 min sem caçar'
    diario: (k) => { const d = diaGet(k); const t = Object.entries(d.min).map(([e, m]) => ({ estado: e, horas: +(m / 60).toFixed(2) })); console.table(t); console.table(Object.entries(d.chars).map(([n, c]) => ({ personagem: n, nivel: c.nivel, horasCacando: +((c.min || 0) / 60).toFixed(1), horasManual: +((c.minManual || 0) / 60).toFixed(1), nivelGanhoScript: +((c.ganho || 0) / 100).toFixed(2), nivelGanhoManual: +((c.ganhoManual || 0) / 100).toFixed(2), mortes: c.mortes || 0 }))); return d; },
    dias: () => LSD.get('dias', []), _workersProntos: () => workersProntos(), _lerReparo: () => lerReparoTooltips(), espaco: () => { const t = Object.keys(localStorage).map(k => [k, (localStorage.getItem(k) || '').length]); const nosso = t.filter(([k]) => k.startsWith('uoAuto.')).reduce((a, [, n]) => a + n, 0), total = t.reduce((a, [, n]) => a + n, 0); console.table(t.filter(([k]) => k.startsWith('uoAuto.')).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, n]) => ({ chave: k, kb: +(n / 512).toFixed(1) }))); return { scriptKB: Math.round(nosso / 512), totalKB: Math.round(total / 512) }; }, podar: podarArmazenamento, _grupo: () => ({ tamanho: tamanhoGrupo(), lider: liderAtual(), souLider: souLider(), emGrupo: emGrupo() }), sessoes: (n) => sessoesDe(n), xpHora: (f, d, p = true) => xpHora(f, d, p), _lerTip: t => lerTipSessoes(t), _lerCriaturas: t => lerTipCriaturas(t), _soloEvita: (f, d, c) => soloEvita(f, d, c), coletarSessoes,
    stop() { encerrado = true; if (timer) TW.clear(timer); timer = null; if (rapido) TW.clear(rapido); rapido = null; }, // v7.1: marca 'encerrado' (o ciclo em andamento sai)
    _prompts: () => tratarPrompts(), _fantasma: tratarFantasma, _log: m => log(m), _loot: f => ajustarLoot(f), _lootAlvos: () => lootAlvos(), _peso: () => checarPeso(), _pesoGuard: n => tratarPesado(n || nomePersonagem()), _pesado: n => pesadoAtivo(n || nomePersonagem()), _compras: sup => listaDeCompras(sup || {}), _cacaInutil: (a, n) => cacaInutil(a, n), _abrirProprio: n => abrirGrupoProprio(n), _vestir: (n, i, o) => vestirDaMochila(n, i, o), _cliqueReal: el => cliqueReal(el), _fecharJanelas: antes => fecharJanelasDoScript(antes || new Set()), _ultimaEntrada: () => ultimaEntrada, _abrirMochila: () => abrirMochila(), _vestirUlt: () => vestirDaMochila.ult, _verificarEquip: () => verificarEquipamento(), _cuidarEquip: n => cuidarEquipamento(n || nomePersonagem()), _morteTs: n => morteTs(n), _semEquipAtivo: n => semEquipAtivo(n), _nomesBons: n => nomesBons(n), _precisaRepor: (sup, e) => ({ r: precisaRepor(sup, e), g: ultGatilho }), _soAtivas: soAtivas, _entrar: () => entrarPersonagem(), _rend: n => checarRendimentoBaixo(n), _valeReparar: x => valeReparar(x), _escolherTodas: (n, s, a) => escolherGrupoTodas(n, s, a), bossAlvo: () => personagemDoBoss()?.nome, _cuidarBoss: () => cuidarBoss(), _estadoBoss: () => ({ noBoss, reentradas, tentBoss }), _setNoBoss: v => { noBoss = v; ultimoDentro = Date.now(); }, _morte: (n, m) => processarMorte(n, m, 0, 0, 0, true), _difsSolo: () => difsSolo(), _hmParaTs: hm => hmParaTs(hm), _melhorCaca: n => melhorCaca(n), _infoCard: c => infoCard(c), _lerFicha: (c, d) => lerFicha(c, d), _ajustarConfirm: n => ajustarConfirmPublica(n), _detectarEscolha: () => detectarEscolhaUsuario(), _fichaAlta: (c, d, n) => fichaAlta(c, d, n), lerAmigos: () => lerAmigos(), _lerTickets: () => lerTickets(), _lerEquip: () => lerEquipamento(), _faltaConhecida: n => faltaConhecida(n), _leituraInvalida: nomes => motivoLeituraInvalida(nomes), _avisoTickets: () => avisoTicketsBoss(), _outrosDisponiveis: n => outrosDisponiveis(n), _soltarHover: el => soltarHover(el), // v7.8
    resumoMortes: (dias = 3) => resumoMortes(dias), saude: () => saude(), diag: () => diag(), /* v9.0 */ _sentinelas: () => checarSentinelas(), _lerOnde: () => lerOnde(), _testBuild: () => !!janelaTestBuild(), _motivoVeto: (f, c, d, n) => motivoVeto(f, c, d, n || nomePersonagem()), _perfil: n => perfilDe(n || nomePersonagem()), _regrasAbrir: (nv, g) => regrasAntesDeAbrir(nv, !!g), _lerSpawn: () => lerSpawnJanela(), _melhorCacaSemRegras: n => melhorCaca(n, true), // v8.1
    _fallbackTerathan: (n, nv) => diagFallback(n || nomePersonagem(), nv || nivelPersonagem()), _abrirFallback: (nv, n) => fallbackTerathan(nv || nivelPersonagem(), n || nomePersonagem()), _grupoFallback: x => fbGrupoDoMeu(x), _protegidoDeNovo: n => protegidoDeNovo(n || nomePersonagem()), _horaDF: () => horaDF(), _lerPainelBoss: () => lerPainelBoss(),
    _podeTeleportar: () => ({ ok: podeTeleportar(), motivo: motivoSemTp() }), _voltarAoGrupo: o => voltarAoGrupo(o || 'teste'), _quietoBoss: () => quietoBoss(), _vetoFixo: (f, c, d, n) => vetoFixo(f, c, d, n || nomePersonagem()), _sairDoGrupo: m => sairDoGrupo(m), _energiaMin: () => energiaMin(), _ticketsDF: n => ticketsDF(n || nomePersonagem()), _usaBandagem: () => usaBandagem(), _comprar: (npc, id, qtd, e) => comprar(npc, id, qtd, e), /* v8.4 */ _vetoDif: n => vetarDifAoVivo(n || nomePersonagem()), _avisoPausa: () => avisoPausaBoss(), _amostra: () => amostrarDia(), _recargaBoss: sd => recargaRapidaBoss(sd), _conferirTicket: () => conferirTicketBoss(), /* v8.5 */ bossVitoria: n => LS.get('bossVitoria.' + (n || nomePersonagem()), null), _municaoInutil: k => municaoInutil(k), _taxas: () => taxas(), _meuIgnorado: l => meuIgnorado(l), _nome: () => nomePersonagem(), /* v8.6 */ bossLugares: n => bossLugares(n), _lerLugar: tx => lerLugar(tx), _ehMeu: n => ehMeu(n), _elegivelBoss: c => elegivelBoss(c), _candidatoTickets: () => candidatoBossTickets()?.nome, _penTexto: tx => penTexto(tx), /* v8.7 */ /* v8.3: hora do Dark Father e leitura do painel do Doom Gauntlet (diagnóstico) */ // v8.2
    xp: resumoXP, resumo: (dias = 3) => resumoDias(dias), resumoHoras: resumoPeriodo, melhorCaca: () => melhorCaca(nivelPersonagem() || 1), coletarWorkers,
    get bestiario() { return BESTIARIO; }, lerBestiario, logs, tick,
    async testarWebhook() { /* v7.3 */ const r = await enviarWebhook(`[uoAuto] teste do aviso externo (v ${VERSAO}) ${new Date().toLocaleString('pt-BR')}`); log(`webhook: teste ${r.ok ? (r.opaco ? 'enviado (sem confirmação: resposta bloqueada pelo CORS)' : 'enviado') : 'falhou: ' + r.erro}`); return r; },
    _virt: modo => manterVirtudes(modo), _cuidarVirt: () => cuidarVirtudes(nomePersonagem()), _marcarPend: (l, o) => marcarPendentes(l || VIRT_MORTE, Date.now(), o || 'teste'), _semProtecao: () => semProtecao(), _semSoloCaca: n => semSoloNaCaca(n || nomePersonagem()), _soloProibido: n => soloProibido(n || nomePersonagem()), _semGrupoSemSolo: n => semGrupoSemSolo(n || nomePersonagem()), // v7.7
    _consumo: sup => registrarConsumo(sup), _pisoReag: () => pisoReag(), _abaixoPiso: sup => reagAbaixoPiso(sup), _cuidarCaca: () => cuidarCaca(), _ocioso: v => { ociosoDesde = v; }, _disjuntor: d => disjuntorProprio(d), _cacaBoa: n => checarCacaBoa(n || nomePersonagem()),
    _sessXP: v => { sessXP = v; }, _vigia: sd => vigia(sd), _progresso: v => { ultimoProgresso = v; }, _paradaLeg: () => motivoParadaLegitima(), _marcarParada: m => marcarParada(m), _energiaMinima: n => energiaMinima(n || nomePersonagem()), _outrosDisp: n => outrosDisponiveis(n || nomePersonagem()).map(c => c.nome), _descansando: () => descansando(), _trocar: () => trocarPersonagem(), _consertarVestir: (n, i, f) => consertarEVestir(n, i, f || ['armadura do peito']), _reparar: (a, b) => repararTudo(a, b), _mesmaPeca: (a, b) => mesmaPeca(a, b), _processarMorte: (n, m, l) => processarMorte(n, m, '1.000', 0, 0, true), _avisarAlerta: m => avisarAlerta(m), _resumoDiario: f => resumoDiarioWebhook(f), _webhook: (t, ms) => enviarWebhook(t, ms), _motivoReab: (sup, e) => (precisaRepor(sup, e) ? motivoReab(e ? 'item essencial acabando: ' : 'fora do grupo: ') : null), _reabastecer: m => reabastecer(m), _diaContar: (n, c, k) => diaContar(n, c, k),
  };
  save();
  /* v7.1: uma cópia ANTIGA instalada junto (sem esta regra) chama stop() nesta e grava a dela em window.__uoAuto. A propriedade com setter recusa versão mais antiga:
     para a antiga e religa esta. Versão igual ou mais nova é aceita (ela já parou esta pelo stop()). */
  let apiAtiva = api;
  try { Object.defineProperty(window, '__uoAuto', { configurable: true, enumerable: true, get: () => apiAtiva,
    set: v => { if (v && v !== api && apiAtiva === api && cmpVer(String(v.version || '0'), VERSAO) < 0) { try { v.stop(); } catch {} log(`cópia antiga do script (v ${v.version}) tentou assumir: mantenho a v ${VERSAO} — remova a duplicada no Tampermonkey`); api.start(); return; } apiAtiva = v; } });
  } catch { window.__uoAuto = api; }
  avisosEstoque.forEach(a => log(a)); // v8.9 R-v89-1
  if (cfgCorrompida) log(`ALERTA: configuração salva corrompida (${cfgCorrompida}): usei os padrões; o texto antigo ficou em uoAuto.cfg.corrompida`); // v8.4 H1
  try { limparNomesInvalidos(); } catch { /* v8.6 R-v86-1 */ }
  window.__uoAuto.start();
})();
