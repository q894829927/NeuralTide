# Hugging Face · 让别人发布的模型更容易被发现和复用

[公司研究](索引.md) · [项目总览](../项目总览.md)

资料核对至 2026-12-27　·　日期按来源所列的公开节点记录。

**关键判断**　Hugging Face 的影响力可以在别人发布模型的当天观察。研究者到 Hub 查权重和限制，工程师通过 Transformers 加载，产品团队在 Spaces 试用。哪怕最终选择另一家云，模型页、版本记录和示例仍可能留在这里。[Hub 文档](https://huggingface.co/docs/hub/index) [框架说明](https://huggingface.co/blog/transformers-v5)

## 经营模式与理念

Clément Delangue、Julien Chaumond 和 Thomas Wolf 于 2016 年创办公司，最早做面向青少年的聊天应用，公开底层算法后转向模型协作平台。团队希望降低参与机器学习的门槛，并让外部研究者有机会检查模型造成的伤害。[转型回顾](https://techcrunch.com/2023/08/24/hugging-face-raises-235m-from-investors-including-salesforce-and-nvidia/) [社区理念](https://huggingface.co/blog/ethics-soc-3)

社区公开协作、企业私有协作和托管计算是三种服务。公共仓库吸引作者，团队按用户购买访问控制等功能，企业可要求审计记录。客户也可以选择推理机器的规格，按运行资源付费。把模型放上 Hub 并不要求必须把生产推理交给 Hugging Face。[套餐比较](https://huggingface.co/enterprise) [审计功能](https://huggingface.co/docs/hub/en/audit-logs) [托管计价](https://huggingface.co/docs/inference-endpoints/support/pricing)

研究团队还公开训练方法、数据和小模型，用同一套工具展示从原料到成品的过程。判断一款模型归谁，要查开发团队、基座、许可和发布账号。平台上同时存在企业官方项目、跨机构合作和个人上传的转换版本。[仓库与模型卡](https://huggingface.co/docs/hub/models) [训练说明](https://huggingface.co/blog/smollm3)

## 模型与产品时间线

| 日期 | 名称与节点 | 变化与意义 |
| --- | --- | --- |
| 2019-10-09 | Transformers · 论文首版 | 用统一工具加载和使用不同预训练模型，减少开发者反复实现基础代码的负担。[原论文](https://arxiv.org/abs/1910.03771) |
| 2021-10-05 | Gradio 与 Spaces · 演示平台 | 作者可以把交互界面托管在模型旁边，用户无需先安装完整环境就能试用。[功能介绍](https://huggingface.co/blog/gradio-spaces) |
| 2022-07-12 | BLOOM · BigScience 协作发布 | 1,760 亿参数，覆盖 46 种自然语言和 13 种编程语言。项目涉及逾千名研究者。[发布与致谢](https://huggingface.co/blog/bloom) |
| 2023-05-04 | StarCoder、StarCoderBase · BigCode 协作发布 | 训练材料包括 80 多种编程语言、提交记录和问题讨论，面向代码生成。[项目说明](https://huggingface.co/blog/starcoder) |
| 2023-10-25 | Zephyr-7B · 论文首版 | 使用教师模型的偏好信息训练较小助手，β 版本在 Mistral-7B-v0.1 上微调。[论文](https://arxiv.org/abs/2310.16944) [模型卡](https://huggingface.co/HuggingFaceH4/zephyr-7b-beta) |
| 2024-07-16 | SmolLM · 发布 | 135M、360M 和 1.7B 等小规模模型，便于比较训练数据与模型大小的作用。[家族说明](https://huggingface.co/blog/smollm) |
| 2025-06-03 | SmolVLA · 发布 | 4.5 亿参数，把视觉、语言指令和机器人动作联系起来，使用 LeRobot 社区数据。[机器人研究](https://huggingface.co/blog/smolvla) |
| 2025-07-08 | SmolLM3 · 发布 | 30 亿参数，提供多语言、长上下文与推理能力，披露数据配比和训练过程。[方法说明](https://huggingface.co/blog/smollm3) |
| 2025-12-01 | Transformers v5 · 框架公告 | 重点精简各类模型在软件中的定义，使训练与推理工具更容易共用实现。[版本说明](https://huggingface.co/blog/transformers-v5) |
| 2026-05-21 | LeRobot Humanoid · 社区项目公开 | 项目作者分享可打印的人形机器人结构及控制工具，展示开放协作如何延伸到实体硬件。[作者发布页](https://huggingface.co/blog/VirgileBatto/lerobot-humanoid) |

## 产业影响、历史地位与争议

- **让研究可以接续。** BLOOM 给多语言研究者提供可获取的大型基座，Zephyr 则展示一个团队怎样利用别人的基座继续训练助手。这些工作让小团队能把预算集中在特定数据和任务上。[多机构项目](https://huggingface.co/blog/bloom) [基座记录](https://huggingface.co/HuggingFaceH4/zephyr-7b-beta)
- **平台数据影响行业判断。** 2026 年夏季的 Hub 观察把微调、格式转换等都纳入衍生统计。一次下载可能来自自动化流程，同一个模型可能有多种量化文件。把下载数当成人数、把仓库数当成客户数都会高估影响。[统计口径](https://huggingface.co/blog/state-of-open-models-summer-2026)
- **集中托管带来责任。** 2024-05-31 公司披露 Spaces 遭遇未经授权访问，怀疑部分托管密钥可能被读取。平台撤销一批令牌、通知相关用户并建议轮换凭据。披露针对部分 Spaces 密钥，不能扩大为全部模型或账户泄露。[事件公告](https://huggingface.co/blog/space-secrets-disclosure)

## 公司关系

- **[亚马逊](亚马逊.md)**　2021 年合作把模型工具带进 SageMaker。Hub 负责发现和复用，客户可在自己的 AWS 环境训练、部署。[合作公告](https://aws.amazon.com/blogs/machine-learning/aws-and-hugging-face-collaborate-to-simplify-and-accelerate-adoption-of-natural-language-processing-models/)
- **[Mistral AI](MistralAI.md)**　Zephyr 的模型卡明确列出 Mistral 基座，技术贡献可沿版本回查。[继承关系](https://huggingface.co/HuggingFaceH4/zephyr-7b-beta)
- **[阿里巴巴](阿里巴巴.md)、[Meta](Meta.md)、[DeepSeek](DeepSeek.md)**　前两家发布基座，后者在部分基座上训练 R1 蒸馏系列。Hub 同时保存原始版本与下游结果，使用者还须看各自许可。[基座和下载链接](https://github.com/deepseek-ai/DeepSeek-R1) [许可示例](https://github.com/meta-llama/llama-models/blob/main/models/llama3_1/LICENSE)
- **[字节跳动](字节跳动.md)与[腾讯](腾讯.md)**　字节的 Seed-OSS 在 Hub 提供权重，腾讯的 HunyuanVideo 接入 Diffusers。前者借助模型托管，后者也复用了推理工具。[Seed 模型卡](https://huggingface.co/ByteDance-Seed/Seed-OSS-36B-Instruct) [腾讯适配记录](https://github.com/Tencent-Hunyuan/HunyuanVideo)

## 未来潜力与观察指标

如果企业把模型来源、版本锁定、权限记录带进正式采购，协作工具可能比单纯下载更有价值。若仓库只用来首次取文件，随后全部迁往内部平台，商业转化就会受限。应跟踪活跃维护者、跨组织复用、企业续订和从发现风险到完成通知的时间。
