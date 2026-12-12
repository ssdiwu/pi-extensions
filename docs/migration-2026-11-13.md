# Pi 扩展目录迁移记录

## 当前状态

目录迁移、加载验证和独立审查已完成，主会话已接收机器比对结果，未发现迁移范围内的阻塞问题。本阶段覆盖此前约定的第 1～3 步；第 4 步批量管理入口尚未实现。

## 目录内容变更

- 2026-11-13：经 507 确认删除 `pi-packages-manager-fork`（工作区干净，分支均已推送到 [ssdiwu/pi-packages-manager](https://github.com/ssdiwu/pi-packages-manager)，可重新克隆）和 `pi-quota-probes`（无 Git 的临时探测目录；探测的 Codex、z.ai、MiniMax 已并入 pi-dusage，xAI Grok 另行接入，volcengine-ark-coding 经评估排除；脚本删除后不可恢复）。现余 23 个项目，总目录 README 已同步。

## 位置与改动

原位置：`/Users/diwu/Workspace/Codes/Githubs/<项目名>`。

新位置：`/Users/diwu/Workspace/Codes/Githubs/pi-extensions/<项目名>`。

- 25 个项目目录通过同卷重命名迁入，24 个独立 Git 仓库与 `pi-quota-probes` 普通目录保留。
- `~/.pi/agent/settings.json` 中两处 `pi-di18n` 来源字符串加入 `pi-extensions/`；其他配置字节保留。
- `pi-dfast`、`pi-dusage`、`pi-provider-ollama-cloud`、`pi-session-insights` 的 README 各修正一处当前安装路径。
- `pi-autoname`、`pi-dgoal`、`pi-di18n`、`pi-session-insights` 共 5 个外部工作树，通过 `git worktree repair` 修复与主仓库的连接；外部工作树本身不搬迁、不删除。
- 总目录新增 README 和本记录；原历史验证记录和测试中的示例路径保留。

没有提交、推送、拉取远程更新、安装依赖、改变扩展启用状态或合并仓库。

## 已完成验证

主会话直接核对了项目数量、24 仓 HEAD（当前提交）与机器基线一致、总目录无 `.git`、旧目录无重复残留，以及 `pi list` 解析新路径。

执行者已采集迁移前的 Git 引用、状态、差异、配置和 stash（暂存修改集合），以及目录文件清单；独立审查员已复验，主会话读取机器结果确认：25 个目录的 9,290 个非 `NM` 条目无缺失、无意外差异、无额外条目（4 份 README 按授权替换关系核验），24 仓 Git 比对无意外差异。文件内容指纹覆盖基线中的 `FILE` 项；`node_modules` 使用 `NM` 元数据与链接记录，不表示逐文件内容散列校验。

全新交互会话使用实际全局配置启动：

```bash
pi --offline --no-session --verbose
```

启动界面显示从 `pi-extensions/pi-di18n` 加载扩展，中文状态正常。原生 `/lang debug` 返回 `locale=zh-CN`、`total=10 matched=10 notFound=0`。

| 验证 | 结果 |
| --- | --- |
| pi-dgoal 的 `npm test` | 448 通过、0 失败，包含跨仓导入测试 |
| pi-dfast 的 `npm run check` | 13 通过、0 失败 |
| pi-dusage 的 `npm run check` | 8 通过、0 失败 |
| pi-session-insights 的 `npm run check` | 98 通过、0 失败 |
| pi-provider-ollama-cloud 的 `npm run check` | 未通过，TS2688：缺少 Node 类型定义 |

`pi-provider-ollama-cloud` 的迁移前依赖清单已缺少 `@types/node`；迁移未安装或升级依赖。该项目类型检查失败单列保留，不算所有项目检查通过。

## 未验证与下一阶段

没有联网核对各仓库是否落后远程，没有逐项启用并验收所有扩展功能，也没有运行全部项目的构建与打包。外部工作树已比较 Git 状态与差异，未对其中所有未跟踪文件逐字节建立基线。

下一阶段可实现统一状态查看、检查更新与明确执行的批量更新；保持有本地修改或分叉的仓库不被自动覆盖。

## 证据与恢复

持久证据已保存在本记录旁：

- [执行报告与基线](migration-2026-11-13-evidence/execution/REPORT.md)：目录与 Git 基线、配置及 README 备份、测试回执。
- [加载验证](migration-2026-11-13-evidence/loading/LOAD-VALIDATION.md)：新会话启动与原生命令诊断实录。
- [独立审查报告](migration-2026-11-13-evidence/review/审查报告.md)：附独立采集脚本、文件指纹比较与 Git 比较结果。
- [恢复说明](migration-2026-11-13-evidence/execution/RESTORE.md)：恢复前核对现状和后续修改；反向搬迁后修复工作树回链，只反向替换本次路径改动，不能用旧配置整文件覆盖当前配置。

证据中的 `/tmp/pi-migration-*` 是执行时原位置，持久副本中 `execution/`、`loading/`、`review/` 分别对应这些工作目录。原路径仅用于追溯，无需依赖临时目录继续使用项目。
