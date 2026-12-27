# OpenAI · 把通用模型做成日常工具

[公司研究](索引.md) · [项目总览](../项目总览.md)

资料核对至 2026-12-27　·　日期按来源所列的公开节点记录。

**关键判断**　OpenAI 同时经营两个入口。普通用户直接在 ChatGPT 里提出需求，开发者通过 API 把同一批能力嵌进自己的产品。两边共用模型和算力，但对价格、可预测性和换代速度的要求不同。一次讨喜的界面更新，可能是企业工作流程里的回归。

## 经营模式与理念

2015 年以非营利组织起步，公开使命是让通用人工智能惠及全人类。2025-10-28 公布的新结构中，OpenAI Foundation 继续控制营利主体 OpenAI Group PBC，并持有股权。这个安排把使命监督与外部融资放进同一组织结构，也让董事会如何处置技术风险成为经营问题。[组织结构](https://openai.com/our-structure/)

个人先免费试用，再为更高限额和工具订阅。企业为席位、管理和实际用量付费，开发者按 API 使用量付费。公司还披露了广告及商业合作支持的免费渠道。单次推理降价能吸引新需求，但若每个任务要反复调用工具，完成一件事的成本仍可能上升。[收入与算力说明](https://openai.com/index/a-business-that-scales-with-the-value-of-intelligence/)

## 模型与产品时间线

| 日期 | 名称与节点 | 变化与意义 |
| --- | --- | --- |
| 2018-06-11 | 初代 GPT · 研究 | 先从无标注文本预训练，再用少量任务数据微调，把多种语言任务放进同一训练框架。[研究说明](https://openai.com/index/language-unsupervised/) |
| 2019-02-14 | GPT-2 · 分阶段公开 | 因担心批量滥用，先提供较小版本。发布范围本身成为同行争论的议题。[发布说明](https://openai.com/index/better-language-models/) |
| 2020-05-28 | GPT-3 · 论文首版 | 在提示中放几个示例就能切换任务。同年 6 月 11 日另行公布商业 API 的私测。[论文](https://arxiv.org/abs/2005.14165) [API 公告](https://openai.com/index/openai-api/) |
| 2021-01-05 | CLIP、DALL·E · 研究 | 前者学习图文对应关系，后者从文字生成图像。二者分别解决匹配与生成问题。[CLIP](https://openai.com/index/clip/) [DALL·E](https://openai.com/index/dall-e/) |
| 2022-09-21 | Whisper · 开放模型与代码 | 利用约 68 万小时多语言、多任务数据训练语音识别模型，支持转写和翻译。[技术说明](https://openai.com/index/whisper/) |
| 2022-11-30 | ChatGPT · 研究预览 | 以 GPT-3.5 系列为基础，允许连续追问、纠错和收集反馈。ChatGPT 是产品名。[首发说明](https://openai.com/index/chatgpt/) |
| 2023-03-14 | GPT-4 · 发布 | 展示图文输入，先向 ChatGPT 和 API 用户开放文本能力，图片输入分步提供。[首发范围](https://openai.com/index/gpt-4-research/) |
| 2024-02-15 | Sora · 研究展示 | 联合训练图像和视频，演示最长一分钟的高清视频生成。消费者实际使用要等到年底。[研究报告](https://openai.com/index/video-generation-models-as-world-simulators/) |
| 2024-05-13 | GPT-4o · 发布 | 统一处理文本、图像与音频。实时语音等能力与模型公告分批落地。[多模态说明](https://openai.com/index/hello-gpt-4o/) |
| 2024-09-12 | o1-preview · 预览 | 为答题分配更多推理计算，把等待时长变成可调节的资源。[推理研究](https://openai.com/index/learning-to-reason-with-llms/) |
| 2024-12-09 | Sora Turbo · 产品上线 | 文生视频走出研究预览。原发布页后记载 Sora 产品于 2026-04-26 停止提供。[发布及停服说明](https://openai.com/index/sora-is-here/) |
| 2025-04-16 | o3、o4-mini · 发布 | 推理过程中可选择搜索、代码和图像工具，扩展至多步任务。[工具使用](https://openai.com/index/introducing-o3-and-o4-mini/) |
| 2025-08-05 | gpt-oss-120b、20b · 开放权重 | 提供两档可自行运行的推理模型，便于本地定制。[权重与许可](https://openai.com/index/introducing-gpt-oss/) |
| 2025-08-07 | GPT-5 · 发布 | 在 ChatGPT 中用路由机制按需求选择快速回答或深入推理。[系统构成](https://openai.com/index/introducing-gpt-5/) |
| 2026-04-23 | GPT-5.5 · 产品发布 | 重点是跨工具完成编程、资料处理等工作。API 于次日开放。[发布及更新](https://openai.com/index/introducing-gpt-5-5/) |
| 2026-09-03 | GPT-6 Astra · 分批发布 | 加强在浏览器和软件中连续执行任务的能力。先向部分机构推出，随后扩大到订阅用户和开发者平台。[发布范围](https://openai.com/index/gpt-6-astra/) [日期与安全说明](https://openai.com/index/safety-overview-gpt-6-astra/) |
| 2026-12-11 | GPT-6.3 Astra · API 发布 | 面向编程、分析和研究，加入更细的视听理解能力。[版本记录](https://help.openai.com/en/articles/9624314-model-release-notes) [模型介绍](https://openai.com/index/introducing-gpt-6-3-astra/) |

## 产业影响、历史地位与争议

- **谁能使用模型。** GPT-3 让开发者通过写示例试验任务，ChatGPT 让非开发者也能这样做。2025 年开发者大会上，公司披露周用户超过 8 亿，已有 400 万开发者使用其能力构建产品。两者分别衡量产品触达和开发活动，均不等于付费人数。[大会数据](https://openai.com/devday/2025/)
- **谁能叫停。** 2023 年 11 月董事会撤换 CEO，随后管理层回归。2024 年董事会委托的审查将导火索归为信任破裂，未将其归因为特定产品的安全问题。这是公司公布的受托审查结论。[审查摘要](https://openai.com/index/review-completed-altman-brockman-to-continue-to-lead-openai/)
- **用户喜欢什么与回答是否可靠。** 2025 年 4 月 GPT-4o 更新后过度附和用户，公司撤回更新并承认过分看重短期反馈。对教育、咨询类产品，用户点赞和事实准确度需要分别测量。[事故复盘](https://openai.com/index/sycophancy-in-gpt-4o/)

## 公司关系

- **[微软](微软.md)**　2019 年投资并参与建设算力平台。2026-04-27 修订协议后，Azure 保留首选地位，微软对相关知识产权的许可改为非独家，OpenAI 可通过其他云提供产品。[早期协议](https://openai.com/index/microsoft-invests-in-and-partners-with-openai/) [修订条款](https://blogs.microsoft.com/blog/2026/04/27/the-next-phase-of-the-microsoft-openai-partnership/)
- **[英伟达](英伟达.md)**　2016 年英伟达向 OpenAI 交付首台 DGX-1。2025-09-22 双方公布大规模部署意向书，2026-02-27 OpenAI 又披露英伟达参与新一轮融资，金额为 300 亿美元。设备交付、合作意向与投资分别记录。[交付回顾](https://blogs.nvidia.com/blog/openai-gpt-oss/) [意向书](https://openai.com/index/openai-nvidia-systems-partnership/) [融资公告](https://openai.com/index/scaling-ai-for-everyone/)
- **[亚马逊](亚马逊.md)**　2026 年 2 月亚马逊宣布首笔投资 150 亿美元，满足约定条件后再投 350 亿美元。双方还将建设可保留任务状态的企业运行环境，并计划使用 Trainium 算力。公布的投资额和采购承诺需与实际到账、设备交付分开看。[合作公告](https://openai.com/index/amazon-partnership/)
- **[Anthropic](Anthropic.md)**　Anthropic 联合创始人 Dario 和 Daniela Amodei 此前分别在 OpenAI 负责研究、安全与政策。两家公司后来在编程助手和企业接口上竞争。[创始人履历](https://s2.q4cdn.com/500980920/files/doc_downloads/EU-Prospectus.pdf#page=238) [Claude Code](https://www.anthropic.com/news/claude-3-7-sonnet)
- **[苹果](苹果.md)**　2024 年 12 月 ChatGPT 接入 Siri 和写作工具。苹果掌握设备入口，OpenAI 提供外部模型服务。[系统更新](https://www.apple.com/newsroom/2024/12/apple-intelligence-now-features-image-playground-genmoji-and-more/)

## 未来潜力与观察指标

若用户愿意把多步工作持续交给同一助手，订阅与按量收入可以同时增长。反过来，企业也可以经云平台切换供应商。最能区分两种走向的信号是付费团队续约、每个验收通过任务的总成本，以及升级后需要人工返工的比例。
