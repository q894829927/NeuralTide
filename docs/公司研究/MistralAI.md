# Mistral AI · 欧洲企业为什么在意模型部署在哪里

[公司研究](索引.md) · [项目总览](../项目总览.md)

资料核对至 2026-12-27　·　日期按来源所列的公开节点记录。

**关键判断**　Mistral 既卖模型能力，也卖企业对部署地点、定制和供应商的选择权。同样一套问答能力，愿意自建机房的银行与只想快速试验的创业团队会买不同的产品。判断其价值时要看交付地点、授权范围和长期维护成本。

## 经营模式与理念

Arthur Mensch、Guillaume Lample 和 Timothée Lacroix 于 2023 年 4 月在法国创办 Mistral。他们把开放、控制成本和让用户自行定制列为创业目标。早期把小模型权重交给开发者，后续增加自有 API、助手和企业定制。客户可以按调用量购买服务，也可以在自有环境运行符合许可条件的版本。区域端点允许选择欧洲或美国处理推理请求，方便匹配数据留驻与延迟要求。[公司沿革](https://mistral.ai/about/) [API 定价](https://docs.mistral.ai/inference/pricing) [区域与本地部署](https://mistral.ai/news/regional-inference-open-models-new-compute/)

“自主”最容易落到合同上的部分，是谁能持有权重、由谁更新、数据在哪处理、断网能否继续服务。客户要为本地交付准备设备和维护团队。若同一个模型每进入一家企业都要大量重做，收入增长也会伴随交付成本上升。

## 模型与产品时间线

| 日期 | 名称与节点 | 变化与意义 |
| --- | --- | --- |
| 2023-09-27 | Mistral 7B · 开放权重 | 采用 Apache 2.0 许可，用分组查询注意力和滑动窗口等方式提高推理效率。[首发说明](https://mistral.ai/news/announcing-mistral-7b/) |
| 2023-12-11 | Mixtral 8×7B · 技术说明 | 每层为每个词元从八组专家中选两组参与运算，兼顾容量和计算量。[架构说明](https://mistral.ai/news/mixtral-of-experts/) |
| 2024-02-26 | Mistral Large · 发布 | 强调多语言推理和复杂文本任务，通过自家平台及 Azure 提供。[发布渠道](https://mistral.ai/news/mistral-large/) |
| 2024-05-29 | Codestral 22B · 发布 | 面向补全和代码生成，初代可下载权重附带非生产许可。[许可条款](https://mistral.ai/news/codestral/) |
| 2024-07-18 | Mistral NeMo 12B · 发布 | 与英伟达共同开发，支持 128K 上下文，权重采用 Apache 2.0。[联合开发](https://mistral.ai/news/mistral-nemo/) |
| 2024-07-24 | Mistral Large 2 · 发布 | 1,230 亿参数，围绕单节点推理优化。研究许可与商业自部署授权有别。[产品与许可](https://mistral.ai/news/mistral-large-2407/) |
| 2024-11-18 | Pixtral Large · 发布 | 把多张图片、文档和文本一起交给模型分析，扩展企业文档处理用途。[视觉模型](https://mistral.ai/news/pixtral-large/) |
| 2025-02-06 | Le Chat · 移动端更新 | 面向个人和工作场景提供搜索、文档问答等能力，形成面向终端用户的渠道。[产品发布](https://mistral.ai/news/all-new-le-chat/) |
| 2025-07-15 | Voxtral · 发布 | 面向语音转写、音频理解和问答，便于处理会议和录音资料。[语音模型](https://mistral.ai/news/voxtral/) |
| 2025-12-02 | Mistral 3 · 系列公布 | Large 3 采用稀疏混合专家，Ministral 3 提供 3B、8B 和 14B 等本地版本。[系列说明](https://mistral.ai/news/mistral-3/) |
| 2026-03-16 | Mistral Small 4 · 发布 | 将快速响应、可调推理和多模态理解整合到同一模型。[模型公告](https://mistral.ai/news/mistral-small-4/) |
| 2026-10-06、10-29 | Mistral Large 4 · 预览与正式版 | 先提供预览 API，后登记正式版本。原生多模态，约一万亿总参数，每个词元激活约 520 亿。[预览说明](https://mistral.ai/news/mistral-large-4/) [版本登记](https://legal.mistral.ai/ai-governance/models/mistral-large-4/) |

## 产业影响、历史地位与争议

- **小模型成为创业起点。** Hugging Face 用 7B 基座微调 Zephyr，显示小团队可以把主要精力放在数据和对齐方法上。混合专家则让公众更直观地认识到，总参数量与每次运行成本是两回事。[下游模型](https://huggingface.co/HuggingFaceH4/zephyr-7b-beta) [计算方式](https://mistral.ai/news/mixtral-of-experts/)
- **金融客户的采用。** 按 Mistral 与法国巴黎银行公开的案例，后者从 2023 年第三季度开始在全球市场部门尝试，并决定将合作扩大到集团。资料没有给出独立审计的节省金额，适合用来说明部署需求。[客户案例](https://mistral.ai/customers/bnp-paribas/)
- **许可的落差。** 7B、初代 Codestral、Large 2 的可用范围不同。实验室完成测试后，如果原型依赖非生产许可的模型，上线前还需另谈授权或更换版本。模型家族名称无法代替逐版许可。[7B](https://mistral.ai/news/announcing-mistral-7b/) [Codestral](https://mistral.ai/news/codestral/) [Large 2](https://mistral.ai/news/mistral-large-2407/)

## 公司关系

- **[微软](微软.md)与[谷歌](谷歌DeepMind.md)**　初代 Large 通过 Azure 供应，Large 2 扩大与谷歌云合作。托管渠道有助于进入企业采购目录，也让自主部署主张与大型云分发并存。[Azure](https://mistral.ai/news/mistral-large/) [谷歌云](https://mistral.ai/news/mistral-large-2407/)
- **[英伟达](英伟达.md)与[Hugging Face](HuggingFace.md)**　前者参与 NeMo 研发，并为 Large 4 训练供应硬件。后者用 Mistral 基座开发 Zephyr。两种关系分别涉及共同研发与下游复用。[联合模型](https://mistral.ai/news/mistral-nemo/) [训练设备](https://mistral.ai/news/mistral-large-4/) [模型卡](https://huggingface.co/HuggingFaceH4/zephyr-7b-beta)
- **ASML**　2025 年 9 月，Mistral 宣布筹得 17 亿欧元 C 轮融资。领投方 ASML 投资 13 亿欧元，按其 2025 年报，完全稀释后持股约 11%。双方还计划探索模型在光刻设备研发与运营中的用途。[整轮融资](https://mistral.ai/news/mistral-ai-raises-1-7-b-to-accelerate-technological-progress-with-ai/) [合作公告](https://www.investor.asml.com/news-releases/news-release-details/asml-mistral-ai-enter-strategic-partnership) [ASML 年报](https://ourbrand.asml.com/m/8ab959d4926657b/original/asml-2025-annual-report-strategic-report-section.pdf-1#page=8)

## 未来潜力与观察指标

欧洲企业如果持续要求区域内推理、本地升级和可替换供应商，Mistral 有条件把定制经验沉淀为标准工具。要观察自部署合同续约、每家客户从试验到上线需要的工程天数，以及区域自建算力的利用率。
