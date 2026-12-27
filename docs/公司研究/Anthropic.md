# Anthropic · 可靠性如何变成企业采购理由

[公司研究](索引.md) · [项目总览](../项目总览.md)

资料核对至 2026-12-27　·　日期按来源所列的公开节点记录。

**关键判断**　企业愿意让 Claude 起草一段文字，未必愿意让它修改代码、读内部资料或调用系统。Anthropic 的机会在于逐步获得这些权限。要获得续约，它还得说明回答出了错如何追查、出了事故如何恢复。

## 经营模式与理念

Dario 和 Daniela Amodei 等人于 2021 年 1 月创立 Anthropic，早期团队已有 GPT-3 研究经验。公司希望让模型更可靠、更容易理解和控制，也把长期公共利益写入治理安排。[早期方向](https://www.anthropic.com/news/anthropic-raises-124-million-to-build-more-reliable-general-ai-systems) [创始团队](https://s2.q4cdn.com/500980920/files/doc_downloads/EU-Prospectus.pdf#page=238)2023 年公布的长期利益信托由独立成员组成，按安排逐步取得对部分董事的任免权。研究上，团队提出“宪法 AI”，借助明确写下来的原则指导模型自我批评、修订和偏好训练。原则由谁制定、怎样处理冲突，仍是人的选择。[信托设计](https://www.anthropic.com/news/the-long-term-benefit-trust) [研究论文](https://arxiv.org/abs/2212.08073)

Claude 个人和团队订阅按使用档位或席位收费，API 按输入、输出等用量收费，企业还能通过原有云供应商采购。写代码是合适的切入点，因为可借助测试、审查和版本记录验收结果。一次修改调用十次工具，节省的人工时间需要覆盖整段调用成本。[订阅与用量](https://claude.com/pricing) [编程工具与定价](https://www.anthropic.com/news/claude-3-7-sonnet)

## 模型与产品时间线

| 日期 | 名称与节点 | 变化与意义 |
| --- | --- | --- |
| 2022-12-15 | Constitutional AI · 论文首版 | 用一组原则与 AI 反馈训练助手，研究如何减少对逐条人工无害性标注的依赖。[论文](https://arxiv.org/abs/2212.08073) |
| 2023-03-14 | Claude、Claude Instant · 公布 | 提供通用助手及更快、成本较低的版本，面向合作方和开发者。[首发](https://www.anthropic.com/news/introducing-claude) |
| 2023-07-11 | Claude 2 · 发布 | 扩大长文输入能力，提供公开测试的对话网页与 API。[公告](https://www.anthropic.com/news/claude-2) |
| 2024-03-04 | Claude 3 · 系列公布 | Opus 和 Sonnet 先上线，Haiku 随后提供。三档按能力、速度和价格分工，加入视觉理解。[系列说明](https://www.anthropic.com/news/claude-3-family) |
| 2024-06-20 | Claude 3.5 Sonnet · Bedrock 上线 | 加强编码和视觉理解，同期预览 Artifacts，用户可单独查看和修改生成的作品。日期取云端上线公告。[AWS 上线](https://aws.amazon.com/blogs/aws/anthropics-claude-3-5-sonnet-model-now-available-in-amazon-bedrock-the-most-intelligent-claude-model-yet/) [产品说明](https://www.anthropic.com/news/claude-3-5-sonnet) |
| 2024-10-22 | Claude 3.5 Sonnet 更新、Computer Use · 公开测试 | 开发者可让模型根据屏幕内容移动指针、点击和打字。模型输出开始直接改变应用状态，误操作的损失也随之增加。[功能与局限](https://www.anthropic.com/news/3-5-models-and-computer-use) |
| 2024-11-25 | MCP · 协议公布 | 为助手连接数据源和工具定义共用接口，减少逐个系统重复对接。[协议公告](https://www.anthropic.com/news/model-context-protocol) |
| 2025-02-24 | Claude 3.7 Sonnet、Claude Code · 发布与研究预览 | 同一模型支持快速回答和延长推理，终端工具尝试直接在项目里完成任务。[说明](https://www.anthropic.com/news/claude-3-7-sonnet) |
| 2025-05-22 | Claude Opus 4、Sonnet 4 · 发布 | 思考时可穿插工具调用，Claude Code 同日正式开放。[发布说明](https://www.anthropic.com/news/claude-4) |
| 2025-09-29 | Claude Sonnet 4.5 · 发布 | 强调长时间编程、操作计算机及多步骤执行。[模型公告](https://www.anthropic.com/news/claude-sonnet-4-5) |
| 2026-02-05 | Claude Opus 4.6 · 发布 | 加强大型代码库中的规划、检查与多步任务。[模型公告](https://www.anthropic.com/news/claude-opus-4-6) |
| 2026-06-09 | Claude Fable 5、Mythos 5 · 分级开放 | 两者的访问条件不同。6 月 12 日暂停访问，7 月 1 日公告恢复。[公告与变更记录](https://www.anthropic.com/news/claude-fable-5-mythos-5) |
| 2026-12-21 | Claude Opus 5.6、Sonnet 5.6 · 发布 | 面向编程、分析和设计，在多个云平台分发。[发布范围](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6) |

## 产业影响、历史地位与争议

- **标准改变接入成本。** MCP 使工具作者可以面向多种客户端供给接口。对企业而言，连接器更容易复用，授权范围和操作记录也更重要。一次过宽的授权可能影响多个工作场景。[设计与早期采用](https://www.anthropic.com/news/model-context-protocol)
- **同名模型也会发生质量回退。** 2025 年 9 月公司披露，8 月至 9 月初三项基础设施缺陷间歇性影响回答质量，首批反馈一度被当作正常波动。购买方需要用自己的任务持续复测线上版本。[故障复盘](https://www.anthropic.com/research/a-postmortem-of-three-recent-issues)
- **图书与版权。** Bartz 案和解涉及从 LibGen、PiLiMi 下载的特定作品，设立 15 亿美元基金，法院于 2026-07-20 最终批准。和解通知载明，Anthropic 声明这些数据集及其片段没有进入其商业发布大模型的训练语料。和解处理具体复制争议，不能据此推定所有模型训练的法律结论。[和解通知第 9 页](https://assets-us-01.kc-usercontent.com/1eeb16db-4934-006e-40a6-38fa91285ebb/ce109a57-390c-4d76-ad65-5807d4830fe5/ANT%20-%20Long-Form%20Notice_Updated%20Deadline%201.8.2026.pdf#page=9) [批准记录](https://authorsguild.org/news/court-grants-final-approval-anthropic-copyright-settlement/)

## 公司关系

- **[OpenAI](OpenAI.md)**　Dario 和 Daniela 此前在 OpenAI 分别任研究、安全与政策副总裁。两家公司争取同一批企业开发者，Claude Code 把竞争延伸到终端与代码库。[创始人履历](https://s2.q4cdn.com/500980920/files/doc_downloads/EU-Prospectus.pdf#page=238) [开发工具](https://www.anthropic.com/news/claude-3-7-sonnet)
- **[亚马逊](亚马逊.md)**　2024 年 11 月亚马逊追加 40 亿美元投资，AWS 成为主要训练伙伴。2026 年 4 月双方又公布追加投资，以及未来十年超过 1,000 亿美元的 AWS 技术采购承诺。[早期协议](https://www.aboutamazon.com/news/aws/amazon-invests-additional-4-billion-anthropic-ai) [后续条款](https://www.aboutamazon.com/news/company-news/amazon-invests-additional-5-billion-anthropic-ai)
- **[谷歌](谷歌DeepMind.md)与 Broadcom**　2026 年 4 月签署下一代 TPU 容量协议，预计 2027 年开始上线，属未来供给。[协议说明](https://www.anthropic.com/news/google-broadcom-partnership-compute)
- **[微软](微软.md)与[英伟达](英伟达.md)**　Azure 和 Copilot 是 Claude 的销售渠道，英伟达同时参与基础设施优化。三条算力路线降低单一平台依赖，也提高工程适配成本。[三方公告](https://blogs.microsoft.com/blog/2025/11/18/microsoft-nvidia-and-anthropic-announce-strategic-partnerships/)
- **[xAI](xAI.md)与 SpaceX**　2026-05-06，Anthropic 公布使用 Colossus 1 全部计算容量的协议，同时上调 Claude Code 和 API 用量限额。Grok 的竞争对手成为同一集团的算力客户。[协议与限额](https://www.anthropic.com/news/higher-limits-spacex)
- **[智谱 AI](智谱AI.md)与[月之暗面](月之暗面.md)**　GLM 和 Kimi 也进入长时间编程与工具调用场景。工程团队可以用相同代码库的复核工时、出错恢复和调用费比较三家。[GLM](https://z.ai/blog/glm-5) [Kimi](https://www.kimi.com/blog/kimi-k2-6)

## 未来潜力与观察指标

若团队能把需要工程师全程看守的操作变成少量抽查，Claude Code 有望从个人工具进入部门预算。反向信号是人工审查时间和返工率随任务长度增长。应对比同一项目中每个通过测试并合并的改动花费、回滚频率和实际节省的工时。
