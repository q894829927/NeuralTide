# Meta · 开放模型如何服务社交平台

[公司研究](索引.md) · [项目总览](../项目总览.md)

资料核对至 2026-12-27　·　日期按来源所列的公开节点记录。

**关键判断**　Meta 能让别人免费取得一部分模型权重，因为主业收入来自广告。外部团队帮助改进推理工具、移植硬件和建立标准，Meta 自己也能使用这些成果。不过，模型一旦可下载，竞争者同样可以利用它开发助手。

## 经营模式与理念

2025 年 Meta 总收入 2,009.66 亿美元，其中广告 1,961.75 亿美元，约占 97.6%。这解释了它为什么同时投资推荐、广告创作和助手分发。模型对主业的价值要看用户体验、广告效果与运行成本，下载量无法直接换算成收入。[全年业绩第 8 页](https://s21.q4cdn.com/399680738/files/doc_financials/2025/q4/Meta-12-31-2025-Exhibit-99-1-FINAL.pdf#page=8)

扎克伯格曾以 Linux 为例，主张用开放模型减少对其他平台的依赖。早年的 PyTorch、后来的 Llama 和自家应用中的 Muse 分别采用基金会治理、附带许可的权重分发、在线服务等方式。判断开放程度要落实到产品与版本。[路线说明](https://about.fb.com/news/2024/07/open-source-ai-is-the-path-forward/) [框架治理](https://about.fb.com/news/2022/09/pytorch-foundation-to-accelerate-progress-in-ai-research/) [新模型渠道](https://ai.meta.com/blog/introducing-muse-spark-msl/)

## 模型与产品时间线

| 日期 | 名称与节点 | 变化与意义 |
| --- | --- | --- |
| 2017 年初 → 2018-12-07 | PyTorch · 初版与 1.0 稳定版 | 从支持研究者快速试验，发展到让训练成果更方便地用于生产。2022 年才出现独立基金会。[工程团队回顾](https://engineering.fb.com/2018/12/07/ai-research/pytorch-developer-ecosystem-expands-1-0-stable-release/) |
| 2022-09-12 | PyTorch Foundation · 治理调整 | 将源自 Meta 的深度学习框架交由更广泛的基金会治理，让其他公司参与基础工具的演进。[公告](https://about.fb.com/news/2022/09/pytorch-foundation-to-accelerate-progress-in-ai-research/) |
| 2023-02-24 | LLaMA · 研究发布 | 首代包括 7B 至 65B 等多种规模，研究许可、逐案批准。论文于 2 月 27 日提交。[许可与申请](https://ai.meta.com/blog/large-language-model-LLaMA-meta-ai/) [论文](https://arxiv.org/abs/2302.13971) |
| 2023-04-05 | Segment Anything · 论文首版 | 用提示选择图中目标，借助标注循环收集超过十亿个分割掩码。[论文](https://arxiv.org/abs/2304.02643) |
| 2023-07-18 | Llama 2 · 发布 | 在社区许可范围内向研究和商业用户提供，微软将它接入 Azure。[联合公告](https://about.fb.com/news/2023/07/llama-2/) |
| 2024-04-18 | Llama 3、Meta AI · 上线 | 把助手带入 WhatsApp、Instagram、Messenger 和 Facebook 等既有产品。[上线说明](https://about.fb.com/news/2024/04/meta-ai-assistant-built-with-llama-3/) |
| 2024-07-23 | Llama 3.1 · 开放权重 | 提供 405B 以及更新的 70B、8B，允许开发者按资源选择规模。[模型公告](https://about.fb.com/news/2024/07/open-source-ai-is-the-path-forward/) |
| 2024-07-29 | SAM 2 · 发布 | 把交互式分割扩展到视频，支持跨帧跟踪对象。[视觉工具](https://about.fb.com/news/2024/07/our-new-ai-model-can-segment-video/) |
| 2025-04-05 | Llama 4 Scout、Maverick · 开放权重 | 两款原生多模态模型可从官网和 Hugging Face 获取。[下载公告](https://about.fb.com/ltam/news/2025/04/la-coleccion-de-modelos-llama-4-el-inicio-de-una-nueva-era-de-innovacion-multimodal-nativa-para-inteligencia-artificial/) |
| 2026-04-08 | Muse Spark · 线上发布 | 先在 Meta AI 应用和网站提供，API 面向部分用户私测。[开放范围](https://ai.meta.com/blog/introducing-muse-spark-msl/) |
| 2026-09-08 | Muse · 产品公布 | 用户授权后，个人智能体可以主动跟进目标、处理任务。与 4 月的模型名称分开记录。[产品公告](https://about.fb.com/news/2026/09/introducing-muse-personal-ai-agent/) |

## 产业影响、历史地位与争议

- **谁可以造下一代模型。** 开放权重允许资源有限的团队从已有模型开始，例子包括面向特定语言的教育内容和 Meditron 研究。大模型的影响由此延伸到母公司不直接经营的市场。[下游案例](https://about.fb.com/news/2024/05/how-companies-are-using-meta-llama/)
- **“开放”到底给了什么。** 开放源代码促进会对 Llama 2 使用“开源”一词提出异议。以 3.1 为例，许可规定发布时按前一自然月统计，若被许可方及关联方产品或服务月活超过 7 亿，须另向 Meta 申请。这个门槛不能套用到任意模型。[许可争议](https://opensource.org/blog/metas-llama-2-license-is-not-open-source) [第 2 条](https://github.com/meta-llama/llama-models/blob/main/models/llama3_1/LICENSE)
- **公开发帖与训练授权。** Meta 计划使用欧盟和欧洲经济区成年人公开分享的内容训练模型。爱尔兰数据保护委员会记录了 2024 年暂停计划、随后修改通知和反对机制的过程。公众能看见一条帖子，并不能回答作者是否愿意让模型学习它。[监管记录](https://dataprotection.ie/en/news-media/latest-news/dpc-statement-meta-ai)

## 公司关系

- **[微软](微软.md)**　Azure 分发 Llama 2，微软可以销售运行环境，Meta 获得企业用户和开发者。[合作范围](https://about.fb.com/news/2023/07/llama-2/)
- **[DeepSeek](DeepSeek.md)**　R1 蒸馏系列中的 8B、70B 分别使用 Llama 3.1 和 3.3 基座。两家公司存在明确的模型继承关系，公开材料没有由此证明商业结盟。[模型清单](https://github.com/deepseek-ai/DeepSeek-R1)
- **[Hugging Face](HuggingFace.md)**　Hub 是 Llama 4 的下载渠道，便于跟踪版本和衍生作品，模型许可仍由发布方制定。[发布页](https://about.fb.com/ltam/news/2025/04/la-coleccion-de-modelos-llama-4-el-inicio-de-una-nueva-era-de-innovacion-multimodal-nativa-para-inteligencia-artificial/)
- **[阿里巴巴](阿里巴巴.md)**　Qwen 和 Llama 同时争夺下游开发者。相同项目选择哪一方做基座，会影响后续微调、量化工具和部署服务的需求。[Hub 生态统计](https://huggingface.co/blog/state-of-open-models-summer-2026)

## 未来潜力与观察指标

如果社交应用能把分享、沟通和代办自然地连在一起，助手有机会获得高频使用。若个性化服务需要更多私人信息，用户可能收紧授权。应分别跟踪主动使用助手的留存率、广告主转化成本、衍生模型的持续更新，以及新模型提供权重还是只提供在线访问。
