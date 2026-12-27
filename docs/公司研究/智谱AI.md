# 智谱 AI · 从高校研究走向本地交付与云端调用

[公司研究](索引.md) · [项目总览](../项目总览.md)

资料核对至 2026-12-27　·　日期按来源所列的公开节点记录。

**关键判断**　智谱最值得追踪的变化出现在收入结构。早期大量客户买本地部署，随后云端模型调用成为重要增长来源。项目制交付强调签约、适配和验收，云服务则每天都要面对算力成本、响应速度和客户留存。[2025 年业绩](https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0331/2026033101550_c.pdf#page=1) [2026 年中报第 29 页](https://www.hkexnews.hk/listedco/listconews/sehk/2026/0924/2026092401583.pdf#page=29)

## 经营模式与理念

智谱于 2019 年由清华大学知识工程实验室的研究成果转化而来。团队的工作从 GLM 研究延伸到商业平台，研究重点经历了中英文预训练、对话微调、工具调用和长时间任务执行。开发者既可下载部分权重，也可向平台采购接口、编程套餐或行业部署服务。2026-01-08，北京智谱华章科技股份有限公司在香港上市。[公司沿革](https://www.zhipuai.cn/zh/about) [早期项目](https://keg.cs.tsinghua.edu.cn/glm-130b/zh/posts/glm-130b/) [团队回顾](https://arxiv.org/abs/2406.12793) [上市资料](https://www.gzw.sh.gov.cn/shgzw_zxzx_gqdt/20260112/e341ad4d9f174198bb935f70bd345215.html)

2025 年公司收入约 7.24 亿元，研发开支约 31.80 亿元。本地化部署占当年收入 73.7%，云端部署占 26.3%。2026 年上半年，云端收入约 8.25 亿元，占总收入 86.5%，上年同期为 15.2%。半年与全年分开比较，才能看清经营重心转移的速度。[全年业绩第 1、7 页](https://www1.hkexnews.hk/listedco/listconews/sehk/2026/0331/2026033101550_c.pdf#page=1) [半年收入分解](https://www.hkexnews.hk/listedco/listconews/sehk/2026/0924/2026092401583.pdf#page=29)

## 模型与产品时间线

| 日期 | 名称与节点 | 变化与意义 |
| --- | --- | --- |
| 2022-08-04 | GLM-130B · 项目公开 | 1,300 亿参数的中英双语稠密模型，研究大规模双向预训练及单台多卡服务器推理。[清华项目页](https://keg.cs.tsinghua.edu.cn/glm-130b/zh/posts/glm-130b/) |
| 2023-03 | ChatGLM-6B · 开放权重 | 约 62 亿参数，采用量化后可在较小显存设备运行，降低中文对话模型的本地试用门槛。[项目回顾](https://keg.cs.tsinghua.edu.cn/yuxiao/papers/slides-2023-chatglm-agent.pdf#page=10) [仓库](https://github.com/zai-org/ChatGLM-6B) |
| 2024-01-16 | GLM-4 · 首次发布 | 展示更长上下文、多模态能力及 All Tools，助手可按目标选用浏览器、代码解释器和图像生成工具。[技术开放日](https://www.zhipuai.cn/zh/news/8) |
| 2024-06 | GLM-4 All Tools · 系列报告 | 团队回顾从 GLM-130B 到集成浏览、代码执行等工具的助手，日期取论文公开时间。[团队论文](https://arxiv.org/abs/2406.12793) |
| 2024-10-25 | AutoGLM · 首次发布 | 团队在真实手机上演示连续操作，三天后提交论文。初次演示与后来的开放框架分开记录。[团队回顾](https://www.zhipuai.cn/zh/research/145) [论文](https://arxiv.org/abs/2411.00820) |
| 2025-07-28 | GLM-4.5、4.5-Air · 发布 | 同时强化推理、代码与工具使用，提供不同计算规模。[技术博客](https://z.ai/blog/glm-4.5) |
| 2025-09-30 | GLM-4.6 · 发布 | 扩展至 200K 上下文，提高处理跨文件编程任务的能力。[开发者日志](https://docs.z.ai/release-notes/new-released) |
| 2025-12-09 | Open-AutoGLM · 开放框架 | 根据手机屏幕理解任务，提供敏感动作确认与人工接管。此处记录开放框架的时间。[当日报道](https://finance.sina.com.cn/tech/roll/2025-12-09/doc-inhaeiwp1005287.shtml) [项目说明](https://github.com/zai-org/Open-AutoGLM) |
| 2025-12-22 | GLM-4.7 · 发布 | 改进编程、推理和跨步骤任务执行。[版本日志](https://docs.z.ai/release-notes/new-released) |
| 2026-01-14 | GLM-Image · 发布 | 将自回归与扩散解码结合，重点处理文字渲染及知识密集图像。[模型日志](https://docs.z.ai/release-notes/new-released) [华为资料](https://jdc.huawei.com/jdc/refactor/viewthread?tid=1164083) |
| 2026-02-12 | GLM-5 · 技术博客 | 面向系统工程和需要长期规划的智能体任务。[研发说明](https://z.ai/blog/glm-5) |
| 2026-04-07、06-16 | GLM-5.1、5.2 · 更新 | 前者强化自主规划和持续执行，后者将上下文扩展至百万词元级。[更新日志](https://docs.z.ai/release-notes/new-released) |
| 2026-08-18、08-26 | GLM-5.3、5.3-Flash · 发布 | 先更新代码模型，后推出带原生视觉能力的 Flash，用于读取界面与检查渲染效果。[版本说明](https://docs.z.ai/release-notes/new-released) |
| 2026-11-23、12-02 | GLM-5.4 · 产品与接口 | 先上线新旗舰，随后提供标准 API。循环复用网络层，以增加推理深度。[中文发布记录](https://docs.bigmodel.cn/cn/update/new-releases) |

## 产业影响、历史地位与争议

- **中文模型走进个人设备。** ChatGLM-6B 的项目说明给出低至 6GB 显存的特定量化配置。对教学、个人试验和保密环境，它提供了一条可以自己运行、检查和调整的路线。该数值不适用于全精度训练。[部署条件](https://github.com/zai-org/ChatGLM-6B)
- **智能体进入应用权限边界。** 手机助手能减少跨应用重复操作，同时会接触屏幕内容和账号状态。项目把敏感操作确认及登录时人工接管写入设计。现实验收还应看选错对象、意外提交和中途取消能否妥善处理。[框架说明](https://github.com/zai-org/Open-AutoGLM)
- **规模扩张与盈利压力。** 2026 年上半年集团毛利率为 26.4%，上年同期为 50.0%。公司解释涉及业务组合变化。云端收入增长很快，能否覆盖设备消耗、研发和交付成本还要继续追踪。[中报毛利分析](https://www.hkexnews.hk/listedco/listconews/sehk/2026/0924/2026092401583.pdf#page=31)

## 公司关系

- **[华为](华为.md)**　GLM-Image 的公开资料记录了基于昇腾的训练合作。智谱提供模型研究，华为的价值包括算力及训练环境。[合作说明](https://jdc.huawei.com/jdc/refactor/viewthread?tid=1164083)
- **[亚马逊](亚马逊.md)**　AWS Bedrock 提供部分 GLM 版本，形成海外企业渠道。[模型目录](https://docs.aws.amazon.com/bedrock/latest/userguide/model-cards-zai.html)
- **[字节跳动](字节跳动.md)**　火山方舟同时提供 GLM 和字节自己的模型。对智谱，这条渠道能带来调用，也使企业客户更容易切换。[平台清单](https://console.volcengine.com/ark/region%3Acn-beijing/docs/coding-plan-personal-model-release)
- **[月之暗面](月之暗面.md)与[Anthropic](Anthropic.md)**　GLM、Kimi 和 Claude 都提供长时间编程与工具使用能力，构成产品替代关系。可以用相同项目的完成时间、复核成本和权限控制比较。[GLM](https://z.ai/blog/glm-5) [Kimi](https://www.kimi.com/blog/kimi-k2-6) [Claude](https://www.anthropic.com/news/claude-4)

## 未来潜力与观察指标

具备内网和云端两种交付经验，智谱有机会把一次性的客户适配变成可复用服务。反向风险是高频推理的单价降得比成本快。可观察云端毛利率、付费开发者留存、老客户扩容与智能体操作的人工干预率。
