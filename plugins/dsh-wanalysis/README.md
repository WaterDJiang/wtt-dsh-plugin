<img src="src/assets/wattter-agent.png" width="48" height="48" alt="小瓦标识">

# WTT 股票分析

## 0.6.1 · DSH 0.4 模型选择

修复新建或编辑指标时策略生成模型菜单无法显示的问题。

## 0.6.0 · Agent 调用

WTT Bot 0.18.0 可查询本地快照、财务和指标，管理自选。联网更新、模型调用及保存策略逐次确认。



在 DeepSeek Harness（DSH）侧栏打开 **WTT 股票分析**，搜索一只 A 股，把行情同步到本机 SQLite，就能离线切换日、周、月、年线，查看筹码集中度、RSI支撑压力和已归档财报。

在「A 股」搜索上证指数、沪深 300 ETF（510300）或创业板 ETF（159915）；在「港股」搜索恒生指数（HSI）、恒生科技指数（HSTECH）或盈富基金（02800）。点开证券后后台下载日线，归档后可离线看日、周、月、年线、叠加均线和自定义指标，或打开「胜率」查看日线信号历史表现。指数使用原始点位，香港 ETF 支持港元柜台。

点 **指标 → 新建指标 → 预览 20 日均线示例**，即可用当前股票的数据看图，无需配置模型。要创建自己的指标，试试输入「标出 20 日均线上穿 60 日均线的日子」。生成草稿后点 **保存并显示在图上**，就能在当前股票的历史行情上查看信号。

要看已有指标，点「指标」列表中名称旁的「胜率」，也可从已显示的副图标题栏进入（窄屏点「更多」）。打开即按当前股票的日线计算。只有数值线时，可临时选择一条线上穿或下穿另一条线或固定数值，用作这次回测的买入条件。

在图表左上方打开「周期」，可选 60 分钟、日线、周线、月线、年线。首次看 60 分钟线时联网下载当前证券和复权口径的真实分钟行情，随后可离线查看；时间按交易所当地时间显示。周、月、年线由本机日线合成，首末周期仅覆盖已有交易日。

点「均线」勾选 MA5、10、20、30、60、120、250，按当前周期的收盘价计算。图上方直接点「测量」、＋、−、「最近」或「成交量」，即可操作图表。点开证券时，插件从本机最后一个交易日开始更新，包含当天的修订。只有该标的在当前复权口径下没有日线时，才下载完整历史。图底点「全部」可查看已归档的时间范围。60 分钟线按分时源的可用范围展示。

在「新建指标」或已有指标的编辑器里点「回测当前公式」，可直接验证未保存的草稿。日线回测选择代表买入的 0/1 输出或图上标记，比较每次信号次日开盘买入后第 1、5、10、20 个交易日收盘的历史盈利比例。可对照同一股票同期无条件入场的结果，查看逐笔累计胜率、有效次数和未到期次数。

切到 **港股**，搜索并点开腾讯控股（00700）等港元普通股，插件会后台保存前复权日线。已下载的港股可离线查看。

![平安银行的前复权日线。上方显示库内最新交易日，下方是已选的筹码集中度副图](assets/readme/daily-chart.png)

新建指标时，在描述里点名要参考的指标，或点「参考指标」从本机选择。生成前可移除任一参考。空白新建默认独立，保存后即使关闭参考指标也能运行。

## 安装到 DSH

第一次安装，直接使用 **方式一**。已经在 DSH 添加过 WTT 创作工作台索引的用户，可以直接用 **方式二** 搜索股票分析。两者安装同一个公开插件，任选一种即可。

### 方式一 · DSH 官方桌面入口

打开 **插件 → 添加插件 → 安装第三方插件**，粘贴整行并确认安装：

```text
github:WaterDJiang/wtt-dsh-plugin#stock-stable&path:/plugins/dsh-wanalysis
```

末尾的 `plugins/dsh-wanalysis` 指定股票分析子包。同一个 GitHub 仓库也提供创作工作台。

### 方式二 · DSH 官方「发现」

在 **插件 → 实验性插件** 中启用 **自定义插件索引**（部分版本称「自定义插件市场」）。进入 **发现 → 添加索引源**，粘贴：

```text
https://raw.githubusercontent.com/WaterDJiang/wtt-dsh-plugin/main/market/index.json
```

刷新后搜索 **WTT 股票分析**，点开详情，选择兼容版本并安装。已经添加过 WTT 索引时只需刷新。同一个索引内的插件可以分别安装、更新。[DSH 官方插件索引指南](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/guide/plugin-market.zh.md)

### 方式三 · 社区插件市场 dshmarket

在已安装 dshmarket 的 DSH 中打开 **插件 → 插件市场**。社区收录并同步到所用目录后，搜索 **WTT 股票分析** 即可安装。暂时搜不到时，可以直接使用方式一或二。[查看社区收录进度](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/19113)

### 方式四 · DSH 官方命令行

桌面版先打开一次 DeepSeek Harness 以初始化配置，再完全退出应用。执行以下命令后重新打开桌面版：

```sh
dsh plugin --profile desktop add 'github:WaterDJiang/wtt-dsh-plugin#stock-stable&path:/plugins/dsh-wanalysis'
```

使用 DSH Web 版时，安装到 Web 配置：

```sh
dsh plugin --profile web add 'github:WaterDJiang/wtt-dsh-plugin#stock-stable&path:/plugins/dsh-wanalysis'
```

要精确复现某个版本，可从市场索引的股票分析条目取该版本的 `source.commit`。例如公开版 0.5.2 对应以下安装串，在方式一或 CLI 均可使用：

```text
github:WaterDJiang/wtt-dsh-plugin#93ab8b850e3f870984578c29a377c5c06ebc739d&path:/plugins/dsh-wanalysis
```

### 方式五 · 从本地安装包安装

公开仓已经包含构建产物。有 Git 和 npm 的机器可以从股票子目录打包：

```sh
git clone --depth 1 https://github.com/WaterDJiang/wtt-dsh-plugin.git
cd wtt-dsh-plugin/plugins/dsh-wanalysis
npm pack --ignore-scripts
```

将生成的 `.tgz` 复制到目标电脑。在安装包所在目录执行下方命令（文件名以实际生成的为准）。Web 版将 `desktop` 换为 `web`。

```sh
dsh plugin --profile desktop add "$PWD/wtt-dsh-wanalysis-0.6.1.tgz"
```

### 安装后第一次打开

按宿主提示完成加载或重启，从左侧栏进入 **WTT 股票分析**。首次打开会在当前 DSH 配置下创建本机行情库，并自动下载默认股票的行情。每次打开插件都会在后台检查 A 股收藏的日线，点开的股票优先更新。已有 Wanalysis v3 行情库的用户可点击底部路径选回原文件。搜索 **000001 平安银行**，选中搜索结果，插件会自动下载并保存这只股票的日线。

## 用平安银行试一次

- **搜股票**　在搜索框输入 `000001` 或「平安银行」，点选结果。
- **取行情**　从自选或搜索结果点开一只股票，已有行情先显示，需要时后台更新。看到该股的交易日期和 K 线后，切到 **周线**。想建立整个市场的归档，可点 **同步选项 → 同步全部 A 股**。批量同步最多同时更新 3 只。收盘后再次同步时，会复用当天已完整归档的行情，只补缺少的数据。
- **看历史**　点「全部」加载本机已归档的历史，点「放大」缩短区间。拖动图底缩略图中的选区查看更早的行情，点「最近」返回末尾。
- **加副图**　点 **指标 → 算法库 → 筹码集中度**，或勾选 **RSI支撑压力**。RSI 副图在价格创新低、RSI14 未创新低的当根标出普通底背离。日线主图另标与小时线的共振。点开提示可核对日期、判断依据和原始数值。成交量也可单独开启。详见 [RSI支撑压力使用说明](docs/rsi-support-resistance.md)。
- **查财报**　点顶部的 **资料**，看最新已归档财报的报告期和公告日。

[看图操作指南](docs/first-chart.md) · [RSI支撑压力使用说明](docs/rsi-support-resistance.md) · [数据库、模型与常见问题](docs/data-and-support.md)

## 检查更新

**更新行情**只需点开股票。**升级插件**用社区市场的 **已安装 → 立即更新**（有新版时显示）。通过 GitHub 安装的用户可在原 DSH 配置中重新安装同一来源，按提示重启，核对底部数据库路径。

**0.5.2** 已迁入 WTT 插件合集。原先通过独立仓安装的用户可以在同一个 DSH 配置用上面的安装串覆盖安装，或从新的合集索引更新。包名和本机数据库配置沿用原值。

0.5.1 调整了桌面指标面板的高度，让短列表的操作按钮紧跟指标；补齐公开版图解和市场预览。包名为 `@wtt/dsh-wanalysis`，兼容宿主范围见 package.json。

[版本记录](CHANGELOG.md) · [第三方组件与声明](THIRD_PARTY_NOTICES.md)

## 桌面市场更新

社区市场 1.86.1 能提示新版，但桌面「更新」会拒绝分支加子目录的地址。遇到这个错误时，退出 DSH，在原桌面配置运行以下命令，再打开 DSH。后续仍跟踪本插件的正式分支。[市场修复进度](https://github.com/dsh-market/dsh-market/pull/1362)

```sh
dsh plugin --profile desktop add 'github:WaterDJiang/wtt-dsh-plugin#stock-stable&path:/plugins/dsh-wanalysis'
```
