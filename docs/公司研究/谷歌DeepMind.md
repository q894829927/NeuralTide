# 谷歌 DeepMind · 科学发现与搜索生意共用一个研究体系

[公司研究](索引.md) · [项目总览](../项目总览.md)

资料核对至 2026-12-27　·　日期按来源所列的公开节点记录。

**关键判断**　谷歌能把一项研究送进全球搜索、手机和开发工具，也能把多年积累的算力投向暂时没有直接收入的科学问题。同一项能力可能带来相反的商业结果。能直接回答问题的搜索产品对用户很方便，也可能减少给外部网站带去的访问。

## 经营模式与理念

Demis Hassabis、Shane Legg 和 Mustafa Suleyman 于 2010 年创立 DeepMind，团队在 2014 年加入谷歌。[创始人回顾](https://deepmind.google/blog/from-unlikely-start-up-to-major-scientific-organisation-entering-our-tenth-year-at-deepmind/) [谷歌记录](https://blog.google/company-news/inside-google/around-the-globe/google-europe/united-kingdom/britain-tech-future/)2023-04-20 谷歌宣布将 DeepMind 与 Google Research 的 Brain 团队合并为 Google DeepMind。以下区分合并前的两条研究线，经营数据采用母公司 Alphabet 的披露。[合并公告](https://deepmind.google/blog/announcing-google-deepmind/) [Alphabet 年报](https://s206.q4cdn.com/479360582/files/doc_financials/2025/Alphabet-GOOG-_AR_2025_WO2_TRD_WR.pdf#page=68)

实验室追求通用智能和科学应用，集团通过搜索广告、云服务、订阅及开发者平台实现收益。2025 年 Alphabet 营收约 4,028 亿美元，其中谷歌广告约 2,947 亿美元。搜索助手既要留住用户，又要维持广告主付费的理由。[收入分项](https://s206.q4cdn.com/479360582/files/doc_financials/2025/Alphabet-GOOG-_AR_2025_WO2_TRD_WR.pdf#page=68)Gemini 可以进入现有产品，Gemma 可在客户自己的设备上运行。谷歌还向其他模型厂商提供 TPU 算力，能从不同技术路线的扩张中获益。[Gemini 入口](https://blog.google/innovation-and-ai/technology/ai/gemini-collection/) [Gemma 许可](https://blog.google/innovation-and-ai/technology/developers-tools/gemma-4/) [TPU 协议](https://www.anthropic.com/news/google-broadcom-partnership-compute)

## 模型与产品时间线

| 日期 | 名称与节点 | 变化与意义 |
| --- | --- | --- |
| 2016-03 | AlphaGo · 公开对局 | DeepMind 把神经网络与搜索结合，以 4 比 1 击败李世石。此处记录五番棋，早先已有对樊麾的比赛。[比赛史](https://deepmind.google/research/alphago/) |
| 2017-06-12 | Transformer · 论文首版 | 谷歌研究人员用注意力机制处理序列，减少按时间步串行训练的限制。[原论文](https://arxiv.org/abs/1706.03762) |
| 2018-10-11 | BERT · 论文首版 | 谷歌团队通过双向预训练同时利用前后文，再针对具体任务微调。[原论文](https://arxiv.org/abs/1810.04805) |
| 2020-11-30 | AlphaFold 2 · 评测结果 | CASP14 盲测展示蛋白质结构预测进展，随后才有更大规模的公共数据库。[评测说明](https://deepmind.google/blog/alphafold-a-solution-to-a-50-year-old-grand-challenge-in-biology/) |
| 2023-12-06 | Gemini 1.0 · 系列公布 | 从训练阶段就结合多种输入，覆盖数据中心到手机的不同规模。[系列发布](https://blog.google/innovation-and-ai/technology/ai/gemini-collection/) |
| 2024-02-15 | Gemini 1.5 Pro · 有限预览 | 部分客户可试用百万词元上下文，适合一次读入长文档或大量代码。[预览条件](https://blog.google/innovation-and-ai/products/google-gemini-next-generation-model-february-2024/) |
| 2024-02-21 | Gemma 2B、7B · 开放权重 | 提供更小的可下载模型，外部团队可微调及自行部署。[首代 Gemma](https://blog.google/innovation-and-ai/technology/developers-tools/gemma-open-models/) |
| 2024-05-08 | AlphaFold 3 · 论文与服务 | 与 Isomorphic Labs 合作，将预测对象扩展至多种分子之间的相互作用。[当日发布与论文入口](https://blog.google/innovation-and-ai/products/google-deepmind-isomorphic-alphafold-3-ai-model/) [项目历史](https://deepmind.google/science/alphafold/) |
| 2024-12-11 | Gemini 2.0 Flash · 实验版 | 原生支持调用工具，演示图像和语音输出。首批开发者与测试者可用的能力各有差别。[系列公告](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/google-gemini-ai-update-december-2024/) |
| 2025-03-25 | Gemini 2.5 Pro · 实验版 | 增加回答前的推理计算，面向编程、科学和复杂分析。[发布说明](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/gemini-model-thinking-updates-march-2025/) |
| 2025-05-20 | Veo 3、Flow · 公布 | 把视频、声音生成带入面向创作者的镜头制作工具。[产品说明](https://blog.google/innovation-and-ai/products/google-flow-veo-ai-filmmaking-tool/) |
| 2025-11-18 | Gemini 3 Pro · 发布 | 在助手、开发平台和搜索中分发，强化多模态推理与编程。[上线范围](https://blog.google/products-and-platforms/products/gemini/gemini-3/) |
| 2026-04-02 | Gemma 4 · 开放权重 | 以 Apache 2.0 许可提供四档模型，包括边缘设备版本及混合专家版本。[版本与许可](https://blog.google/innovation-and-ai/technology/developers-tools/gemma-4/) |
| 2026-10-28 | Gemini 4 Carbon · 限定发布 | 重点是长时间、多步骤任务。公告先面向部分获准机构，公众开放另有安排。[发布范围](https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-4-carbon/) |

## 产业影响、历史地位与争议

- **公共科学资源。** 与欧洲生物信息研究所合作的数据库可查超过两亿项蛋白质结构预测，研究者可以优先选择实验目标。预测仍需要实验验证。2024 年诺贝尔化学奖的一半授予 Demis Hassabis 和 John Jumper，获奖对象是研究者。[数据库](https://deepmind.google/science/alphafold/) [授奖说明](https://www.nobelprize.org/uploads/2024/10/press-chemistryprize2024-3.pdf#page=1)
- **生成偏差进入产品。** 2024 年 2 月，部分人物生成结果与历史情境不符，谷歌暂停相关能力并解释了调校失衡的原因。同年 5 月又披露搜索摘要误读讽刺内容的问题。搜索入口会让少数错误迅速触达普通读者。[图像事件](https://blog.google/products-and-platforms/products/gemini/gemini-image-generation-issue/) [搜索复盘](https://blog.google/products-and-platforms/products/search/ai-overviews-update-may-2024/)
- **谁失去访问量。** 皮尤研究中心分析美国 900 名成年人的浏览记录，2025 年 3 月有 AI 摘要时，8% 的访问点击传统结果，无摘要时为 15%。问题类型也不同，这一观察不足以确定某个网站的因果损失。[样本与方法](https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/)

## 公司关系

- **[苹果](苹果.md)**　2026 年 1 月双方公布多年合作，下一代苹果基础模型将以 Gemini 模型和云技术为基础。模型来源、运行位置和用户界面分属不同层面。[联合声明](https://blog.google/company-news/inside-google/company-announcements/joint-statement-google-apple/)
- **[Anthropic](Anthropic.md)**　两家公司争夺助手和编程用户。与此同时，Anthropic 与谷歌、Broadcom 签约采购下一代 TPU 能力，预计从 2027 年开始上线。[供给协议](https://www.anthropic.com/news/google-broadcom-partnership-compute)
- **[英伟达](英伟达.md)**　英伟达在 Gemma 4 E4B 上继续训练 Bolt，用于设备助手。开放权重令其他硬件平台也有动力优化谷歌模型。[衍生模型](https://research.nvidia.com/labs/nemotron/Nemotron-3.5-Bolt-E4B-4GB/)
- **[Mistral AI](MistralAI.md)与[xAI](xAI.md)**　Google Cloud 先后为 Mistral Large 2、Grok 4.6 提供企业渠道。客户即使选择 Gemini 以外的模型，谷歌仍能供应运行环境。[Mistral 公告](https://mistral.ai/news/mistral-large-2407/) [Grok 发布记录](https://spacexsi.com/news)
- **[百度](百度.md)**　两家公司都把模型放进既有搜索页。谷歌面对的来源点击问题，也是观察百度搜索变化的切入点。各自的市场、样本和统计口径不同。[美国点击研究](https://www.pewresearch.org/short-reads/2025/07/22/google-users-are-less-likely-to-click-on-links-when-an-ai-summary-appears-in-the-results/) [百度披露](https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0317/2026031701610.pdf#page=94)

## 未来潜力与观察指标

谷歌能否把多模态助手变成持久优势，与搜索的内容供给直接相关。应同时看用户完成搜索任务需要几步、优质来源获得的访问量和单位查询成本。科学研究另看独立研究者复用、实验验证与新发现，广告收入衡量不了这些成果。
