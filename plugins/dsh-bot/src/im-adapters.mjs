// Apache-2.0 来源及改动见 src/vendor/ds-bot 与随包 THIRD-PARTY.txt。
import feishu from './vendor/ds-bot/im/platforms/feishu.js'
import dingtalk from './vendor/ds-bot/im/platforms/dingtalk.js'
import wecom from './vendor/ds-bot/im/platforms/wecom.js'
import qq from './vendor/ds-bot/im/platforms/qq.js'
import telegram from './vendor/ds-bot/im/platforms/telegram.js'
import discord from './vendor/ds-bot/im/platforms/discord.js'
import slack from './vendor/ds-bot/im/platforms/slack.js'
export const adapters = { feishu, dingtalk, wecom, qq, telegram, discord, slack }
