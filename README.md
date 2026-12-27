# 智潮纪元 · Neural Tide 1.2.0

在每轮三个行动内经营 AI 公司。公司的研究、报价、产品与标准会共同改变产业史。支持单人、八个六轮历史挑战和 2–8 人同步回合联机。

## 玩游戏

发行版解压后，双击同级的 `智潮纪元.exe`。无需安装游戏引擎或 Node.js。桌面程序适用于 Windows x64，未做代码签名。游戏数据保存在程序旁的 `玩家数据` 目录。关闭游戏后可以备份这整个目录。

在主菜单选择「新手指导」，从一家公司首轮的三个行动开始练习。练习局独立存储。选择「年代开局」可以从 2015 至 2026 年任一年末接手八家公司之一。离线指南在发行目录或 `docs/开局指南与公司对照.html`，可以比较 30 家公司、预览两组种子、按种子查询研究条件、对比研究路线和各档胜利门槛。页面提供规则、史料与设计参考，打开原始资料链接时需要联网。

多人游戏由桌面房主按需开启本地服务。选定总人数后，将大厅的邀请链接或二维码交给同一局域网的朋友。至少两位真人可以开始，空位由电脑接手。首次真人交计划后才开始可选计时。房间没有跨网匹配中继，请在受信任的局域网游玩。

## 1.2.0 的玩法变化

- 胜局页把前置成就、费用与二期验收放在一起。技术路线允许落后最高在售评测 3 分。商业路线看用户排名、产品结余或合格的显卡交易。产品结余扣除服务、薪资和运营费。累计出租算力满 36 点，可把当轮实际出租收入计入结余。
- 生态工程可凭开源用户第一通过。另一条路是最近两轮内有社区采用或同行衍生，且这两轮内没有受到有效谴责。新设开发者中心，开源吸引力增加 12%，社区项目的设备限制放宽一档，可与开源维护叠加。
- 每个赛道首次认证加 4 治理，后续版本加 3。按认证用户覆盖率每轮最多加 4.1 治理。治理验收要求声誉达到 45，违约影响三轮，谴责影响当轮和下一轮。降价时已获认证且收入覆盖服务成本的产品可申请公开听证。听证和验收合计 2 点行动，二期费用仍为 36M。听证只处理符合条件的降价争议，声誉、投标和违约记录仍生效。
- 自动报价会避让友好伙伴，手动调价覆盖当轮。发布新版或下架旧版会保留历代用户积累。可信达到认证线后，大型与旗舰模型在泡沫期也能免除发布事故。
- 议会每次保留至少两项常规提案。事故影响后续四轮的议程，在售未认证旗舰也会引起审查。专家同价续约一次后，合约结束时回到公开人才池。提前竞聘落选退全款并获得 2 科研。
- 电脑用完常规行动后会检查可用的免行动公司特长。OpenAI 可为新 API 推广，Hugging Face 可公开旧版。显卡供应商会为下一轮备货。每家公司的完整能力与转型条件可在开局指南查看。

载入旧局会采用当前版本的门槛和验收规则。旧单人局读取时会重新检查当轮计划。若某一步失效，确认后保留此前有效的步骤。联机房间重启时单独退回失效计划。存档仍沿用原目录。

## 从源码启动

本项目用 TypeScript、React、esbuild、WebSocket 和 Electron。开发环境为 Node.js 24，依赖版本见 `package-lock.json`。在项目根目录运行下列命令。

```powershell
npm ci
npm run check
npm test
npm run dev
```

浏览器打开终端输出的本机地址。默认仅监听本机，端口为 17862。要部署为独立局域网房主，先运行 `npm run build`，然后运行 `npm start -- --lan`。环境变量 `PORT` 可指定端口，`NT_DATA` 可指定联机存档目录，默认 `saves/rooms`。关闭服务用 Ctrl+C。电脑与手机浏览器都可连接房主提供的页面。

```powershell
npm run guide
npm run package
```

`npm run guide` 根据游戏规则和档案生成单文件 HTML 指南。`npm run package` 默认输出 `release/NeuralTide`，从本机 Electron 缓存中寻找 44.4.3 的 Windows x64 压缩包。也可设置 `NT_ELECTRON_ZIP` 指向官方 `electron-v44.4.3-win32-x64.zip`。打包脚本校验文件摘要后解压、写入程序元信息、汇总许可和封装资源。如需另选目录，先生成指南并构建，再运行 `node tools/package.mjs "输出目录"`。使用空目录或脚本上次生成的发行目录。分发时请同时携带指南和许可文本。

## 代码位置

| 路径 | 作用 |
| --- | --- |
| `src/game/engine.ts` | 创建世界，按同一轮的密封计划结算所有公司，判定终局 |
| `src/game/plan.ts` | 计划预演、费用、行动点、依赖与合法性 |
| `src/game/economy.ts`、`demand.ts`、`review.ts` | 模型配方、客户选择、经营收支、胜利工程和验收 |
| `src/game/products.ts`、`programs.ts`、`recruitment.ts` | 数据反馈、事故、自动报价、续约、社区项目和专家转会 |
| `src/game/industry.ts`、`future.ts` | 时代前沿、资本周期、标准、AGI 试验与延伸研究 |
| `src/game/cloud.ts`、`cities.ts` | 算力挂牌撮合、城市竞标和相邻分部协同 |
| `src/game/catalog.ts`、`dossiers.ts`、`history.ts`、`origins.ts` | 公司原型、来源、历史事件、科研序章 |
| `src/game/research.ts`、`studyPaths.ts` | 各项研究的前置、模型和经营指标、交叉路线及其消耗 |
| `src/game/world.ts`、`gpu.ts`、`relations.ts` | 招标、议会、显卡交易、友好、争端和降价记录 |
| `src/game/chronicle.ts`、`tools/report.ts` | 年代开局、八家公司的产业里程碑和离线对照 |
| `src/game/episodes.ts`、`scenarioStart.ts` | 历史挑战目标、交接日前的预演、星级判定 |
| `src/game/bot.ts`、`advisor.ts` | 电脑公司的行动策略、可调配方和行业建议 |
| `src/ui`、`src/main.tsx` | 园区、交互界面、经营手册、回合报告和复盘 |
| `src/network.ts`、`src/protocol.ts`、`server` | 连接、房间、席位、提交、托管、断线恢复和持久化 |
| `desktop`、`tools` | 桌面程序、本地服务器、构建与打包 |
| `public/art` | 标题、五个园区阶段、部门、人物、城市与时代图集 |

研究院的五条分支各有十阶。每局有 50 个技术节点、8 个变体和 12 个热点。前置技术和可量化的成绩决定进度，年代只用于资料索引。通过一项 AGI 试验并掌握关联分支的第八阶技术后，还能研究延伸课题。各项研究的资料链接见 `src/game/researchNotes.ts`。离线指南中「查研究条件 → 五轮练习」以 `AURORA4` 为例，演示如何用工业视觉和搜索助手分别达标，在 2016 年完成图文对齐。`npm run test:research` 会用游戏控件走完这五轮。

游戏美术与提示词见 `docs/美术来源与提示词.md`。第三方组件许可随发行版提供。

## 验证与复现

`npm test` 覆盖确定性、行动预算、市场、竞价、资产转移、年代推进、八关可达、胜利工程、八席房间、断线和限时结算等行为。界面测试依赖本机 Chrome，先执行 `npm run build`。桌面版测试可指定已打包的 exe，测试独立使用临时用户目录。`NT_TEMP` 和 `NT_SHOTS` 可以分别指定临时目录与截图目录。

```powershell
npm run test:research
npm run test:training
npm run test:finance
npm run test:strategy
npm run test:handoff
npm run test:eight
npm run test:online
npm run test:episodes
npm run test:responsive -- 1280 720
npm run test:browser -- SPRING 1 normal eco
```

`tests/browser.cjs` 的位置参数依次为种子、年内回合数 1/2/3、电脑难度 easy/normal/hard、玩家行动策略 tech/market/eco/civic/auto、截图名前缀。它从程序的真实控件下达命令，用规则引擎核对结算。可使用 `NT_COMPANY` 指定公司序号，`NT_SEATS` 指定席位，`NT_ORIGINS=1` 启用六轮序章，`NT_EXE` 指定桌面程序。联机脚本 `tests/eight.cjs`、`tests/online.cjs` 和挑战脚本 `tests/episodes.cjs` 可将 exe 路径作为首个参数。`NT_LAN=1` 让八席测试通过本机局域网地址连接。加上 `NT_FULL=1` 会用八个独立席位操作到终局，逐轮比对服务器存档与预期结算。`NT_GOLDEN=1` 可将八席测试切换至黄金时代。搭配 `NT_FULL=1` 和 `NT_MATCH_SEED=HEAR416` 可重放四家公司同轮完工的八人对局，查看 Anthropic 公开听证和普通验收的不同结果。`NT_TRADE=1` 会改为验证八人局中的显卡供货、公开友好、谴责和恢复往来。省略 exe 路径即使用浏览器测试。桌面测试用独立数据目录，`NT_QUIET_TEST=1` 可让测试保持在后台。

```powershell
$env:NT_LAN = "1"
$env:NT_FULL = "1"
$env:NT_GOLDEN = "1"
$env:NT_MATCH_SEED = "HEAR416"
npm run test:eight -- ".\release\NeuralTide\智潮纪元.exe"
```

详细模拟条件与结果见 [策略与平衡实测](docs/平衡验证.md)。[规则核实与新版实测](docs/规则核实与新版实测.md) 逐项对照了旧版规则、改动与实战回放。

```powershell
$env:FROM = "7300"
npm run balance -- 100 2 auto 8
npm run balance -- 1 2 auto 4 explain
npm run routes -- 5 2 mix 65 4
npm run routes -- 5 4 mix 65 8
```

第一条模拟命令使用八席、标准速度和自适应策略，按顺序使用 100 个世界种子。`balance` 的参数为局数、年内回合数、auto 或 fixed、席位数、可选 origins（科研序章）或 golden（黄金时代，速度为 1）。fixed 模式要求四席，每家固定不同主攻方向。

加上 `explain` 选项之后，发生二期验收失败时，逐一撤去每家对手的一步，使用其余合法计划重算。`reversible` 统计可由单次撤单改为通过的申请数，`decisive` 统计其中能让申请者当轮获胜的次数。输出同时列出各路线申请数、失败数、可逆次数和因撤单获胜的次数。听证、数据档位、事故、议会、提前竞聘和免行动特长也有独立计数。

第三条模拟命令在四席、标准速度下给 30 家公司各安排五种环境，种子偏移 65。每个初始局面轮换首席的四条指定路线和自适应策略，其他席位按自身情况决策。统计固定局面改变打法能否改变胜负，以及不同环境中的高分策略。

`routes` 的第二个参数取 1、2、3、4，依次是快速、标准、长局和黄金时代。`stages` 列出指定路线的成就、分数达标、开工、完工和重复认证情况。要重算单人开局，在 `routes` 最后附上公司原名。比如 `npm run routes -- 1 1 standard 308 4 MiniMax` 会采用单人游戏的首席身份，给出 `matchup-17-308` 在四席快速、百舸争流下的五场结局。把第二个参数改为 2 可对照标准局。策略仍由测试脚本执行。

## 年代开局的对照

在游戏主菜单进入「年代开局」，选择「2026 年末」「产品运营」，输入 `history-1003`。这一局完成了 65 项里程碑中的 62 项。OpenAI 有 44.2 万搜索用户，Anthropic 的企业 API 年收入为 21.5M，NVIDIA 累计售出 26 批显卡，阿里巴巴有 2 款同行衍生模型。试试接手阿里巴巴，在社区推广小模型，再看有多少同行采用了你的底座。

`npm run report` 使用 `docs/data` 中留存的批次生成离线报告。复测时可用下面的命令把结果输出到临时目录。两组各 200 个世界，分别从编号 0、1000 开始。每组比较五种经营方式。选中「2026 年末 → 开源衍生」可切换到「2026 新增同行衍生」，比较同一世界连续两个年末的累计差额。导出的 2026 年 CSV 同时包含累计和新增数量。

```powershell
$env:FROM = "1000"
npm run history -- 200 "$env:TEMP\neural-tide-holdout.json"
```

`NT_SEED`、`NT_POLICY` 和 `NT_SEAT` 用于指定 `npm run test:handoff` 的世界、走法和接手公司。走法依次为 `history` 产业里程碑、`strategy` 产品运营、`auto` 自由经营、`entry` 分期入场、`hold` 转折之年。公司序号从 0 开始。
