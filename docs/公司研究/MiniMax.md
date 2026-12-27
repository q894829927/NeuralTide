# MiniMax · 多媒体产品和模型平台怎样分摊研发成本

[公司研究](索引.md) · [项目总览](../项目总览.md)

资料核对至 2026-12-27　·　日期按来源所列的公开节点记录。

**关键判断**　MiniMax 同时服务创作者、普通消费者和开发者。做一段成片，可能要连续使用脚本、画面、配音和音乐。把这些能力放在同一家公司里，可以减少中途换工具的摩擦，也要求它同时维护多条昂贵的模型产品线。

## 经营模式与理念

公司于 2022 年初成立，公开愿景强调让更多人参与智能应用的创造。海螺等自有产品把视频和语音变成人人可以试用的功能，开放平台向企业和开发者供应接口。长期看，前者要让人愿意持续创作和付费，后者要在大量调用下维持稳定的质量和成本。[公司介绍](https://ir.minimax.io/zh/corporate-information/company-profile) [管理层讨论](https://www.hkexnews.hk/listedco/listconews/sehk/2026/0930/2026093002173.pdf#page=8)

2026 年上半年，AI 原生产品收入 4,264.4 万美元，开放平台及其他 AI 企业服务收入 7,392.9 万美元，合计 1.16573 亿美元。上年同期两类收入分别为 2,122.3 万和 920.6 万美元。企业服务占比由约 30% 升到约 63%，其中包含开放平台以外的服务。[中报收入附注](https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0930/2026093002174_c.pdf#page=42)

## 模型与产品时间线

| 日期 | 名称与节点 | 变化与意义 |
| --- | --- | --- |
| 2022-04 | abab1 · 内部使用 | 首个文本模型先用于自家产品，早期研发和产品验证在同一家公司内进行。[招股书沿革](https://www1.hkexnews.hk/listedco/listconews/sehk/2025/1231/2025123100025.pdf#page=211) |
| 2023-05 | abab5.5 · 发布 | 同月与首位 API 客户签约，开始向外部客户销售模型服务。[招股书里程碑](https://www.hkexnews.hk/listedco/listconews/sehk/2025/1231/2025123100026_c.pdf#page=212) |
| 2023-06、09 | Talkie、星野 · 应用上线 | 先后推出面向用户的互动产品，提供持续对话场景。[产品沿革](https://www.hkexnews.hk/listedco/listconews/sehk/2025/1231/2025123100026_c.pdf#page=212) |
| 2023-11 | MiniMax-Speech-01 · 发布 | 从文本扩展到语音，为对话和内容制作增加声音能力。[版本记录](https://www.hkexnews.hk/listedco/listconews/sehk/2025/1231/2025123100026_c.pdf#page=212) |
| 2024-01 | abab6 · 发布 | 文本模型采用混合专家架构，按输入选择部分专家进行计算。[架构记录](https://www.hkexnews.hk/listedco/listconews/sehk/2025/1231/2025123100026_c.pdf#page=212) |
| 2024-04-17 | abab6.5、6.5s · 发布 | 两款均支持 20 万词元上下文，前者有万亿级参数，后者着重处理效率。[模型公告](https://www.minimax.io/news/abab65-series) |
| 2024-08-31 | Video-01 · 发布 | 早期文生视频产品支持 720p、每秒 25 帧，强调镜头运动。[视频公告](https://www.minimax.io/news/Video-01) |
| 2025-01-14 | MiniMax-01 · 论文首版 | 结合 Lightning Attention 与混合专家结构，降低处理长序列的部分计算开销。[技术报告](https://arxiv.org/abs/2501.08313) |
| 2025-04-02 | Speech-02 · 发布 | 提供文本转语音和声线复现能力，面向多语言音频创作。[语音公告](https://www.minimax.io/news/speech-02-series) |
| 2025-05-12 | MiniMax-Speech · 论文首版 | 研究如何从参考语音提取说话人特征，在新文本中保留音色。[论文](https://arxiv.org/abs/2505.07916) |
| 2025-06-16 | MiniMax-M1 · 发布 | 将混合注意力用于长推理，提供百万词元级输入窗口。[模型公告](https://www.minimax.io/news/minimaxm1) [论文](https://arxiv.org/abs/2506.13585) |
| 2025-06-18 | Hailuo 02 · 发布 | 增加原生 1080p 视频生成，面向需要更高分辨率和运动表现的创作者。[产品公告](https://www.minimax.io/news/minimax-hailuo-02) |
| 2025-10-27 | MiniMax M2、Agent · 发布 | 将模型训练重点推进到编程和工具调用，配套智能体产品。[发布说明](https://www.minimax.io/news/minimax-m2) |
| 2026-02-12 | M2.5 · 发布 | 在多样化任务环境中训练，强调代码、搜索和办公交付。[发布日期](https://www.minimax.io/blog) [技术说明](https://www.minimax.io/news/minimax-m25) |
| 2026-06-01 | M3 · 发布 | 引入原生多模态和百万词元上下文，面向大型软件项目。[模型说明](https://www.minimax.io/blog/minimax-m3) |
| 2026-07-31 | MiniMax H3 · 发布 | 综合文字、参考图、音频和视频，支持生成带原生声音的视频。[多模态模型](https://www.minimax.io/blog/minimax-h3) |
| 2026-08-13 | MiniMax Music 3.0 · 开放权重 | 从创意或歌词出发完成作曲、编配和演唱，面向整首作品。[音乐模型](https://www.minimax.io/blog/minimax-music-3-0-next-generation-open-weights-production-ready-versatile-music-model) |
| 2026-12-04 | MiniMax M4 · 发布 | 原生多模态，约 2.74 万亿总参数，每个词元激活约 660 亿，关注有限算力下的训练与部署。[发布目录](https://www.minimax.io/blog) [技术说明](https://www.minimax.io/blog/m4) |

## 产业影响、历史地位与争议

- **制作流程改变。** 小团队可先做动态样片、替换配音再决定是否投入正式拍摄。降低首次出样成本之后，影响成片成本的常常是角色能否保持一致、镜头需要重做几次，以及素材授权是否完整。[海螺示例](https://www.minimax.io/news/minimax-hailuo-02) [H3 能力](https://www.minimax.io/blog/minimax-h3)
- **版权争议已进入诉讼。** 2025-09-16，迪士尼、环球、华纳兄弟探索等相关公司在美国就海螺生成和展示受保护角色的行为起诉。MiniMax 在年报中披露并反驳相关主张。2026-05-22，法院未采纳被告要求驳回起诉的动议，案件继续审理。该程序裁定没有判定最终侵权责任。[年报披露](https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0422/2026042202118.pdf#page=35) [法院命令副本](https://chatgptiseatingtheworld.com/wp-content/uploads/2026/05/Judge-Blumenfeld-denial-of-MTDs-May-22-2026.pdf#page=1)
- **真实感带来的新义务。** 声音复现能减少多语种录制成本，也可能让听众误认说话人。对商业创作，授权范围、撤回机制和合成标识会直接影响作品能否发行。[声音复现原理](https://arxiv.org/abs/2505.07916)

## 公司关系

- **[阿里巴巴](阿里巴巴.md)**　2025 年报把阿里巴巴集团列为股东关联方，同时记录双向服务交易。资本、采购与销售分别存在，不能把交易总额当作投资金额。[关联交易附注](https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0422/2026042202118.pdf#page=158)
- **[亚马逊](亚马逊.md)与[DeepSeek](DeepSeek.md)**　AWS 列出 MiniMax M2.5 供企业使用。反过来，MiniMax 的套餐也列入 DeepSeek V4.1 Flash。模型作者和下游平台的角色可以互换。[AWS 目录](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-minimax-minimax-m2-5.html) [套餐说明](https://platform.minimax.io/docs/m-plan/faq)
- **[字节跳动](字节跳动.md)**　海螺与 Seedance 都争夺视频制作任务。对短片作者，适合比较每分钟可用成片成本、镜头一致性与声音控制。[H3 说明](https://www.minimax.io/blog/minimax-h3)

## 未来潜力与观察指标

若视频、音频和语言能力能在一次购买内完成整套创作，获客成本可能下降。若企业用量主要受低价推动，增长也会被推理成本抵消。可持续观察企业客户重复调用、创作者次月付费、成片通过率、单位成片毛利和权利投诉处理时长。
