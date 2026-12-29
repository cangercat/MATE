# 模搭 MATE

简体中文 · [English](README.en.md) · [下载单文件网页](https://github.com/cangercat/MATE/releases/latest/download/MATE.html) · [下载便携包](https://github.com/cangercat/MATE/releases/latest/download/MATE.zip) · [SHA-256 校验](https://github.com/cangercat/MATE/releases/latest/download/SHA256SUMS.txt)

**Mod Alignment & Troubleshooting Engine**　·　联机前，对一下模组。

朋友都装了同一个整合包，为什么还是进不了房间？模搭可以对照 2 到 16 份 BepInEx 启动记录，找出谁的版本不同、谁遇到了加载错误。所有文件都在本机读取。

## 让 AI 帮你安装

单文件版即可比较多人的清单，无需往游戏里安装插件。

```text
请从 https://github.com/cangercat/MATE/releases/latest 下载 MATE.html，用同版 SHA256SUMS.txt 校验后单独保存，在 Chrome 或 Edge 中试跑内置四人示例并告诉我文件位置，不读取我的游戏日志。
```

## 和朋友一起排查

1. 在 Windows 或 macOS 上用 Chrome 或 Edge 打开 [MATE.html](https://github.com/cangercat/MATE/releases/latest/download/MATE.html)。点击「试用示例」查看四人队伍，不需要安装插件或注册账号。
2. 用出问题的模组配置启动一次游戏。使用 r2modman 或 Thunderstore 时，从设置中打开当前配置文件夹。手动安装时，打开对应的游戏目录。选择 `BepInEx/LogOutput.log`。界面里的「日志在哪？」也有指引。
3. 「我的记录」会直接标出明确跳过、缺少依赖或初始化失败的条目。点「分享清单」先预览，再下载 `.mate.json` 发给朋友。无需发送整个日志。
4. 在「朋友的记录」选择收到的清单，或用自己上次能正常联机的日志对照。点击「全部」搜索模组名。每条记录都有原始行号。

支持 UTF-8 文本日志和 MATE 清单，单个文件上限 32 MiB。可以直接将多份文件拖到同一张空卡片上。若有文件无法读取，本批次不会改动已有结果。

## 多人房间

1. 在文件选择器里一次选多份记录，或在双人对照下点「添加玩家」。第三份记录导入后自动显示全队对照。只有两份记录时也可点「按房主对照」。
2. 在「房主」确认用谁作参照，默认是第一份记录。展开玩家列表即可查看文件名、添加仅在本机显示的备注、替换或移除某人。移除后会按顺序重新编号。
3. 先看「待核对」，按玩家筛选可查看该玩家的异常和差异。房主自己的计数只包括自身异常。展开「查看其余」可核对其他玩家的版本和行号。
4. 点「导出报告」预览全队的 JSON。报告包含所有玩家及模组，忽略当前筛选。仅想提供自己的记录时，在玩家列表里点个人的「分享清单」。

## 怎么解读

- **先查加载错误**。两边版本一样，其中一边也可能因前置缺失而加载失败。
- **看版本差异**。比对的是插件显示名和版本文本，不能验证二进制、配置、网络或游戏构建完全一致。
- **只在一侧看到**。先核对日志是否完整，以及该模组是不是只供客户端使用。不要因为这一行就删除模组。
- **记录不足**。日志截断、条目被过滤或声明零插件时，缺少记录的模组无法判定。先检查启动配置，再让相应玩家重新提供日志。
- 日志里的 `Loading` 表示开始尝试加载。多次启动的日志只看识别到的最后一次。没有标准记录时，会提示重新选择。

解析遵循 BepInEx 日志格式，可用于《致命公司》《英灵神殿》等游戏的对应日志。不同加载器或自定义日志格式需要另行适配。没有执行任何游戏文件，也没有自动修改或同步配置。

## 隐私与分享

单文件页面完全离线，未接入上传服务。个人清单 `mate/1` 仅保留插件名、版本号、状态、行号、计数和结束标记。全队报告 `mate-party/1` 按编号记录玩家、房主和比对结果，省略本地备注、文件名和原始日志。报告不能当作个人清单导入。模组名称也可能暴露个人偏好或自定义名称，请检查预览，征得队友同意后再分享。来历不明的清单可能被修改。

## 命令行与开发

解压便携包，在含 `mate.mjs` 的目录中使用 Node.js 20 或更高版本。无需安装运行依赖。

```sh
node mate.mjs summary LogOutput.log
node mate.mjs compare LogOutput.log friend.mate.json
node mate.mjs party --host 2 mine.log host.mate.json friend.log
```

三条命令均输出 JSON。分享个人清单时使用第一条。`party` 按命令行中文件的先后顺序从 1 编号，`--host 2` 表示第二份是房主，省略时默认为 1。报告中每个模组的 `states` 按玩家顺序排列，`events` 按玩家编号给出原始行号。

在[源码仓库](https://github.com/cangercat/MATE)运行 `node build.mjs` 生成 `dist/MATE.html`，`npm test` 执行基础测试。界面验收需要先运行 `npm ci` 安装开发依赖，并在本机安装 Chrome 或 Edge，再运行 `npm run test:ui`。构建后使用 Python 3 运行 `package.py` 打包。[验证记录](VERIFICATION.md) · [样本清单](corpus.csv) · [MIT 许可](LICENSE)
