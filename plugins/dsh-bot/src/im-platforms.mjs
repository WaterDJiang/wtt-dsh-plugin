export const platforms = {
  feishu: {
    name: '飞书',
    fields: { appId: 'App ID', appSecret: 'App Secret' },
    help: '开启机器人并申请私聊、群内 @ 和发送权限。连接后在飞书选择长连接，订阅 im.message.receive_v1 并发布应用。',
    url: 'https://open.feishu.cn/app',
  },
  dingtalk: {
    name: '钉钉',
    fields: { clientId: 'Client ID / AppKey', clientSecret: 'Client Secret / AppSecret' },
    help: '创建企业内部应用，添加机器人，消息接收选择 Stream 模式，发布并设置可用范围。',
    url: 'https://open-dev.dingtalk.com/',
  },
  wecom: {
    name: '企业微信',
    fields: { botId: 'Bot ID', secret: 'Secret' },
    help: '选择智能机器人 API 模式，启用长连接。群机器人 Webhook 不适用。',
    url: 'https://work.weixin.qq.com/',
  },
  qq: {
    name: 'QQ',
    fields: { appId: 'App ID', appSecret: 'App Secret' },
    help: '使用 QQ 官方机器人，配置 IP 白名单、单聊与群 @ 事件。需账号支持 WebSocket 网关和被动回复窗口。',
    url: 'https://q.qq.com/',
  },
  telegram: {
    name: 'Telegram',
    fields: { token: 'Bot Token' },
    help: '在 BotFather 创建机器人，私聊点 Start。需停用该机器人的 Webhook 和其他轮询客户端。',
    url: 'https://t.me/BotFather',
  },
  discord: {
    name: 'Discord',
    fields: { token: 'Bot Token' },
    help: '在应用的 Bot 页面获取令牌，邀请机器人到服务器，允许查看频道和发送消息。',
    url: 'https://discord.com/developers/applications',
  },
  slack: {
    name: 'Slack',
    fields: { botToken: 'Bot Token · xoxb', appToken: 'App Token · xapp' },
    help: '启用 Socket Mode，应用令牌授权 connections:write。订阅 message.im 和 app_mention，授权 chat:write、im:history、app_mentions:read 后安装。',
    url: 'https://api.slack.com/apps',
  },
}
export const publicField = (key) => ['appId', 'clientId', 'botId'].includes(key)
