# DeepSeek · 用更少的活跃计算扩大模型的使用范围

[公司研究](索引.md) · [项目总览](../项目总览.md)

资料核对至 2026-12-27　·　日期按来源所列的公开节点记录。

**关键判断**　DeepSeek 把竞争从“总共装了多少参数”推进到“每次回答动用多少计算、缓存多少上下文、下游需要多少显存”。V2、V3 改进训练与推理效率，R1 的蒸馏版本又让其他团队能在较小设备上复用推理成果。[V2 论文](https://arxiv.org/abs/2405.04434) [R1 模型谱系](https://github.com/deepseek-ai/DeepSeek-R1)

## 经营模式与理念

梁文锋等人于 2023 年 7 月在杭州创立深度求索。幻方量化将其定位为探索通用人工智能的研究团队，先发布代码模型，再发布通用语言模型。公开可核实的对外渠道包括自有应用、按量收费的 API 和可自行部署的权重。接口区分缓存命中、未命中及输出，长文反复问答的成本因此与一次性请求不同。[创始团队](https://column.chinadaily.com.cn/a/202502/05/WS67a2d956a310be53ce3f420d.html) [早期发布](https://www.cls.cn/detail/1530991) [服务运营方](https://cdn.deepseek.com/policies/en-US/deepseek-terms-of-use.html) [计费表](https://api-docs.deepseek.com/quick_start/pricing/)

公开技术报告让竞争者看见方法，开放权重让客户拥有另一种部署选择。前者有利于影响同行，后者同时削弱客户必须留在官方 API 上的理由。官方服务需要在稳定性、更新速度和单位成本上持续提供便利。

## 模型与产品时间线

| 日期 | 名称与节点 | 变化与意义 |
| --- | --- | --- |
| 2023-11 初 | DeepSeek Coder · 首批发布 | 先提供面向代码任务的模型。33B 指令版仓库保留了 11 月 1 至 2 日上传、更新的记录。[当月报道](https://www.cls.cn/detail/1530991) [版本历史](https://huggingface.co/deepseek-ai/deepseek-coder-33b-instruct/commits/f3dd46b80f29a68b3de570a6482f98b942c4930b) |
| 2023-11-29 | DeepSeek LLM 67B · 发布 | 从代码模型扩展到通用中英文任务，当天宣布权重可下载，在线服务开放内测。[发布报道](https://www.cls.cn/detail/1530991) [仓库记录](https://huggingface.co/deepseek-ai/deepseek-llm-67b-chat/commits/main/config.json) |
| 2024-01-05 | DeepSeek LLM · 论文首版 | 比较 7B、67B 等规模的训练设计和中英文表现。此处采用论文日期。[技术报告](https://arxiv.org/abs/2401.02954) |
| 2024-01-25 | DeepSeek-Coder · 论文首版 | 利用代码库级上下文和中间填空任务训练代码补全与生成。[技术报告](https://arxiv.org/abs/2401.14196) |
| 2024-05-07 | DeepSeek-V2 · 论文首版 | 2,360 亿总参数，单个词元激活约 210 亿。混合专家减少活跃计算，多头潜在注意力压缩缓存。[架构论文](https://arxiv.org/abs/2405.04434) |
| 2024-12-26 | DeepSeek-V3 · 接口换代 | 结合混合专家、低精度训练与多词元预测。报告于 12 月 27 日提交。[更新日志](https://api-docs.deepseek.com/updates/) [报告](https://arxiv.org/abs/2412.19437) |
| 2025-01-20 | DeepSeek-R1、R1-Zero 与蒸馏系列 · 发布 | R1-Zero 展示直接强化学习的潜力与可读性问题，R1 加入冷启动等步骤，另放出六款小型衍生模型。[接口日期](https://api-docs.deepseek.com/updates/) [论文](https://arxiv.org/abs/2501.12948) [权重](https://github.com/deepseek-ai/DeepSeek-R1) |
| 2025-01-27 | Janus-Pro · 发布 | 承接 Janus 的视觉理解和图像生成路线，分别改进两种任务。[项目记录](https://github.com/deepseek-ai/Janus) |
| 2025-05-28 | R1-0528 · 更新 | 加强复杂推理与指令执行，官方推理接口同步换代。[版本记录](https://api-docs.deepseek.com/updates/) |
| 2025-08-21 | V3.1 · 更新 | 同一模型可运行思考与非思考模式，接口名与底层模型版本由此需要分别记录。[接口映射](https://api-docs.deepseek.com/updates/) |
| 2025-12-01 | V3.2、V3.2-Speciale · 发布 | 标准款支持推理和工具协作，Speciale 偏重高计算量推理，最初通过临时端点提供。[产品说明](https://api-docs.deepseek.com/news/news251201/) |
| 2026-04-24 | V4-Pro、V4-Flash · API 上线 | 分档供应，支持 OpenAI Chat Completions 与 Anthropic 两种接口格式。[兼容范围](https://api-docs.deepseek.com/updates/) |
| 2026-09-10 | V4.1-Flash · 发布 | 引入原生视觉理解，可以在同一模型里处理图文任务。[模型记录](https://api-docs.deepseek.com/updates/) |
| 2026-12-14 | V4.1-Flash-1214 · 更新 | 官方称联合使用英伟达与昇腾 950DT 训练，应用和接口同步更新。[训练设备说明](https://api-docs.deepseek.com/updates/) |

## 产业影响、历史地位与争议

- **成本数字的边界。** V3 报告表 1 记录约 278.8 万 H800 GPU 小时，按每小时 2 美元折算为 557.6 万美元。作者明确排除前期研究、架构与数据消融实验。这个数字不能代表公司全部研发开支，也不能直接套到 R1。[报告表 1 及下文](https://arxiv.org/pdf/2412.19437)
- **从开发者走向大众。** 2025-01-27，DeepSeek 应用登上美国苹果应用商店免费榜首。免费应用排名反映当时的下载热度，长期使用还要看留存和服务表现。[当日报道](https://world.chinadaily.com.cn/a/202501/27/WS67973361a310be53ce3f3b73.html)
- **小团队获得新的选择。** R1 蒸馏把推理样本用于训练已有开放模型。最大模型的研究成果能传递给较小设备，但小模型不会自动继承教师在所有任务上的质量。[蒸馏结果](https://github.com/deepseek-ai/DeepSeek-R1)
- **境外数据处理。** 韩国个人信息保护委员会 2025-04-24 披露，设备和用户输入等信息曾传给北京火山引擎科技。报告记录公司自 4 月 10 日起阻断用户输入传输，监管方另建议销毁相关数据、提高透明度。已采取的措施与监管建议分列。[调查结果](https://pipc.go.kr/eng/user/ltn/new/noticeDetail.do?bbsId=BBSMSTR_000000000001&nttId=2819)

## 公司关系

- **[阿里巴巴](阿里巴巴.md)、[Meta](Meta.md)与[Hugging Face](HuggingFace.md)**　六个 R1 蒸馏版中四个使用 Qwen、两个使用 Llama，权重通过 Hub 发布。这里能核实的是基座和渠道。[版本对应表](https://github.com/deepseek-ai/DeepSeek-R1)
- **[微软](微软.md)与[亚马逊](亚马逊.md)**　微软通过 Azure 和 GitHub、AWS 通过 Bedrock Marketplace 和 SageMaker 提供 R1 系列的获取路径。第三方托管的服务条款和官方接口不同。[微软公告](https://azure.microsoft.com/en-us/blog/deepseek-r1-is-now-available-on-azure-ai-foundry-and-github/) [AWS 公告](https://aws.amazon.com/blogs/machine-learning/deepseek-r1-model-now-available-in-amazon-bedrock-marketplace-and-amazon-sagemaker-jumpstart/)
- **[英伟达](英伟达.md)与[华为](华为.md)**　V4.1-Flash-1214 的技术记录显示两种硬件参与同一版本的训练，未披露各自用量或采购份额。[版本记录](https://api-docs.deepseek.com/updates/)
- **[腾讯](腾讯.md)、[百度](百度.md)、[字节跳动](字节跳动.md)与[MiniMax](MiniMax.md)**　元宝向普通用户提供模型切换，千帆、火山方舟和 MiniMax 套餐则提供开发者渠道。使用量可能流向 DeepSeek，账号、合同与一线支持仍留在其他平台。[元宝](https://www.news.cn/tech/20250326/4cd3518899f3492fa4ac6276d04b7245/c.html) [千帆](https://cloud.baidu.com/news/news_214c01fe-69f4-4e2e-8ca2-170aa44ad853) [火山方舟](https://console.volcengine.com/ark/region%3Acn-beijing/docs/coding-plan-personal-model-release) [MiniMax](https://platform.minimax.io/docs/m-plan/faq)

## 未来潜力与观察指标

多种硬件若能稳定支持同一模型，能减少供给中断带来的风险。若低价引来的长推理请求过多，也可能需要排队或限制频次。后续应在相同正确率下比较每道题的总费用、首个词元等待时间、峰时可用性与衍生模型采用情况。
