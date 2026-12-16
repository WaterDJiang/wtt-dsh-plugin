# 发布检查清单

## 正式安装来源

| 包名 | 正式分支 | 仓内路径 |
| --- | --- | --- |
| `@wtt/dsh-bot` | `bot-stable` | `plugins/dsh-bot` |
| `@wtt/dsh-creation-workbench` | `workbench-stable` | `plugins/dsh-creation-workbench` |
| `@wtt/dsh-wanalysis` | `stock-stable` | `plugins/dsh-wanalysis` |
| `@wtt/dsh-course-exam` | `exam-stable` | `plugins/dsh-course-exam` |
| `@wtt/dsh-knowledge` | `knowledge-stable` | `plugins/dsh-knowledge` |

从 main 打包，再单独更新市场索引。每个索引版本固定本仓包提交。稳定分支只快进到对应包提交，安装后检查版本、来源、锁定的提交和原有数据。[安装命令](README.md#长期安装与更新)

每次发布以已验证的候选为准。按以下入口核对插件定位、实际功能、适用场景和前置条件。有偏差先修订，已准确的内容记录核对结果。

## 发布前

- [ ] 确认本次变更和受影响的旧流程。针对行为变更完成构建、回归和安装验证。仅更新仓库文档时，核对安装内容一致后可复用现有证据。
- [ ] 涉及画布读取、保存、删除或多卡渲染时，运行性能基准并比较同环境修改前候选；复核取消、恢复和后台刷新。只改文案时不增加压测。
- [ ] 检查 GitHub 仓库简介、主题，以及仓库根 README 和插件 README。首屏介绍、示例、截图、界面名称、安装步骤与当前版本一致。
- [ ] 检查插件包描述、关键词、版本和宿主兼容范围。核对所需的模型、Skill 和可选服务是否写清楚。
- [ ] 检查 WTT 自定义市场的中英文标题、描述、分类与关键词。有新版本时，核对市场条目、安装包和固定提交一致。
- [ ] 检查 DSH 社区市场的中英文描述、分类和安装来源。需要修改时，通过社区目录提交独立条目 PR。 [社区目录条目](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/blob/main/data/plugins/WaterDJiang__wtt-dsh-plugin--plugins-dsh-creation-workbench.yml)
- [ ] 检查随本次发布更新的版本说明、公告、示例及截图，逐个打开更新过的链接。
- [ ] 新增或改名的入口同步到README日常使用指南，写清位置、操作、限制和返回方式；不能只写在版本记录。首次引用与后续对话附件、隐藏与取消任务分别说明。
- [ ] 审查公开提交和安装包的文件范围，检查凭据、个人信息、私有资料及本机数据是否混入。

## 发布后

- [ ] 打开 GitHub、README 和市场入口，复核实际文案、版本和安装链接。
- [ ] 有插件版本更新时，在隔离 DSH 配置装上一公开版，保持 Host 运行，从「插件 → 发现」更新到新版本。记录 DSH 版本、插件版本和宿主提示。热更新成功后复核 Host 未重启、原画布和卡片可打开。宿主要求重启时记录原因，并验证重启后可用。
- [ ] 社区目录分别记录 PR 已提交、已合并和各镜像已同步的状态。 [国际区目录](https://awesome-dsh-plugin.com/plugins.json) · [中国区目录包](https://registry.npmmirror.com/dsh-plugin-catalog/latest)

## 社区市场桌面更新

每个新插件登记独立稳定分支和仓内子目录，长期安装使用 `github:WaterDJiang/wtt-dsh-plugin#<稳定分支>&path:/plugins/<子包>`。发布新版时，在隔离配置从上一正式版进入社区「插件市场 → 已安装」，逐行点「更新」。记录市场和宿主版本，核对原分支、锁文件提交、子目录、相邻插件和已有数据；刷新后应显示已是最新。各仓索引固定本仓正式包提交。

dshmarket 1.86.1 的官方桌面适配器会拒绝上述分支子目录更新，随后可能恢复旧版。记录补丁验收与正式市场发版状态，保留同源 CLI 更新指引。[市场修复记录](https://github.com/dsh-market/dsh-market/pull/1362)
