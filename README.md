# Pi 扩展源码目录

此目录集中存放 Pi 相关项目，均为独立 Git 仓库。各项目保留原名、提交历史、分支、远程仓库及本地修改。本目录本身也是一个 Git 仓库（meta 仓库，托管于 [ssdiwu/pi-extensions](https://github.com/ssdiwu/pi-extensions)），只管理跨插件共享文件（`AGENTS.md`、本 README、`scripts/`、`docs/`）；各插件目录通过 `.gitignore` 排除，互不干扰。

在新机器上恢复本工作区：先克隆本 meta 仓库，再按下表逐个克隆插件仓库：

```bash
git clone https://github.com/ssdiwu/pi-extensions.git && cd pi-extensions
for repo in pi-autoname pi-daily pi-dgoal pi-di18n pi-dteam pi-dusage \
            pi-key-pool pi-marketplace pi-pdf-watermark pi-provider-ollama-cloud \
            pi-reminders pi-session-insights pi-tinyfish pi-volcengine-agent-plan; do
  git clone "https://github.com/ssdiwu/$repo.git"
done
```

历史归档：`pi-di18n` 与 `pi-dgoal` 仓库中的 `archive/*` tag 保存了已废弃的草稿与 stash 恢复点，需要时可取回。

中文使用与开发说明见各插件的 `README-zh.md`，英文入口是 `README.md`。双语维护与发布记录的共同约定见[工作区维护约定](AGENTS.md)。各插件文档变更的跨仓库一致性检查：`node scripts/check-docs-consistency.mjs`。

## 项目索引

### Pi 扩展与工具

| 项目 | 用途 |
| --- | --- |
| [pi-autoname](pi-autoname/README-zh.md) | 根据会话内容生成和更新会话名称，并显示生成进度。 |
| [pi-daily](pi-daily/README-zh.md) | 从本地 Pi 会话活动生成每日 Markdown 工作报告。 |
| [pi-dgoal](pi-dgoal/README-zh.md) | 为会话目标维护工作清单，并按需提供执行、目标检查和分阶段检查。 |
| [pi-di18n](pi-di18n/README-zh.md) | 本地化 Pi 界面、工具说明和摘要，并提供语言切换命令。 |
| [pi-dteam](pi-dteam/README-zh.md) | 让 Pi 分派模型工作者收集资料、执行任务，并按证据检查结果。 |
| [pi-dusage](pi-dusage/README-zh.md) | 查询 Codex、z.ai Coding CN、MiniMax CN 和 xAI Grok 等服务的用量与配额。 |
| [pi-key-pool](pi-key-pool/README-zh.md) | 管理 API 密钥轮换、冷却恢复、重试和提供方识别。 |
| [pi-marketplace](pi-marketplace/README-zh.md) | 搜索、审查并安装 npm 上的 Pi 包，可补充 pi.dev 信息。 |
| [pi-pdf-watermark](pi-pdf-watermark/README-zh.md) | 给 PDF 添加可调文字水印，支持居中或平铺。 |
| [pi-reminders](pi-reminders/README-zh.md) | 通过 macOS 提醒事项管理个人提醒，使用 AppleScript 命令行接口。 |
| [pi-tinyfish](pi-tinyfish/README-zh.md) | 提供基于 TinyFish 的网页搜索、抓取和目标驱动的浏览器自动化工具。 |
### 模型服务提供方扩展

| 项目 | 用途 |
| --- | --- |
| [pi-provider-ollama-cloud](pi-provider-ollama-cloud/README-zh.md) | 不依赖本地 Ollama 服务，直接连接 Ollama Cloud，并动态发现支持工具调用的模型。 |
| [pi-volcengine-agent-plan](pi-volcengine-agent-plan/README-zh.md) | 为 Pi 接入火山方舟 Agent Plan 套餐模型。 |

本目录现有 14 个 Pi 相关项目，均为独立 Git 仓库。另有 10 个上游仓库已在 GitHub 归档并从本地移除；本机对应的 `pi-sense` 和 `pi-compaction-i18n` 配置也已清理，Pi 会话记录保留。此前删除：`pi-packages-manager-fork`（2026-11-13，工作区干净，分支均已推送到远端 [ssdiwu/pi-packages-manager](https://github.com/ssdiwu/pi-packages-manager)，需要时可重新克隆）；`pi-quota-probes`（2026-11-13，临时探测目录，结论已并入 pi-dusage，无 Git 历史，删除后不可恢复）。

## 使用方式

进入具体项目后，继续使用该项目原有的 Git 和开发命令。各项目的 README、AGENTS.md 与文档仍是其工作依据。

例如查看本地化扩展的仓库状态：

```bash
cd /Users/diwu/Workspace/Codes/Githubs/pi-extensions/pi-di18n
git status
```

集中存放源码不会自动启用全部扩展。迁移验收时，`~/.pi/agent/settings.json` 中唯一的本地包是：

```text
../../Workspace/Codes/Githubs/pi-extensions/pi-di18n
```

可用 `pi list` 检查当前加载配置。本地路径包的源码和依赖由各仓库管理，`pi update --extensions` 不会替这些本地源码仓库拉取更新。

## 一致性检查

发包前可运行跨仓库文档一致性检查，它抓的是「文档说法与仓库内容不再一致」这类不会自己报错的问题：

```bash
node scripts/check-docs-consistency.mjs            # 全部仓库
node scripts/check-docs-consistency.mjs pi-daily   # 单个仓库
node scripts/check-docs-consistency.mjs --json     # 机读输出
```

检查三项：

1. **版本**：代码里硬编码的 `BUILD` / `VERSION` 常量是否等于 `package.json`。
2. **链接**：现行文档的站内链接是否指向存在的文件，含行内链接 `[x](path)` 与引用式定义 `[x]: path`；`%20` 等百分号转义会先解码，外部域名与纯锚点跳过。
3. **变更记录**：两份 changelog 是否覆盖当前版本——有该版本段，或 Unreleased 有内容。若该版本已打 Git tag，则必须有对应段。

现行文档包括各仓 `README.md`、`README-zh.md`、`README-ja.md`、`README-ko.md`、`AGENTS.md`、`doc/README.md` 与 `skills/*/SKILL.md`。历史材料（`doc/references/`、`doc/决策档案/`）不在检查范围——它们记录当时的事实，路径过时不算缺陷。

退出码：`0` 通过，`1` 发现问题，`2` 过滤参数没匹配到任何仓库（避免拼错仓库名时静默通过）。`--json` 同样在发现问题时返回 1。

已知未覆盖：代码注释里引用的文档路径（例如写在注释中的 `doc/xxx.md`）、README 正文承诺与代码行为的语义一致性、Unreleased 条目是否真对应当前版本号。这些无法机器判定，仍需人工或独立审查。

## 迁移与后续

目录迁移、活动路径修正和当前已启用扩展的加载验证已执行。具体检查结果、未通过项和独立审查状态见[迁移记录](docs/migration-2026-11-13.md)。

2026-12-04 在 Pi 1.8.0 适配版之后，对 14 个扩展做了 `507-reframe` 审视并修复其中 7 个的缺陷，发布记录、候选包与 SHA256 见 [release-candidates/pi-1.8.1](release-candidates/pi-1.8.1/README.md)。

批量状态查看、远程更新检查和安全批量更新入口属于后续阶段，目前尚未实现。后续实现需保留各仓库独立性，遇到未提交修改或分支分叉时单独报告，不能覆盖本地工作。
