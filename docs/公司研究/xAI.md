# xAI · 把超级集群、实时信息和助手放在一起

[公司研究](索引.md) · [项目总览](../项目总览.md)

资料核对至 2026-12-27　·　日期按来源所列的公开节点记录。

**关键判断**　这条路线先集中采购算力，用 Grok 和社交平台争取用户，再尝试把集团算力卖给其他实验室。自用时重视模型迭代速度，对外供给时要保证按期交付，两种目标可能争用同一批设备。

## 经营模式与理念

2023 年 7 月，埃隆·马斯克公布 xAI，提出用人工智能理解宇宙的目标。团队最早面向公众的产品是能结合实时信息回答问题的 Grok。[创立报道](https://techcrunch.com/2023/07/12/elon-musk-wants-to-build-ai-to-understand-the-true-nature-of-the-universe/) [产品定位](https://spacexsi.com/news/grok)

本页沿用项目中的 xAI 名称追踪 Grok 团队。按 SpaceX 季报，2025-03-28，X.AI Holdings 完成对 X 等主体的合并。2026-02-02，SpaceX 收购 X.AI Holdings，使其成为全资子公司。后续公告在 SpaceX Super Intelligence 网站发布。集团披露的订阅、广告及基础设施收入覆盖多个业务，不能全部计为 Grok 收入。[收购披露](https://content.spacex.com/cms-assets/FINAL_Documents%20and%20Updates/Project%20Apex%20-%20Australian%20Wrap%20and%20S-1%20-%20Final%20%28Lodgement%204%20June%202026%29%20-%20Compressed%20vF.pdf#page=78) [季报与合并记录](https://www.sec.gov/Archives/edgar/data/1181412/000162828026066880/spcx-20260930.htm) [产品档案](https://spacexsi.com/news)

Grok 早期主打好奇心、个性化回答和通过 X 获取实时信息。个人可通过应用和订阅使用，企业可采购接口或通过云平台接入。公共讨论能提供新线索，讽刺和未经证实的消息也会同时进入检索范围，因此时效与可靠性要分开评估。[初始定位](https://spacexsi.com/news/grok) [工具与接口](https://spacexsi.com/news/grok-4)

## 模型与产品时间线

| 日期 | 名称与节点 | 变化与意义 |
| --- | --- | --- |
| 2023-11-03 | Grok · 首次公告 | 介绍原型到 Grok-1 的演进及早期访问安排，突出对实时信息的利用。[公司公告](https://spacexsi.com/news/grok) |
| 2024-03-17 | Grok-1 · 开放权重 | 公开 3,140 亿参数的混合专家基础模型，检查点来自 2023 年 10 月的预训练，未做聊天专用微调。[模型说明](https://spacexsi.com/news/grok-os) |
| 2024-03-28 | Grok-1.5 · 公布 | 上下文扩至 128K，强化代码和数学推理，公告时仍待向 X 用户推送。[发布说明](https://spacexsi.com/news/grok-1.5) |
| 2024-08-13 | Grok-2、Grok-2 mini · 测试版 | 改进聊天、代码和推理能力。后来另有 2024 年所用权重公开，两个时间点不同。[测试公告](https://spacexsi.com/news/grok-2) [权重页](https://huggingface.co/xai-org/grok-2) |
| 2025-02-19 | Grok 3 Beta · 技术公告 | 使用 Colossus 训练，提供更长推理和检索研究能力。这里取技术文章日期。[发布说明](https://spacexsi.com/news/grok-3) |
| 2025-07-09 | Grok 4 · 发布 | 在训练中扩大强化学习用量，结合原生工具调用和实时检索。[研发说明](https://spacexsi.com/news/grok-4) |
| 2025-09-19 | Grok 4 Fast · 发布 | 将快速和思考模式整合到同一架构中，降低日常查询成本。[模型说明](https://spacexsi.com/news/grok-4-fast) |
| 2025-11-17 | Grok 4.1 · 公布 | 11 月上半月先分流测试，随后扩大到网页、X 和手机应用，重点调整沟通体验。[推送记录](https://spacexsi.com/news/grok-4-1) |
| 2026-04-23 | Grok Voice 1.0 · API 发布 | 开发者可接入实时语音助手，使响应延迟成为采购条件。[语音接口](https://spacexsi.com/news/grok-voice-think-fast-1) |
| 2026-08-12 | Grok 4.6 · 发布 | 强调持续运行的智能体和交互式视觉任务，随后进入多家云与开发工具。[模型说明](https://spacexsi.com/news/grok-4-6) [分发记录](https://spacexsi.com/news) |
| 2026-09-21 | Grok 4.7 · 发布 | 加强长时间编程、知识工作与自我检查。实际收益需结合任务时长和返工量评估。[发布说明](https://spacexsi.com/news/grok-4-7) |

## 产业影响、历史地位与争议

- **超大集群变成可出售的能力。** 英伟达 2024 年 10 月披露孟菲斯 Colossus 使用十万块 Hopper，2025 年 7 月 Grok 4 文章提到二十万块 GPU。两个数字反映不同建设阶段。到 2026 年，这类资产开始直接服务其他前沿模型团队。[早期集群](https://nvidianews.nvidia.com/news/spectrum-x-ethernet-networking-xai-colossus/) [扩建后规模](https://spacexsi.com/news/grok-4) [客户公告](https://www.anthropic.com/news/higher-limits-spacex)
- **实时传播与内容治理。** 2026-01-26，欧盟委员会宣布调查 X 在部署 Grok 功能时是否充分评估和降低非法内容传播等风险。调查对象是平台的风险管理，启动调查本身并非违法裁决。[欧委会公告](https://digital-strategy.ec.europa.eu/en/news/commission-investigates-grok-and-xs-recommender-systems-under-digital-services-act)
- **电力与社区成本。** 2026 年 4 月，美国全国有色人种协进会等起诉 xAI 相关公司，质疑给 Colossus II 供电的燃气轮机缺少必要许可。被告反对停机禁令。10 月 19 日和 30 日，法院先后未准许美国政府、被告终止诉讼的请求。两次程序裁定均未判定最终责任。[季报法律程序](https://www.sec.gov/Archives/edgar/data/1181412/000162828026066880/spcx-20260930.htm) [10 月 19 日法院命令](https://www.selc.org/wp-content/uploads/2026/10/135-Opinion-and-Order.pdf#page=1) [10 月 30 日原告代理方说明](https://www.selc.org/press-release/court-tosses-request-to-block-clean-air-act-lawsuit-against-musks-xai/) [当地报道](https://www.mississippifreepress.org/mississippi-court-rejects-spacexs-bid-to-throw-out-suit-alleging-clean-air-act-violations-in-southaven/)

## 公司关系

- **[英伟达](英伟达.md)**　首批 Colossus 使用 Hopper 和 Spectrum-X 网络。供应关系涉及把大量 GPU 连在一起的工程能力。[设备与网络](https://nvidianews.nvidia.com/news/spectrum-x-ethernet-networking-xai-colossus/)
- **[Anthropic](Anthropic.md)**　Claude 与 Grok 在助手市场竞争。2026-05-06，Anthropic 宣布与 SpaceX 签约使用 Colossus 1 的全部计算容量。协议指向这座设施，不能扩展到整个集团。[客户声明](https://www.anthropic.com/news/higher-limits-spacex)
- **[微软](微软.md)、[亚马逊](亚马逊.md)和[谷歌](谷歌DeepMind.md)**　2026 年 8 月，Grok 4.6 先后宣布进入 GitHub Copilot、Bedrock、谷歌企业智能体平台和 Microsoft Foundry。分发合作不等于共同训练。[发布档案](https://spacexsi.com/news)

## 未来潜力与观察指标

若能兼顾实时信息质量和算力外供，集团可以分摊大规模建设的固定成本。若电力审批拖慢交付，或高流量带来更多内容治理问题，建设速度未必转成可靠服务。值得看已供电容量、外部合同履约、引用来源的可验证比例和重大投诉的处置时间。
