# UO Idle — Auto

Userscript (Tampermonkey) para o [UO Idle](https://uoidle.com/jogar).

## Instalar / atualizar
Abra o link abaixo com o Tampermonkey instalado e clique em **Install** (ou **Update**):

https://raw.githubusercontent.com/Stornhad/uoidle-auto/main/uoidle-auto.user.js

O Tampermonkey verifica atualizações sozinho (`@updateURL`).

## Comandos úteis (console da aba do jogo)
- `__uoAuto.version` — versão em uso
- `__uoAuto.xp()` — XP/h por caçada (melhores primeiro); `__uoAuto.xp('Stornhad')` filtra por personagem
- `copy(__uoAuto.logs.slice(-40).join('\n'))` — copia o log recente
- `__uoAuto.set({ chave: valor })` — muda uma configuração
- `__uoAuto.resumo(3)` — diário em texto dos últimos 3 dias (nível, minutos de caça, XP, mortes, virtudes, reposições, alertas)
- `__uoAuto.testarWebhook()` — envia uma mensagem de teste para o aviso externo (`__uoAuto.set({ webhookUrl: '...', webhookTipo: 'discord' })`; desligado por padrão)
- `JSON.parse(localStorage['uoAuto.snapEquip.Elentari'])` — último diagnóstico de equipamento faltando (v7.4: corpo, peças de equipamento da mochila e se ela abriu)
- `__uoAuto.set({ energiaMinimaSozinho: 15, mortesFamilia: 2, consertoVestirMin: 20 })` — v7.5: energia para voltar a caçar sem outro personagem disponível, mortes na família para evitá-la e intervalo do conserto+vestir (`consertoVestir: false` desliga)
