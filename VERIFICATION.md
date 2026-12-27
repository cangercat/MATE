# MATE 0.2.0 验收范围

## 多人对照

2026 年 12 月 27 日，Windows x64，Node.js 22。`npm test` 的 12 个测试均通过。多人用例覆盖切换房主、编号和源行定位、独立判断每人的加载错误、截断和零插件记录、隐藏本机备注、单人清单与全队报告的格式区分、带中文空格路径的命令行调用，以及 16 人每人 1,000 个模组的合成对照。

`node test/public.mjs` 通过 GitHub CLI 只读复查 [corpus.csv](corpus.csv) 中两组各四条公开记录。每组按样本顺序取前四条有至少五次尝试、未标记不完整的记录，逐个轮流作为房主。《致命公司》查询组出现 26 个不同的插件显示名，《英灵神殿》查询组出现 20 个。8 次比对的每位玩家事件数都与输入一致，使用清单再次对照得到相同的结果。这些记录来自不同的公开问题，不能据此推断真实联机故障诊断率。重新运行需要本机已登录的 `gh`，公开内容可能变化。

Windows 无头 Chromium 在离线模式下检查了中英文界面、明暗主题、减少动态效果、320 至 1,280 像素视口、添加和移除玩家、切换房主、按玩家筛选、损坏文件整批退回、单人和全队下载内容、搜索及预览。手动选择的文件只在本机解析。真实联机、手机触摸和实际玩家环境尚未验证。

On Windows x64, 12 parser and CLI tests passed. Offline Chromium tests covered 320–1,280 px layouts, both languages, the host selector, filtering, error recovery and export privacy. Two groups of four unrelated public records produced identical results from parsed logs and individual summaries across eight host choices. These samples do not measure live multiplayer troubleshooting accuracy.

## 0.1.0 历史记录

## 公开记录

2026 年 12 月 26 日通过本机 GitHub CLI 只读查询公开 issue 正文。检索条件为 `is:issue "BepInEx" "Chainloader" "Lethal Company" in:body` 及将游戏替换为 `Valheim` 的同一查询。游戏名是检索条件，可能仅在正文提及。仅保存公开链接和计数，详见 [corpus.csv](corpus.csv)。

| 查询 | 记录 | 有标准加载行 | 可解析清单 | 标记不完整 | 导出再导入 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Lethal Company | 53 | 38 | 38 | 5 | 38 |
| Valheim | 202 | 130 | 132 | 48 | 132 |
| 合计 | 255 | 168 | 170 | 53 | 170 |

- 168 条有标准加载行的正文均可读到加载尝试。额外两条可解析记录包含零插件或其他明确的加载器状态。其余 85 条没有足够的目标记录。
- 清单导出后再次导入，与原解析输出比较名称、版本和状态。未发现新增的单边出现或版本差异。共 4 条事件因格式过滤被忽略，界面会提示。
- 多次启动日志取最近一次，计数与汇总整篇正文中的加载行不同。已有记录会保留原始行号。
- 输入经过关键词预筛，不能据此推断任意日志的成功率。没有实际进入游戏房间，无法由这些样本测得真实联机故障诊断准确率。

## 合成测试

使用自建日志覆盖缺失依赖、跳过、旧版本、多次启动、截断、大小写、同名多版本、异常清单和 1,000 项对比。Windows 无窗口 Chromium 环境测试了断网使用、预览和下载一致、切换界面语言、搜索分页、文件损坏时保留上一次结果、窄屏布局。没有在 macOS 或真实多人会话里测试。
