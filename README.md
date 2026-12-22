# UO Idle — Auto

Userscript (Tampermonkey) para o [UO Idle](https://uoidle.com/jogar).

## Instalar / atualizar
Abra o link abaixo com o Tampermonkey instalado e clique em **Install** (ou **Update**):

https://raw.githubusercontent.com/Stornhad/uoidle-auto/main/uoidle-auto.user.js

Ou cole o arquivo inteiro no lugar do script instalado no Tampermonkey e salve. Mantenha uma cópia só por navegador.

## Regras atuais (v9.0)
- **Boss do Doom Gauntlet**: entra em todos (00, 04, 08, 12, 16 e 20h, horário de Brasília). Entrar é livre e dá ouro e XP; o ticket de cada boss vai para a metade de cima em dano. Só o Dark Father (00h) pede 5 tickets, gastos ao entrar.
- **Quem vai ao boss**: o personagem de maior nível com energia, ou o que fica melhor colocado em dano (`bossPorDesempenho`, com 3 ou mais bosses registrados). `personagemGauntlet: 'Nome'` fixa um.
- **Virtudes**: Compassion, Spirituality, Honesty, Justice e Valor, nessa ordem. Valor só em quem pode ir ao boss. Só a falta de Compassion/Spirituality deixa a caçada conservadora.
- **Dificuldade**: escolhida só ao abrir a caçada; nunca muda com ela em andamento.
- **Reabastecimento por quantidade fixa** (`estoqueFixo`): completa até a meta e só sai abaixo do gatilho. Padrões (meta / gatilho): reagentes mais usados (Blood moss, Mandrake root, Nightshade, Black pearl) 2000 / 100, os outros 1500 / 100, bandagem 150 / 40, flecha e bolt 1000 / 250, Greater Mana 250 / 100, Greater Intelligence, Agility e Strength 20 / 5 (mago só Intelligence), outras poções 15 / 4. A compra relê estoque e peso a cada item e só pede o que cabe no peso livre, na ordem: mínimo de reagentes, munição e bandagem (2x o gatilho), Greater Mana, o resto deles na proporção do que falta, poções de atributo, outras poções. Mudar um item: `__uoAuto.set({ estoqueFixo: { arrow: { meta: 800, gatilho: 200 } } })`.
- **Conta VIP**: não sai da caçada para comprar nem para coletar; o jogo repõe (marque os itens em Hunting bot > VIP auto restock) e o script só sai para comprar se um item essencial ficar zerado por mais de 10 min (`vipNaoSaiParaReabastecer: false` desliga).
- **Grupo escolhido por você** é mantido. O script nunca vende, solta ou destrói itens, não usa o banco e não distribui pontos.

- **Conta parada**: mais de 25 min sem caçar gera um ALERTA com o motivo (máx. 1 por hora); script pausado há mais de 30 min também (1 por pausa, depois a cada 2 h). Janela escondida que trava o carregamento avisa já na 1ª vez.

## Avisos externos
Os ALERTAs saem no log. Para recebê-los no celular, configure um webhook em cada navegador/conta, no console da aba do jogo (F12).

**Discord**
1. No canal: Editar canal > Integrações > Webhooks > Novo webhook > Copiar URL.
2. `__uoAuto.set({ webhookTipo: 'discord', webhookUrl: 'URL_COPIADA' })`

**Telegram**
1. Fale com o @BotFather, crie um bot com `/newbot` e copie o token.
2. Mande qualquer mensagem ao seu bot, abra `https://api.telegram.org/bot<TOKEN>/getUpdates` e copie o número em `"chat":{"id":...}`.
3. `__uoAuto.set({ webhookTipo: 'telegram', webhookUrl: 'https://api.telegram.org/bot<TOKEN>/sendMessage', webhookChatId: 'NUMERO' })`

**Testar**: `__uoAuto.testarWebhook()` envia uma mensagem de teste, sem tocar no jogo; confira se ela chegou. Desligar: `__uoAuto.set({ webhookUrl: '' })`. A URL e o token são senhas: não compartilhe.

O aviso só sai com a aba do jogo aberta: com o navegador fechado ou o computador dormindo, nada é enviado.

## Comandos úteis (console da aba do jogo)
- `__uoAuto.diag()` — estado da conta num JSON curto (pausa, caçada, janela, peso, energia, últimos eventos); só leitura
- `__uoAuto.version` — versão em uso
- `__uoAuto.xp()` — XP/h por caçada (melhores primeiro); `__uoAuto.xp('Stornhad')` filtra por personagem
- `copy(__uoAuto.logs.slice(-40).join('\n'))` — copia o log recente
- `__uoAuto.set({ chave: valor })` — muda uma configuração
- `__uoAuto.bossLugares()` — lugar e dano nos últimos 20 bosses de cada personagem; `__uoAuto.bossLugares('Elentari')` filtra
- `__uoAuto.resumo(3)` — diário em texto dos últimos 3 dias (nível, minutos de caça, XP, mortes, virtudes, reposições, alertas)
- `__uoAuto.testarWebhook()` — envia uma mensagem de teste para o aviso externo (`__uoAuto.set({ webhookUrl: '...', webhookTipo: 'discord' })`; desligado por padrão)
- `JSON.parse(localStorage['uoAuto.snapEquip.Elentari'])` — último diagnóstico de equipamento faltando (v7.4: corpo, peças de equipamento da mochila e se ela abriu)
- `__uoAuto.set({ energiaMinimaSozinho: 15, mortesFamilia: 2, consertoVestirMin: 20 })` — v7.5: energia para voltar a caçar sem outro personagem disponível, mortes na família para evitá-la e intervalo do conserto+vestir (`consertoVestir: false` desliga)
