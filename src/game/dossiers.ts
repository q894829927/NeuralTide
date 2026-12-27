import type { Company, Decision, Effect } from './types'
import { HISTORY } from './history'
export const source = {
  api: 'https://openai.com/index/openai-api/',
  ms: 'https://openai.com/index/microsoft-invests-in-and-partners-with-openai/',
  pricing: 'https://openai.com/index/new-embedding-models-and-api-updates/',
  fold: 'https://deepmind.google/blog/alphafold-a-solution-to-a-50-year-old-grand-challenge-in-biology/',
  torch:
    'https://engineering.fb.com/2015/01/16/developer-tools/fair-open-sources-deep-learning-modules-for-torch/',
  llama: 'https://about.fb.com/news/2023/07/llama-2/',
  nemotron: 'https://research.nvidia.com/publication/2024-06_nemotron-4-340b',
  dgx: 'https://nvidianews.nvidia.com/news/nvidia-launches-world-s-first-deep-learning-supercomputer',
  a100: 'https://nvidianews.nvidia.com/news/nvidias-new-ampere-data-center-gpu-in-full-production',
  cai: 'https://arxiv.org/abs/2212.08073',
  enterprise: 'https://claude.com/resources/articles/claude-for-enterprise',
  v2: 'https://arxiv.org/abs/2405.04434',
  qw: 'https://www.alibabacloud.com/en/press-room/alibaba-cloud-unveils-new-ai-model-to-support?_p_lc=1',
  qw15: 'https://qwenlm.github.io/blog/qwen1.5/',
  mistral: 'https://mistral.ai/news/announcing-mistral-7b/',
  large: 'https://mistral.ai/news/mistral-large/',
  tpu: 'https://blog.google/innovation-and-ai/infrastructure-and-cloud/google-cloud/google-cloud-offer-tpus-machine-learning/',
}
type Dossier = {
  theme: string
  facts: [number, string, string][]
  lesson: string
  risk: string
  trigger: string
  ready: (c: Company) => boolean
  choices: { name: string; benefit: string; effect: Effect }[]
}
export const DOSSIERS: Dossier[] = [
  {
    theme: '从接口到大众产品',
    facts: [
      [2019, '与微软达成投资与算力平台合作。', source.ms],
      [2020, '发布通用文本 API，让开发者将同一基础模型接入各类应用。', source.api],
      [2022, 'ChatGPT 开放研究预览，用户可直接对话和追问。', HISTORY[10][2]],
    ],
    lesson:
      '通用接口借开发者网络快速铺开，直面大众则能第一时间掌握真实需求。发新越勤，训练折扣越划算。',
    risk: '只顾扩大用户规模，可能被高额服务成本吃掉利润。先站稳搜索，再选第二个市场。',
    trigger: '至少 2 个不同领域同时有产品在售',
    ready: (c) => c.models.length >= 2,
    choices: [
      { name: '开发者平台', benefit: '推广一个 API 可联动另一领域 API，刷新行业评测纪录后下次融资额 +20%，每轮科研 +1', effect: { lab: 1 } },
      { name: '大众应用', benefit: '公开体验实收升至 80%，市场吸引力 +6%', effect: { sales: 0.06 } },
    ],
  },
  {
    theme: '把长期研究变成突破',
    facts: [
      [2016, 'AlphaGo 在五局围棋对决中取得四胜。', HISTORY[4][2]],
      [2020, 'AlphaFold 在 CASP14 蛋白质结构预测评测中取得突破。', source.fold],
    ],
    lesson: '拿可量化的高难度任务检验算法，再把研究积累迁移到新领域。抢下推理分支首研能更快攒技术分。',
    risk: '研究所和专家团队每轮都有开销。要把科研成果用于新模型的训练，才能靠新能力获得收入。',
    trigger: '掌握至少 4 项技术',
    ready: (c) => c.techs.length >= 4,
    choices: [
      { name: '基础科学', benefit: '论文首次被引用时再得 1 点技术分，每轮科研 +1', effect: { lab: 1 } },
      { name: '应用转化', benefit: '采用自己首研解锁的架构或方法时训练成本 −15%，推理 +3', effect: { stat: [0, 0, 3, 0, 0] } },
    ],
  },
  {
    theme: '用开放平台扩大影响',
    facts: [
      [2015, 'FAIR 公开用于 Torch 的深度学习模块。', source.torch],
      [2023, 'Meta 与微软联手分发 Llama 2，附带条款允许研究与商用。', source.llama],
    ],
    lesson:
      '开发者可以用开放权重训练新版本。同行每衍生一款模型，你都能获得生态分。',
    risk: '竞争者也会用你的成果缩短差距。可以先收取商业 API 费用，再把上一代转为开源。',
    trigger: '累计开放至少 2 个模型版本的权重，旧版也计入',
    ready: (c) => c.openCount >= 2,
    choices: [
      { name: '开放生态', benefit: '每轮首次有同行基于你的权重训练时，额外获得 1 点科研和 0.5 点生态分，开源吸引力 +10%', effect: { open: 0.1 } },
      { name: '社交应用', benefit: '搜索与创意共享一半品牌影响，服务成本 −8%', effect: { serve: 0.08 } },
    ],
  },
  {
    theme: '将芯片与软件打包',
    facts: [
      [2016, '推出 DGX-1，把 GPU、高速互连与深度学习软件集成进一台整机。', source.dgx],
      [2020, '发布 A100，支持将单块 GPU 切分为多个独立计算实例。', source.a100],
      [2024, '发布 Nemotron-4 340B 系列，包含基础模型、指令微调模型和奖励模型。', source.nemotron],
    ],
    lesson: '先看同行询价和外部采购。每代首批可强化训练或推理，销量没把握就选标准量产。',
    risk: '显卡能帮对手节省算力租金。供货前，先考虑这笔利润是否值得让对手提前完成模型换代。',
    trigger: '自建集群达到 2 级，且有大型或旗舰模型在售',
    ready: (c) => c.cluster >= 1 && c.models.some((m) => m.size >= 2),
    choices: [
      { name: '整机平台', benefit: '常驻算力 +5，效率 +4', effect: { extraGpu: 5, stat: [0, 0, 0, 4, 0] } },
      { name: '弹性云', benefit: '每轮固定收入 +4M，竞拍评分 +3', effect: { grant: 4, bid: 3 } },
    ],
  },
  {
    theme: '提高企业模型的可靠性',
    facts: [
      [2022, '发表“宪法 AI”论文，探索用预设准则和 AI 反馈约束模型输出。', source.cai],
      [2024, 'Claude 企业版推出单点登录、分级权限等企业管理功能。', source.enterprise],
    ],
    lesson: '企业采购会衡量模型能力、权限和可控性。可靠性加成适合高客单价的办公服务和有门槛的采购项目。',
    risk: '私有部署的效率优势未必适合大众市场。在创作和搜索领域尝试 API，保留利润空间。',
    trigger: '赢得至少 1 份采购合同',
    ready: (c) => c.tenders > 0,
    choices: [
      { name: '评测规范', benefit: '同领域复审均半价，每次认证额外获得 1 点治理分，可靠性 +3', effect: { stat: [0, 0, 0, 0, 3] } },
      { name: '开发者工具', benefit: '科研编程专业工作流只多预留 1 点算力，服务成本 −10%', effect: { serve: 0.1 } },
    ],
  },
  {
    theme: '控制每次调用的服务成本',
    facts: [
      [2024, 'DeepSeek-V2 结合混合专家与多头潜在注意力，减少激活参数及缓存开销。', source.v2],
      [2025, 'DeepSeek-R1 论文公开强化学习推理路线，以及向小模型蒸馏的实测效果。', HISTORY[13][2]],
    ],
    lesson: '让每次请求只用到部分参数，能把节省的成本转为更低的报价。蒸馏还能让小模型承担高频调用。',
    risk: '价格战会同时压缩自己的毛利。先降服务成本，再观察降价带来的份额变化。',
    trigger: '掌握至少 2 项「计算系统」技术',
    ready: (c) => c.techs.filter((k) => k.startsWith('3.')).length >= 2,
    choices: [
      { name: '稀疏计算', benefit: '服务成本 −20%，效率 +4', effect: { serve: 0.2, stat: [0, 0, 0, 4, 0] } },
      { name: '推理蒸馏', benefit: '推理 +6，研究消耗 −7%', effect: { stat: [0, 0, 6, 0, 0], research: 0.07 } },
    ],
  },
  {
    theme: '从云渠道进入业务流程',
    facts: [
      [2023, '阿里云推出通义千问，公布面向企业客户的接入和定制计划。', source.qw],
      [2024, 'Qwen1.5 提供多种参数规模，并与推理、量化和微调框架适配。', source.qw15],
    ],
    lesson:
      '云渠道让同一组能力适配多类客户，多个规格则能覆盖不同预算。先用标准模型进入多个市场，再把旗舰留给高毛利客户。',
    risk: '同时面对 5 个领域，模型很快会老化。优先更新份额下降最快的服务。',
    trigger: '至少 3 个不同领域同时有产品在售',
    ready: (c) => c.models.length >= 3,
    choices: [
      { name: '云上应用', benefit: '专属部署订单上限增至 8 点，常驻算力 +2', effect: { extraGpu: 2 } },
      { name: '行业定制', benefit: '基于自有开放模型训练私有部署产品时训练成本 −20%，投标评分 +3', effect: { tender: 3 } },
    ],
  },
  {
    theme: '开放小模型与商业旗舰',
    facts: [
      [2023, 'Mistral 7B 以 Apache 2.0 协议开源，主打小参数高效率。', source.mistral],
      [2024, 'Mistral Large 通过自有平台与 Azure 分发。', source.large],
    ],
    lesson: '小模型争取开发者，旗舰用商业渠道回收研发费用。两种许可可以在不同产品线上互补。',
    risk: '低价小模型的生命周期较短。通过借用开放基础模型和快速迭代，保持评测竞争力。',
    trigger: '曾开放模型权重，且至少 2 个不同领域同时有产品在售',
    ready: (c) => c.openCount > 0 && c.models.length >= 2,
    choices: [
      { name: '轻量产品线', benefit: '训练成本 −16%，效率 +4', effect: { train: 0.16, stat: [0, 0, 0, 4, 0] } },
      { name: '双轨分发', benefit: '市场吸引力 +10%，开源吸引力 +10%', effect: { sales: 0.1, open: 0.1 } },
    ],
  },
  {
    theme: '搜索入口与开放模型并行',
    facts: [
      [
        2023,
        '文心一言面向对话场景发布，底层搭载文心大模型。',
        'https://ir.baidu.com/static-files/6053f234-9dbd-4afb-b300-7fcba9cb6f27#page=103',
      ],
      [
        2025,
        '开放文心 4.5 系列，覆盖多种架构和规模，并接入千帆平台。',
        'https://ir.baidu.com/news-releases/news-release-details/baidu-announces-second-quarter-2025-results/',
      ],
    ],
    lesson: '搜索入口奖励回答速度和相关性。知识积累还能用于企业检索。两类客户对定价与交付方式的要求不同。',
    risk: '全线都用大模型会拖慢高频服务，面对注重速度或端侧部署的客户，不妨试试蒸馏或小模型。',
    trigger: '有「搜索助手」产品在售，且掌握至少 2 项「语言建模」技术',
    ready: (c) => c.models.some((m) => m.sector === 1) && c.techs.filter((k) => k[0] === '1').length >= 2,
    choices: [
      { name: '知识搜索', benefit: '语言 +6，服务成本 −12%', effect: { stat: [0, 6, 0, 0, 0], serve: 0.12 } },
      { name: '开放千帆', benefit: '开源吸引力 +16%，每轮科研 +1', effect: { open: 0.16, lab: 1 } },
    ],
  },
  {
    theme: '企业工具走向多模态创作',
    facts: [
      [
        2023,
        '腾讯在腾讯云发布混元，企业可使用 API 接入。',
        'https://www.tencent.com/tencent-unveils-hunyuan-its-proprietary-large-foundation-model-on-tencent-cloud/',
      ],
      [2025, '混元 3D 2.0 论文介绍了从几何形状到纹理的分阶段生成方法。', 'https://arxiv.org/abs/2501.12202'],
    ],
    lesson: '同一基础模型可接入办公软件和内容生产工具。企业重视交付，创作者更在意视觉效果和单价。',
    risk: '推广需要占用行动。用客户画像判断从办公切到创作的时机，避免多头扩张。',
    trigger: '赢得 1 份采购合同，或至少 2 个不同领域同时有商业 API 在售',
    ready: (c) => c.tenders > 0 || c.models.filter((m) => m.license === 'api').length >= 2,
    choices: [
      { name: '协作套件', benefit: '投标评分 +4，私有部署收入 +10%', effect: { tender: 4, license: 0.1 } },
      { name: '三维创作', benefit: '视觉 +8，开源吸引力 +10%', effect: { stat: [8, 0, 0, 0, 0], open: 0.1 } },
    ],
  },
  {
    theme: '从单张画面到多镜头叙事',
    facts: [
      [
        2025,
        '公布 Seedream 3.0 技术报告，重点改进文生图效果与小字渲染。',
        'https://seed.bytedance.com/en/blog/seedream-3-0-text-to-image-model-technical-report-released',
      ],
      [
        2025,
        '发布 Seedance 1.0，支持图文输入与多镜头视频生成。',
        'https://seed.bytedance.com/en/blog/tech-report-of-seedance-1-0-is-now-publicly-available',
      ],
    ],
    lesson: '图像和文字的联合训练有利于创作工具。推广可抢到用户，足够低的单位成本才能把需求转化成利润。',
    risk: '创作市场对价格敏感。降价前先看报价与服务成本的差额，再估算销售收入能否覆盖训练成本。',
    trigger: '有「创意内容」产品在售，且所有领域合计发布过至少 3 个模型版本',
    ready: (c) => c.count >= 3 && c.models.some((m) => m.sector === 2),
    choices: [
      { name: '创作工具', benefit: '视觉 +7，语言 +4', effect: { stat: [7, 4, 0, 0, 0] } },
      { name: '内容分发', benefit: '市场吸引力 +10%，服务成本 −10%', effect: { sales: 0.1, serve: 0.1 } },
    ],
  },
  {
    theme: '通用语言与工具调用',
    facts: [
      [2024, 'ChatGLM 论文梳理了从 GLM-130B 到 GLM-4 工具调用的技术演进。', 'https://arxiv.org/abs/2406.12793'],
      [2025, '发布 GLM-4.5，将智能体、推理与编程能力统一训练。', 'https://arxiv.org/abs/2508.06471'],
    ],
    lesson: '科研编程看重推理，问答看重语言。两条技术线的结合可以用共同基础模型覆盖不同任务。',
    risk: '多线并进会拖慢高阶技术进度，多留意启发和交叉研究，尽量别错过首研窗口。',
    trigger: '「语言建模」和「推理决策」各掌握至少 2 项技术',
    ready: (c) => ['1', '2'].every((i) => c.techs.filter((k) => k[0] === i).length >= 2),
    choices: [
      { name: '智能体研究', benefit: '推理 +6，科研 +2', effect: { stat: [0, 0, 6, 0, 0], lab: 2 } },
      { name: '开发平台', benefit: '训练成本 −10%，开源吸引力 +14%', effect: { train: 0.1, open: 0.14 } },
    ],
  },
  {
    theme: '从处理器到行业交付',
    facts: [
      [
        2019,
        '华为年报介绍昇腾 910 训练处理器与昇思 MindSpore 计算框架。',
        'https://solar.huawei.com/~/media/Solar/company/AnnualReport2019_en.pdf#page=65',
      ],
      [
        2023,
        '发布多种盘古行业模型和昇腾 AI 云服务，场景包括矿山与气象。',
        'https://www.huawei.com/en/news/2023/9/ascend-aicloud-service',
      ],
    ],
    lesson: '走昇腾路线，可随首批备货选择集群互联或行业适配。走盘古路线，可用已认证的私有部署模型中标，建立行业标杆。',
    risk: '昇腾定向供货要看买方下轮是否下单。盘古带案例投标会放弃本轮同领域的额外续约。',
    trigger: '自建集群达到 2 级，且有私有部署模型在售',
    ready: (c) => c.cluster >= 1 && c.models.some((m) => m.license === 'private'),
    choices: [
      { name: '昇腾芯片对外供货', benefit: '常驻算力 +4，训练成本 −8%。2019 年起可生产昇腾卡，每代首批可选集群互联或行业适配。', effect: { extraGpu: 4, train: 0.08 } },
      { name: '盘古行业纵深', benefit: '可靠性 +8，投标评分 +4。已认证的私有部署模型中标后成为行业标杆，可留住更多客户或带案例投标。', effect: { stat: [0, 0, 0, 0, 8], tender: 4 } },
    ],
  },
  {
    theme: '让助手进入已有工作流',
    facts: [
      [
        2022,
        'GitHub Copilot 向开发者正式开放。',
        'https://github.blog/news-insights/product-news/github-copilot-is-generally-available-to-all-developers/',
      ],
      [
        2023,
        '微软公布 Microsoft 365 Copilot，计划把生成式 AI 接入常用办公软件。',
        'https://blogs.microsoft.com/blog/2023/03/16/introducing-microsoft-365-copilot-your-copilot-for-work/',
      ],
    ],
    lesson: '企业席位提供持续渠道。与模型供应商合作能减少重复投入，编程助手和办公产品也能共用部分技术。',
    risk: '大客户合同有交付间隔。空档期依靠日常订阅和其他领域维持现金流。',
    trigger: '与其他公司达成过合作，或累计赢得至少 2 份采购合同',
    ready: (c) => c.deals > 0 || c.tenders >= 2,
    choices: [
      { name: '办公订阅', benefit: '私有部署收入 +9%，可靠性 +5', effect: { license: 0.09, stat: [0, 0, 0, 0, 5] } },
      { name: '开发者云', benefit: '科研 +1，市场吸引力 +10%', effect: { lab: 1, sales: 0.1 } },
    ],
  },
  {
    theme: '集中算力与快速迭代',
    facts: [
      [2024, 'xAI 开源采用混合专家架构的 Grok-1 基础模型权重。', 'https://x.ai/news/grok-os'],
      [2025, '在 Colossus 集群上训练出 Grok 3，引入深度推理能力。', 'https://x.ai/news/grok-3'],
    ],
    lesson: '暂时的算力优势能转化为更早的旗舰发布。训练前抢到租约，常比长期持有闲置设备省钱。',
    risk: '竞拍金与固定维护费都会挤压研发预算。注意资本周期，不要依赖下一轮融资解围。',
    trigger: '有旗舰模型在售，或自建集群达到 3 级',
    ready: (c) => c.models.some((m) => m.size === 3) || c.cluster >= 2,
    choices: [
      { name: '超级集群', benefit: '扩建成本 −20%，常驻算力 +4', effect: { build: 0.2, extraGpu: 4 } },
      { name: '推理前沿', benefit: '推理 +8，每轮科研 +1', effect: { stat: [0, 0, 8, 0, 0], lab: 1 } },
    ],
  },
  {
    theme: '用工具和演示连接开发者',
    facts: [
      [2019, 'Transformers 论文介绍用于调用多种预训练模型的统一工具库。', 'https://arxiv.org/abs/1910.03771'],
      [2021, '推出 Spaces 与 Gradio 组合方案，方便开发者托管在线交互演示。', 'https://huggingface.co/blog/gradio-spaces'],
    ],
    lesson: '工具、模型和可运行演示共同降低试用成本。适合在技术更新前建立权重标准，让同行沿用你的基础模型。',
    risk: '开源托管的单价收入较低。保证文档与模型吸引用户，同时用商业产品支撑社区开支。',
    trigger: '举办 1 场开发者日',
    ready: (c) => c.meetups > 0,
    choices: [
      { name: '模型仓库', benefit: '研究消耗 −7%，开源吸引力 +12%', effect: { research: 0.07, open: 0.12 } },
      { name: '托管推理', benefit: '服务成本 −16%，每轮固定收入 +2M', effect: { serve: 0.16, grant: 2 } },
    ],
  },
  {
    theme: '长文推理与工具编排',
    facts: [
      [2025, 'Kimi k1.5 报告探讨强化学习、长上下文扩展与长短思维链推理。', 'https://arxiv.org/abs/2501.12599'],
      [2025, 'Kimi K2 报告推出面向工具调用与智能体任务的混合专家模型。', 'https://arxiv.org/abs/2507.20534'],
    ],
    lesson: '多步任务要把理解和推理接起来。既要训练出大模型，也要关注在高频请求里如何节省服务成本。',
    risk: '过早做大规模训练容易透支。尽可能先找到愿意付溢价的专业客户。',
    trigger: '曾发布评测达到 50 分的模型，下架后仍计入',
    ready: (c) => c.best >= 50,
    choices: [
      { name: '长文助手', benefit: '语言 +7，服务成本 −12%', effect: { stat: [0, 7, 0, 0, 0], serve: 0.12 } },
      { name: '工具编排', benefit: '推理 +7，效率 +5', effect: { stat: [0, 0, 7, 5, 0] } },
    ],
  },
  {
    theme: '长上下文与语音产品',
    facts: [
      [2025, 'MiniMax-01 论文将 Lightning Attention 与混合专家架构结合。', 'https://arxiv.org/abs/2501.08313'],
      [2025, 'MiniMax-Speech 论文介绍利用说话人编码器合成语音。', 'https://arxiv.org/abs/2505.07916'],
    ],
    lesson: '对长序列的投入可以支撑文档与内容服务。跨领域时要区分买方是在意延迟、语义，还是可定制性。',
    risk: '多种模态同时投入很难保持领先。选择市场缺口最大的方向先迭代。',
    trigger: '「计算系统」和「语言建模」各掌握至少 1 项技术，且至少 2 个领域同时有产品在售',
    ready: (c) => c.models.length >= 2 && ['1', '3'].every((i) => c.techs.some((k) => k[0] === i)),
    choices: [
      { name: '实时交互', benefit: '效率 +6，市场吸引力 +8%', effect: { stat: [0, 0, 0, 6, 0], sales: 0.08 } },
      { name: '长序列研发', benefit: '科研 +2，语言 +5', effect: { lab: 2, stat: [0, 5, 0, 0, 0] } },
    ],
  },
  {
    theme: '开放图像生成工具',
    facts: [
      [
        2022,
        'Stability AI 与合作研究团队共同发布 Stable Diffusion。',
        'https://stability.ai/news-updates/celebrating-one-year-of-stable-diffusion',
      ],
      [
        2023,
        '在图像模型基础上推出视频生成模型 Stable Video Diffusion。',
        'https://stability.ai/news-updates/stable-video-diffusion-open-ai-video-model',
      ],
    ],
    lesson: '开放的基础视觉模型能让社区补全插件和工作流，也给其他团队提供低成本训练起点。',
    risk: '如果视觉需求没有增长，单一技术优势很快饱和。可以把成果移植到工业检测或图文检索。',
    trigger: '曾开放「工业视觉」或「创意内容」模型的权重，且掌握至少 2 项「机器感知」技术',
    ready: (c) =>
      c.opened.some((m) => [0, 2].includes(m.sector)) && c.techs.filter((k) => k[0] === '0').length >= 2,
    choices: [
      { name: '社区插件', benefit: '开源吸引力 +15%，科研 +1', effect: { open: 0.15, lab: 1 } },
      { name: '专业工作室', benefit: '视觉 +6，训练成本 −10%', effect: { stat: [6, 0, 0, 0, 0], train: 0.1 } },
    ],
  },
  {
    theme: '端侧体验与私有云计算',
    facts: [
      [
        2024,
        '苹果公布端侧计算与私有云计算的协同方案。',
        'https://security.apple.com/blog/private-cloud-compute/',
      ],
      [
        2025,
        '在 WWDC 上推出 Foundation Models 框架，方便开发者调用端侧模型。',
        'https://developer.apple.com/videos/play/wwdc2025/286/',
      ],
    ],
    lesson: '设备端应用在本地处理常见需求，能兼顾延迟与隐私。适合从轻量模型起步，争取可靠性认证。',
    risk: '小模型难以刷新通用评测纪录，可通过微调与审校数据，提升在目标客户群中的匹配度。',
    trigger: '通过 1 次可靠性认证，或同时有至少 2 款微型模型在售',
    ready: (c) => c.audits > 0 || c.models.filter((m) => m.size === 0).length >= 2,
    choices: [
      { name: '端侧框架', benefit: '效率 +7，服务成本 −12%', effect: { stat: [0, 0, 0, 7, 0], serve: 0.12 } },
      { name: '私密计算', benefit: '可靠性 +7，私有部署收入 +9%', effect: { stat: [0, 0, 0, 0, 7], license: 0.09 } },
    ],
  },
  {
    theme: '企业治理与开放许可',
    facts: [
      [
        2023,
        '推出 watsonx，产品规划涵盖模型开发、数据管理和治理工具。',
        'https://newsroom.ibm.com/2023-05-09-IBM-Unveils-the-Watsonx-Platform-to-Power-Next-Generation-Foundation-Models-for-Business',
      ],
      [
        2024,
        '发布采用 Apache 2.0 许可的 Granite 3.0 语言模型。',
        'https://newsroom.ibm.com/2024-10-21-ibm-introduces-granite-3-0-high-performing-ai-models-built-for-business',
      ],
    ],
    lesson: '开放权重与企业交付可以分工。一条产品线积累复用，另一条用审查和私有部署竞争合同。',
    risk: '审查的是具体版本。频繁换代会让认证投入打水漂，先确认目标客户再排期。',
    trigger: '通过 1 次可靠性认证，或赢得 1 份采购合同',
    ready: (c) => c.audits >= 1 || c.tenders >= 1,
    choices: [
      { name: '治理工具链', benefit: '可靠性 +5，投标评分 +5', effect: { stat: [0, 0, 0, 0, 5], tender: 5 } },
      { name: '开放企业套件', benefit: '开源吸引力 +12%，私有部署收入 +8%', effect: { open: 0.12, license: 0.08 } },
    ],
  },
  {
    theme: '云平台与专用加速芯片',
    facts: [
      [
        2023,
        'Amazon Bedrock 正式商用，在同一托管平台提供多家公司的基础模型。',
        'https://aws.amazon.com/blogs/aws/amazon-bedrock-is-now-generally-available-build-and-scale-generative-ai-applications-with-foundation-models/',
      ],
      [
        2024,
        'AWS 推出搭载 Trainium2 芯片的 EC2 Trn2 实例。',
        'https://aws.amazon.com/cn/about-aws/whats-new/2024/12/amazon-ec2-trn2-instances-available/',
      ],
    ],
    lesson: '算力可在自研与供货间切换。同行扎堆发布旗舰产品时，把空闲自有额度挂上交易市场。',
    risk: '成交要看同行实际补租。高价挂牌若遇竞争出价，可能整轮闲置。',
    trigger: '累计出租至少 6 点算力，或自建集群达到 3 级',
    ready: (c) => c.hosted >= 6 || c.cluster >= 2,
    choices: [
      { name: '芯片自研', benefit: '自建集群每升 1 级服务成本 −3%，扩建成本 −12%', effect: { build: 0.12 } },
      { name: '多模型平台', benefit: '托管部署费降至 3M，已托管其他领域时再次托管免行动（每轮限 1 次），市场吸引力 +5%', effect: { sales: 0.05 } },
    ],
  },
  {
    theme: '把检索接入企业知识库',
    facts: [
      [
        2024,
        '发布 Command R，主打规模化检索增强生成与工具调用。',
        'https://docs.cohere.com/changelog/command-r-retrieval-augmented-generation-at-production-scale',
      ],
      [
        2025,
        'Command A 围绕多语言、工具调用和企业检索任务继续迭代。',
        'https://docs.cohere.com/v2/changelog/command-a',
      ],
    ],
    lesson: '不同市场愿意为私有部署支付的溢价差别很大。把通用搜索产品与企业内部助手拆开经营。',
    risk: '私有产品在创作市场很难扩散。客户转向开放渠道时，别把所有产品锁在同一许可上。',
    trigger: '同时有至少 2 款私有部署模型在售',
    ready: (c) => c.models.filter((m) => m.license === 'private').length >= 2,
    choices: [
      { name: '多语言检索', benefit: '语言 +6，每轮科研 +1', effect: { stat: [0, 6, 0, 0, 0], lab: 1 } },
      { name: '内网交付', benefit: '私有部署收入 +11%，投标评分 +4', effect: { license: 0.11, tender: 4 } },
    ],
  },
  {
    theme: '从有据可查的答案到研究工具',
    facts: [
      [
        2025,
        '基于 Llama 3.3 70B 训练 Sonar，重点优化搜索回答的准确性与可读性。',
        'https://www.perplexity.ai/en-GB/hub/blog/meet-new-sonar',
      ],
      [
        2025,
        '推出 Perplexity Labs，把检索、代码执行与报告制作组合成项目工具。',
        'https://www.perplexity.ai/en-GB/hub/blog/introducing-perplexity-labs',
      ],
    ],
    lesson: '有合适的开源模型时，可以省下早期训练支出。资金腾出来后，尽快触及科研或办公客户。',
    risk: '只靠外部权重会受到供给与能力上限限制。储备一条自己的语言或推理路线。',
    trigger: '曾用同行的权重发布模型，或「搜索助手」和「科研编程」同时有产品在售',
    ready: (c) => c.licensed > 0 || [1, 4].every((i) => c.models.some((m) => m.sector === i)),
    choices: [
      { name: '实时答案', benefit: '服务成本 −14%，市场吸引力 +7%', effect: { serve: 0.14, sales: 0.07 } },
      { name: '研究工作台', benefit: '推理 +6，可靠性 +5', effect: { stat: [0, 0, 6, 0, 5] } },
    ],
  },
  {
    theme: '视频生成与创作工具',
    facts: [
      [2023, '发布 Gen-2，支持用文字、图像或视频片段生成新视频。', 'https://runway.com/research/gen-2'],
      [
        2024,
        '发布 Gen-3 Alpha，介绍面向大规模多模态训练的新基础设施。',
        'https://runway.com/research/introducing-gen-3-alpha',
      ],
    ],
    lesson: '创作领域能放大视觉优势。想把领先转化为长期订单，需在渲染成本与版本更新中取舍。',
    risk: '单一领域会跟着创作工具的热度起伏。用同一批感知技术开拓工业视觉可以分散风险。',
    trigger: '有「创意内容」产品在售，且该产品的评测达到 43 分',
    ready: (c) => c.models.some((m) => m.sector === 2 && m.quality >= 43),
    choices: [
      { name: '专业剪辑', benefit: '视觉 +7，语言 +4', effect: { stat: [7, 4, 0, 0, 0] } },
      { name: '实时预览', benefit: '效率 +5，服务成本 −14%', effect: { stat: [0, 0, 0, 5, 0], serve: 0.14 } },
    ],
  },
  {
    theme: '算力设施和多模态并行',
    facts: [
      [
        2023,
        '依托商汤 AI 大装置 SenseCore，面向公众开放“商量 SenseChat”。',
        'https://www.sensetime.com/cn/news/51167247',
      ],
      [
        2024,
        '发布日日新 5.0，并介绍算力基础设施与训练算法的联合调优。',
        'https://www.sensetime.com/cn/news/51168386',
      ],
    ],
    lesson: '先靠感知技术打开工业市场。把空余算力用于更大规模的模型，或在紧缺时对外供货。',
    risk: '集群无论开工与否都要维护。逆周期扩建前，先看行业实际补租量。',
    trigger: '自建集群达到 2 级，且有「工业视觉」产品在售',
    ready: (c) => c.cluster > 0 && c.models.some((m) => m.sector === 0),
    choices: [
      { name: '公共算力设施', benefit: '常驻算力 +3，每轮固定收入 +2M', effect: { extraGpu: 3, grant: 2 } },
      {
        name: '多模态实验室',
        benefit: '视觉 +4，语言 +5，研究消耗 −5%',
        effect: { stat: [4, 5, 0, 0, 0], research: 0.05 },
      },
    ],
  },
  {
    theme: '教育场景和专用助手',
    facts: [
      [
        2023,
        '发布讯飞星火，展示教育、办公等场景的应用。',
        'https://edu.iflytek.com/about-us/news/company-news/83.html',
      ],
      [
        2024,
        '发布星火 V4.0 和教育产品，涵盖作业批阅与个性化辅导。',
        'https://edu.iflytek.com/about-us/news/company-news/1095',
      ],
    ],
    lesson: '用语言专长切入问答，在强调可靠性的客户面前，认证与采购记录可以巩固优势。',
    risk: '自行交付订单时，下轮不能投标。委托交付则可以连续投标。同一套语料也可以做面向个人的助手来平滑收入。',
    trigger: '在至少 2 个不同领域获得可靠性认证，或赢得 1 份采购合同',
    ready: (c) => c.sectorsAudited.length >= 2 || c.tenders > 0,
    choices: [
      { name: '教学助手', benefit: '语言 +5，可靠性 +4', effect: { stat: [0, 5, 0, 0, 4] } },
      { name: '场景交付', benefit: '私有部署收入 +10%，服务成本 −9%', effect: { license: 0.1, serve: 0.09 } },
    ],
  },
  {
    theme: '短视频社区与生成工具',
    facts: [
      [
        2024,
        '推出视频生成模型可灵，开放测试。',
        'https://ir.kuaishou.com/news-releases/news-release-details/kuaishou-unveils-proprietary-video-generation-model-kling/',
      ],
      [
        2025,
        '发布可灵 2.0，升级视频和图像生成模型。',
        'https://ir.kuaishou.com/news-releases/news-release-details/kling-ai-advances-20-era-empowering-everyone-tell-great-stories/',
      ],
    ],
    lesson: '社区分发能帮新工具触达更多创作者。高峰需求下要判断是降价抢份额，还是保护每次调用利润。',
    risk: '降价能迅速给对手施压，也可能拖累全行业一起让利。动手前先用报价预演检查利润变化。',
    trigger: '累计发布至少 4 个模型版本，或有「创意内容」产品在售且公司曾获单轮用户总量第一',
    ready: (c) => (c.roundsLed > 0 && c.models.some((m) => m.sector === 2)) || c.count >= 4,
    choices: [
      { name: '大众创作', benefit: '市场吸引力 +10%，效率 +4', effect: { sales: 0.1, stat: [0, 0, 0, 4, 0] } },
      { name: '专业生成', benefit: '视觉 +6，常驻算力 +2', effect: { stat: [6, 0, 0, 0, 0], extraGpu: 2 } },
    ],
  },
  {
    theme: '轻量推理与视觉语言',
    facts: [
      [
        2025,
        '小米团队开源 MiMo，系统梳理了从预训练到后训练打磨推理能力的方案。',
        'https://arxiv.org/abs/2505.07608',
      ],
      [2025, '发布 MiMo-VL 技术报告，公布视觉语言理解与多模态推理路线。', 'https://arxiv.org/abs/2506.03569'],
    ],
    lesson: '效率与推理可以同时积累。开放一款成本可控的小模型，再决定加大训练还是扩大终端覆盖。',
    risk: '普及之后，托管服务的薄利容易被维护费吃掉。跟踪各领域的成本，把预算留给第二代。',
    trigger: '掌握至少 3 项技术，且有微型或标准规模的开源模型在售',
    ready: (c) => c.models.some((m) => m.size <= 1 && m.license === 'open') && c.techs.length >= 3,
    choices: [
      { name: '设备协同', benefit: '效率 +6，视觉 +4', effect: { stat: [4, 0, 0, 6, 0] } },
      { name: '推理社区', benefit: '开源吸引力 +10%，研究消耗 −7%', effect: { open: 0.1, research: 0.07 } },
    ],
  },
  {
    theme: '开放基础模型与专业知识',
    facts: [
      [2023, '开源 Baichuan 2 中英文大语言模型系列，并公开技术报告。', 'https://arxiv.org/abs/2309.10305'],
      [2025, 'Baichuan-M1 报告探讨医疗专业模型的训练与评测方法。', 'https://arxiv.org/abs/2502.12671'],
    ],
    lesson: '先让开发者接触通用模型，随后把研究资源集中在推理和可靠性上，拓展高要求客户。',
    risk: '专业化过早会错过用户扩张。可用低成本产品保留大众市场，再为重点客户申请审查。',
    trigger: '通过至少 1 次可靠性认证，且掌握至少 5 项技术',
    ready: (c) => c.audits >= 1 && c.techs.length >= 5,
    choices: [
      {
        name: '开放语言工程',
        benefit: '语言 +5，开源吸引力 +12%',
        effect: { stat: [0, 5, 0, 0, 0], open: 0.12 },
      },
      { name: '专业评测', benefit: '推理 +5，可靠性 +6', effect: { stat: [0, 0, 5, 0, 6] } },
    ],
  },
]
export const CASES: Decision[] = [
  {
    year: 2015,
    title: '共享训练工具',
    source: source.torch,
    fact: 'FAIR 公开了 Torch 的深度学习模块。',
    text: '你的研究员也写出了一套工具，准备如何分发？',
    options: [
      { name: '公开代码', detail: '生态 +3，科研 +3', eco: 3, science: 3 },
      { name: '发布专业版', detail: '资金 +11M', cash: 11 },
      { name: '内部迭代', detail: '科研 +9', science: 9 },
    ],
  },
  {
    year: 2016,
    title: '整机进入实验室',
    source: source.dgx,
    fact: '英伟达推出 DGX-1，将 GPU 与深度学习软件集成进一台整机。',
    text: '本地代理商开放首批试用名额。',
    options: [
      { name: '预订一台', detail: '资金 −5M，3 轮算力 +8', cash: -5, gpu: 8 },
      { name: '合作评测', detail: '科研 +6，声誉 +2', science: 6, rep: 2 },
      { name: '帮忙集成', detail: '资金 +10M', cash: 10 },
    ],
  },
  {
    year: 2017,
    title: '专用芯片上云',
    source: source.tpu,
    fact: '谷歌宣布第二代 TPU 将登陆 Google Cloud，用于模型训练与推理。',
    text: '是迁移工具链，还是保留通用硬件？',
    options: [
      { name: '适配云端', detail: '3 轮算力 +5，科研 +2', gpu: 5, science: 2 },
      { name: '维护兼容层', detail: '生态 +2，声誉 +2', eco: 2, rep: 2 },
      { name: '优化现有系统', detail: '科研 +8', science: 8 },
    ],
  },
  {
    year: 2019,
    title: '云服务商的支票',
    source: source.ms,
    fact: '微软宣布向 OpenAI 投资 10 亿美元，双方合作开发软硬件平台。',
    text: '本地云服务商也来谈合作，正等你答复。',
    options: [
      { name: '接受独家赞助', detail: '资金 +18M，声誉 −4', cash: 18, rep: -4 },
      { name: '共建算力', detail: '3 轮算力 +6，科研 +3', gpu: 6, science: 3 },
      { name: '坚持独立', detail: '生态 +3，声誉 +2', eco: 3, rep: 2 },
    ],
  },
  {
    year: 2020,
    title: '把模型做成接口',
    source: source.api,
    fact: 'OpenAI 发布通用文本 API，开发者可直接把模型能力集成到自家产品中。',
    text: '下一笔预算该花在哪里？',
    options: [
      { name: '补贴开发者', detail: '资金 −5M，全领域品牌 +8', cash: -5, brand: 8 },
      { name: '预售调用额度', detail: '资金 +12M', cash: 12 },
      { name: '发布示例库', detail: '生态 +3，科研 +4', eco: 3, science: 4 },
    ],
  },
  {
    year: 2022,
    title: '排队试用的夜晚',
    source: HISTORY[10][2],
    fact: 'ChatGPT 研究预览上线，用自然语言连续追问成为产品入口。',
    text: '试用申请比预期多了十倍，如何应对？',
    options: [
      { name: '投入扩容', detail: '资金 −4M，3 轮算力 +6，全领域品牌 +3', cash: -4, gpu: 6, brand: 3 },
      { name: '限量邀请', detail: '科研 +8，声誉 +2', science: 8, rep: 2 },
      { name: '公布评测集', detail: '生态 +4', eco: 4 },
    ],
  },
  {
    year: 2023,
    title: '下载，还是调用？',
    source: source.llama,
    fact: 'Llama 2 附带许可条件开放权重，允许用于研究与商业场景。',
    text: '合作伙伴急着了解你的分发策略。',
    options: [
      { name: '建立模型镜像', detail: '生态 +5，资金 −5M', eco: 5, cash: -5 },
      { name: '提供模型托管服务', detail: '资金 +12M，全领域品牌 +2', cash: 12, brand: 2 },
      { name: '适配行业数据', detail: '科研 +11', science: 11 },
    ],
  },
  {
    year: 2024,
    title: '每次调用再便宜一点',
    source: source.pricing,
    fact: 'OpenAI 下调 GPT-3.5 Turbo 的输入与输出价格。',
    text: '行业开始比拼单位成本。产品价格可在市场单独调整。',
    options: [
      { name: '投入推广', detail: '资金 −5M，全领域品牌 +10', cash: -5, brand: 10 },
      { name: '优化缓存', detail: '科研 +12', science: 12 },
      { name: '增加服务保障', detail: '声誉 +5，资金 +4M', rep: 5, cash: 4 },
    ],
  },
  {
    year: 2025,
    title: '推理走向小模型',
    source: HISTORY[13][2],
    fact: 'DeepSeek 发布 R1 系列及多个蒸馏版本。',
    text: '推理技术走向普及。你会怎样让它进入更多应用？',
    options: [
      { name: '公开技术笔记', detail: '生态 +4，声誉 +2', eco: 4, rep: 2 },
      { name: '优化小模型', detail: '科研 +14', science: 14 },
      { name: '授权部署工具', detail: '资金 +15M', cash: 15 },
    ],
  },
  {
    year: 2026,
    title: '把模型放到哪朵云上',
    source: 'https://blogs.microsoft.com/blog/2026/04/27/the-next-phase-of-the-microsoft-openai-partnership/',
    fact: '4 月，微软与 OpenAI 调整协议。微软仍是主要云合作方，OpenAI 可通过其他云平台提供全部产品。',
    text: '一家长期伙伴希望优先上线你的产品，另一家提出了更便宜的算力报价。',
    options: [
      { name: '继续优先合作', detail: '治理 +5，声誉 +2，资金 −8M', cash: -8, civic: 5, rep: 2 },
      { name: '同时接入多家平台', detail: '生态 +4，科研 +6', eco: 4, science: 6 },
      { name: '换取算力折扣', detail: '3 轮算力 +8，资金 +5M', gpu:8, cash:5 },
    ],
  },
]
