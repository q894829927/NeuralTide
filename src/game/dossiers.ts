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
    theme: '开发者接口与大众应用',
    facts: [
      [2019, '获得微软投资，双方合作建设算力平台。', source.ms],
      [2020, '推出通用文本 API，开发者可以在不同应用中调用同一个基础模型。', source.api],
      [2022, 'ChatGPT 研究预览版上线，用户可以在对话中连续追问。', HISTORY[10][2]],
    ],
    lesson:
      '商业 API 发布当轮，推广它不耗行动点，适合趁新品上线试探需求。训练成本较低，后续换代也能省下不少资金。',
    risk: '用户增长也会增加服务开销。先看搜索助手的产品贡献，再决定是否进入第二个领域。',
    trigger: '至少 2 个不同领域同时有产品在售',
    ready: (c) => c.models.length >= 2,
    choices: [
      { name: '开发者平台', benefit: '推广一款 API 时，可免费推广另一领域的 API。刷新行业评测纪录后，下次融资额提高 20%。每轮多得 1 点科研。', effect: { lab: 1 } },
      { name: '大众应用', benefit: '「公开体验」按原价的 80% 收费，市场吸引力 +6%。', effect: { sales: 0.06 } },
    ],
  },
  {
    theme: '从围棋到蛋白质结构预测',
    facts: [
      [2016, 'AlphaGo 在与李世石的五局围棋比赛中赢了四局。', HISTORY[4][2]],
      [2020, 'AlphaFold 在 CASP14 蛋白质结构预测评测中取得突破。', source.fold],
    ],
    lesson: '在科研编程领域，推理能力直接影响客户选择。优先争取推理分支的首研，还能积累技术分。',
    risk: '研究所和专家团队每轮都要花钱。为下一款模型留好训练预算，尽早让新技术带来收入。',
    trigger: '掌握至少 4 项技术',
    ready: (c) => c.techs.length >= 4,
    choices: [
      { name: '基础科学', benefit: '每轮多得 1 点科研。已发表技术首次被引用，技术分 +1。每轮最多 2 次。', effect: { lab: 1 } },
      { name: '应用转化', benefit: '推理提高 3 分。使用自己首研解锁的架构或训练方法时，基础训练成本再降 15%。', effect: { stat: [0, 0, 3, 0, 0] } },
    ],
  },
  {
    theme: '开放模型与开发者社区',
    facts: [
      [2015, 'FAIR 团队公开了为 Torch 开发的深度学习模块。', source.torch],
      [2023, 'Meta 与微软合作发布 Llama 2。许可条款允许研究和商业使用。', source.llama],
    ],
    lesson:
      '开发者可以用你开放的权重训练新模型。同行每训练出一款衍生模型，你都能获得生态分。',
    risk: '竞争对手也能利用这些权重缩小差距。可以先通过商业 API 收费，等新版上市再开放旧版。',
    trigger: '累计开放至少 2 个模型版本的权重，旧版也计入',
    ready: (c) => c.openCount >= 2,
    choices: [
      { name: '开放生态', benefit: '开源吸引力提高 10%。每轮第一次有同行用你的权重训练新模型时，你额外获得 1 点科研和 0.5 点生态分。', effect: { open: 0.1 } },
      { name: '社交应用', benefit: '搜索助手与创意内容各自获得对方一半的品牌加成。服务成本降低 8%。', effect: { serve: 0.08 } },
    ],
  },
  {
    theme: '深度学习整机与计算平台',
    facts: [
      [2016, '推出 DGX-1，把 GPU、高速互连与深度学习软件集成进一台整机。', source.dgx],
      [2020, '发布 A100，支持将单块 GPU 切分为多个独立计算实例。', source.a100],
      [2024, '发布 Nemotron-4 340B 系列，包含基础模型、指令微调模型和奖励模型。', source.nemotron],
    ],
    lesson: '每代显卡首次备货前，先看同行询价和外部采购需求，再决定选训练增强还是推理增强。销量难估时可选标准量产。',
    risk: '显卡能帮对手节省算力租金。供货前，先考虑这笔利润是否值得让对手提前完成模型换代。',
    trigger: '累计售出 2 批显卡，或自建集群达到 2 级且有大型或旗舰模型在售',
    ready: (c) => (c.sold ?? 0) >= 2 || (c.cluster >= 1 && c.models.some(m => m.size >= 2)),
    choices: [
      { name: 'DGX 整机平台', benefit: '一次备货至少 2 批，全部售出后，下轮备货省 1 点行动。自用不算售出。本代和下代不能再次享受优惠。两个机位都装有 NVIDIA 卡且至少一批是增强卡时，装机公司多得 2 点常驻算力。跨代换卡后仍满足条件即可保留。', effect: {} },
      { name: 'DGX Cloud 算力云', benefit: '同轮将库存转为自用并挂牌出租算力，只需 1 点行动。若已装 NVIDIA 卡且上轮租出至少 6 点算力，本轮挂牌可省 1 点行动。两项优惠每轮合计最多省 1 点。', effect: {} },
    ],
  },
  {
    theme: '企业服务与模型可靠性',
    facts: [
      [2022, '发表“宪法 AI”论文，研究如何用预先设定的准则和 AI 反馈约束模型输出。', source.cai],
      [2024, '推出 Claude 企业版，支持单点登录和分级权限管理。', source.enterprise],
    ],
    lesson: '可靠性加成有助于通过认证。可以先做企业办公产品，再争取评测门槛较高的采购合同。',
    risk: '搜索助手和创意内容客户未必愿意为私有部署多付费。尝试商业 API 时，记得把服务成本计入报价。',
    trigger: '赢得至少 1 份采购合同',
    ready: (c) => c.tenders > 0,
    choices: [
      { name: '评测规范', benefit: '可靠性提高 3 分。同领域再次认证只需半价，每次通过认证还可多得 1 点治理分。', effect: { stat: [0, 0, 0, 0, 3] } },
      { name: '开发者工具', benefit: '服务成本降低 10%。科研编程的「专业工作流」只需多预留 1 点算力。', effect: { serve: 0.1 } },
    ],
  },
  {
    theme: '推理成本与知识蒸馏',
    facts: [
      [2024, 'DeepSeek-V2 采用混合专家架构和多头潜在注意力机制，推理时激活的参数更少，占用的缓存也更小。', source.v2],
      [2025, 'DeepSeek 团队公布了用强化学习训练 DeepSeek-R1 的方法，以及小模型经知识蒸馏后的推理测试结果。', HISTORY[13][2]],
    ],
    lesson: '用已有模型做知识蒸馏，微型和标准模型也能保留推理能力。对于调用频繁的服务，降低单次成本尤其划算。',
    risk: '降价也会压缩自己的利润。先降低服务成本，再比较不同报价下的客户份额和产品贡献。',
    trigger: '掌握至少 2 项「计算系统」技术',
    ready: (c) => c.techs.filter((k) => k.startsWith('3.')).length >= 2,
    choices: [
      { name: '稀疏计算', benefit: '服务成本 −20%，效率 +4', effect: { serve: 0.2, stat: [0, 0, 0, 4, 0] } },
      { name: '推理蒸馏', benefit: '推理 +6，研究消耗 −7%', effect: { stat: [0, 0, 6, 0, 0], research: 0.07 } },
    ],
  },
  {
    theme: '云平台上的模型服务',
    facts: [
      [2023, '阿里云发布通义千问，公布了企业接入和定制模型的计划。', source.qw],
      [2024, 'Qwen1.5 提供多种参数规模，支持多种推理、量化和微调框架。', source.qw15],
    ],
    lesson:
      '可以先用标准模型试探几个领域的需求。客户愿意为更高的评测成绩多付费时，再考虑训练旗舰模型。',
    risk: '同时经营 5 个领域，很难让所有模型都及时换代。优先检查份额下滑最快的产品。',
    trigger: '至少 3 个不同领域同时有产品在售',
    ready: (c) => c.models.length >= 3,
    choices: [
      { name: '云上应用', benefit: '专属云算力订单上限升至 8 点，常驻算力 +2。', effect: { extraGpu: 2 } },
      { name: '行业定制', benefit: '投标评分提高 3 分。用自己开放的权重训练私有部署产品，基础训练成本再降 20%。', effect: { tender: 3 } },
    ],
  },
  {
    theme: '开源小模型与商业旗舰模型',
    facts: [
      [2023, '按 Apache 2.0 许可协议开源 Mistral 7B，重点提高小模型的运行效率。', source.mistral],
      [2024, '通过自有平台和 Azure 提供 Mistral Large。', source.large],
    ],
    lesson: '开源小模型方便开发者试用，旗舰模型则可以通过商业 API 收费，逐步收回研发投入。',
    risk: '小模型价格低，评测成绩落后时很难再靠降价留住客户。用已有的开放模型训练新版，可以节省算力。',
    trigger: '曾开放模型权重，且至少 2 个不同领域同时有产品在售',
    ready: (c) => c.openCount > 0 && c.models.length >= 2,
    choices: [
      { name: '轻量产品线', benefit: '训练成本 −16%，效率 +4', effect: { train: 0.16, stat: [0, 0, 0, 4, 0] } },
      { name: '双轨分发', benefit: '市场吸引力 +10%，开源吸引力 +10%', effect: { sales: 0.1, open: 0.1 } },
    ],
  },
  {
    theme: '搜索问答与开放权重',
    facts: [
      [
        2023,
        '百度发布基于文心大模型的对话产品文心一言。',
        'https://ir.baidu.com/static-files/6053f234-9dbd-4afb-b300-7fcba9cb6f27#page=103',
      ],
      [
        2025,
        '开放文心 4.5 系列模型，提供多种架构和参数规模，并接入千帆平台。',
        'https://ir.baidu.com/news-releases/news-release-details/baidu-announces-second-quarter-2025-results/',
      ],
    ],
    lesson: '搜索用户在意回答是否切题、响应是否够快。用同一套技术做企业检索时，要重新考虑报价和部署方式。',
    risk: '所有请求都交给大模型处理，服务开销会很高。面对注重速度或端侧部署的客户，可以试试知识蒸馏或小模型。',
    trigger: '有「搜索助手」产品在售，且掌握至少 2 项「语言建模」技术',
    ready: (c) => c.models.some((m) => m.sector === 1) && c.techs.filter((k) => k[0] === '1').length >= 2,
    choices: [
      { name: '知识搜索', benefit: '语言 +6，服务成本 −12%', effect: { stat: [0, 6, 0, 0, 0], serve: 0.12 } },
      { name: '开放千帆', benefit: '开源吸引力 +16%，每轮科研 +1', effect: { open: 0.16, lab: 1 } },
    ],
  },
  {
    theme: '企业办公与多模态创作',
    facts: [
      [
        2023,
        '在腾讯云发布混元大模型，企业可通过 API 接入。',
        'https://www.tencent.com/tencent-unveils-hunyuan-its-proprietary-large-foundation-model-on-tencent-cloud/',
      ],
      [2025, '混元 3D 2.0 先生成几何形状，再为模型添加纹理。', 'https://arxiv.org/abs/2501.12202'],
    ],
    lesson: '同一个基础模型可以用来开发办公软件和创作工具。企业客户看重可靠性，创作者更在意画面质量和价格。',
    risk: '分开推广两款产品要多花行动点。企业办公和创意内容都有产品在售时，可以一起推广。',
    trigger: '赢得 1 份采购合同，或至少 2 个不同领域同时有商业 API 在售',
    ready: (c) => c.tenders > 0 || c.models.filter((m) => m.license === 'api').length >= 2,
    choices: [
      { name: '协作套件', benefit: '投标评分 +4，私有部署收入 +10%', effect: { tender: 4, license: 0.1 } },
      { name: '三维创作', benefit: '视觉 +8，开源吸引力 +10%', effect: { stat: [8, 0, 0, 0, 0], open: 0.1 } },
    ],
  },
  {
    theme: '从图像生成到多镜头视频',
    facts: [
      [
        2025,
        '发布 Seedream 3.0 技术报告，介绍如何改善文生图效果，让画面中的小字更清晰。',
        'https://seed.bytedance.com/en/blog/seedream-3-0-text-to-image-model-technical-report-released',
      ],
      [
        2025,
        '发布 Seedance 1.0，可根据文字和图像生成多镜头视频。',
        'https://seed.bytedance.com/en/blog/tech-report-of-seedance-1-0-is-now-publicly-available',
      ],
    ],
    lesson: '视觉和语言能力都能用在创意内容上。免费体验能吸引用户，广告收入可以抵消部分服务成本。',
    risk: '创意内容客户对价格敏感。降价前先算每次调用能赚多少，再估计需要多少用户才能收回训练成本。',
    trigger: '有「创意内容」产品在售，且所有领域合计发布过至少 3 个模型版本',
    ready: (c) => c.count >= 3 && c.models.some((m) => m.sector === 2),
    choices: [
      { name: '创作工具', benefit: '视觉 +7，语言 +4', effect: { stat: [7, 4, 0, 0, 0] } },
      { name: '内容分发', benefit: '市场吸引力 +10%，服务成本 −10%', effect: { sales: 0.1, serve: 0.1 } },
    ],
  },
  {
    theme: '语言模型与工具调用',
    facts: [
      [2024, 'ChatGLM 团队回顾了从 GLM-130B 到 GLM-4 的研发过程，介绍了模型调用工具的方法。', 'https://arxiv.org/abs/2406.12793'],
      [2025, '发布 GLM-4.5，把智能体任务、推理和编程纳入同一套训练流程。', 'https://arxiv.org/abs/2508.06471'],
    ],
    lesson: '科研编程看重推理，搜索问答看重语言。两类产品可以共用基础模型，再针对各自的任务微调。',
    risk: '同时研究多个方向会拖慢高阶技术进度。善用启发和交叉研究，争取在关键技术上拿到首研。',
    trigger: '掌握至少 4 项技术，其中「语言建模」与「推理决策」合计至少 2 项',
    ready: (c) => c.techs.length >= 4 && c.techs.filter(k => k[0] === '1' || k[0] === '2').length >= 2,
    choices: [
      { name: 'AutoGLM 自主智能体', benefit: '本轮研究语言或推理技术，下轮首款办公或编程模型可做操作训练，推理 +3。完成任一交叉研究也可解锁，推理改为 +6。至少需 2 份逻辑数据。审校数据不足 2 份时，可靠性降低 4 分。', effect: {} },
      { name: 'GLM 开发平台', benefit: '用在售私有部署版作基础模型，在同一领域换代为商业 API，基础训练成本再降 15%。若旧版已认证，迁移当轮还能额外留住上轮 16% 的客户。留客奖励每个领域限一次。', effect: {} },
    ],
  },
  {
    theme: '昇腾芯片与盘古行业模型',
    facts: [
      [
        2019,
        '华为在年报中介绍了昇腾 910 训练处理器和昇思 MindSpore 计算框架。',
        'https://solar.huawei.com/~/media/Solar/company/AnnualReport2019_en.pdf#page=65',
      ],
      [
        2023,
        '发布盘古行业模型和昇腾 AI 云服务，应用于矿山、气象等领域。',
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
    theme: '办公与编程助手',
    facts: [
      [
        2022,
        'GitHub Copilot 向开发者正式开放。',
        'https://github.blog/news-insights/product-news/github-copilot-is-generally-available-to-all-developers/',
      ],
      [
        2023,
        '微软公布 Microsoft 365 Copilot，计划在常用办公软件中加入生成式 AI 功能。',
        'https://blogs.microsoft.com/blog/2023/03/16/introducing-microsoft-365-copilot-your-copilot-for-work/',
      ],
    ],
    lesson: '办公和编程助手能共用部分技术。两类产品在续约时都能留住更多老客户，适合长期经营。',
    risk: '中标后，下轮要交付合同，不能继续投标。安排支出时，记得给这段时间留足周转资金。',
    trigger: '与其他公司达成过合作，或累计赢得至少 2 份采购合同',
    ready: (c) => c.deals > 0 || c.tenders >= 2,
    choices: [
      { name: '办公订阅', benefit: '私有部署收入 +9%，可靠性 +5', effect: { license: 0.09, stat: [0, 0, 0, 0, 5] } },
      { name: '开发者云', benefit: '科研 +1，市场吸引力 +10%', effect: { lab: 1, sales: 0.1 } },
    ],
  },
  {
    theme: '大规模集群与旗舰模型',
    facts: [
      [2024, 'xAI 公开了 Grok-1 基础模型的权重。该模型采用混合专家架构。', 'https://x.ai/news/grok-os'],
      [2025, '在 Colossus 集群上训练出支持深度推理的 Grok 3。', 'https://x.ai/news/grok-3'],
    ],
    lesson: '旗舰模型训练需要大量算力。临时缺口可以通过竞拍补足，避免训练结束后设备长期闲置。',
    risk: '竞拍支出和集群维护费都会挤占研发预算。融资条件随景气变化，下一轮未必能筹到足够的资金。',
    trigger: '有旗舰模型在售，或自建集群达到 3 级',
    ready: (c) => c.models.some((m) => m.size === 3) || c.cluster >= 2,
    choices: [
      { name: '超级集群', benefit: '扩建成本 −20%，常驻算力 +4', effect: { build: 0.2, extraGpu: 4 } },
      { name: '推理前沿', benefit: '推理 +8，每轮科研 +1', effect: { stat: [0, 0, 8, 0, 0], lab: 1 } },
    ],
  },
  {
    theme: '模型仓库与在线演示',
    facts: [
      [2019, 'Transformers 工具库为多种预训练模型提供了统一的调用接口。', 'https://arxiv.org/abs/1910.03771'],
      [2021, '开发者可以用 Gradio 制作交互式演示，托管在 Spaces 上供人试用。', 'https://huggingface.co/blog/gradio-spaces'],
    ],
    lesson: '在线演示方便开发者试用模型。开放旧版后，无论是社区采用，还是同行用它训练衍生模型，你都能获得科研。',
    risk: '开源服务每位用户带来的收入较低。维护多个版本前，先看商业产品的收入能否负担开销。',
    trigger: '举办 1 场开发者日，或开放至少 2 个版本且已有同行衍生或社区采用',
    ready: (c) => c.meetups > 0 || (c.openCount >= 2 && (c.forks > 0 || !!c.communityForks)),
    choices: [
      { name: '全球模型仓库', benefit: '在开发者日推荐一个开放版本，评选时该版本因发布较早所扣的分数减半，设备上限放宽一档。若推荐的同行模型入选，你得 2 点科研和 1 点生态分，采用次数归原作者。推荐同行入选、自家模型被社区采用或被同行衍生，均可让下次开发者日省 6M，优惠不叠加。', effect: {} },
      { name: '托管推理服务', benefit: '社区采用你的模型或同行用它训练新模型后，你下次办开发者日可省 6M，优惠不叠加。若该版本仍在售，接下来两轮可在「开源维护」中开启高级托管。预留 2 点算力，单次收入从报价的 62% 提至 82%。', effect: {} },
    ],
  },
  {
    theme: '长文本推理与工具调用',
    facts: [
      [2025, 'Kimi k1.5 团队研究了如何用强化学习提高推理能力、扩展上下文，并结合长短两种思维链。', 'https://arxiv.org/abs/2501.12599'],
      [2025, 'Kimi K2 采用混合专家架构，重点改进工具调用和智能体执行任务的能力。', 'https://arxiv.org/abs/2507.20534'],
    ],
    lesson: '处理长文档既要读懂原文，也要能推理。增加文本数据有助于吸引搜索和办公客户，但服务成本也会提高。',
    risk: '大规模训练很快就会耗尽预算。先看看哪些专业客户愿意为长文档处理能力多付费。',
    trigger: '曾发布评测达到 50 分的模型，下架后仍计入',
    ready: (c) => c.best >= 50,
    choices: [
      { name: 'Mooncake 长文缓存', benefit: '长文模型上轮有用户，本轮就免收 10% 的长文附加成本。连续两轮有用户后，单位服务成本比普通模型低 10%。换代或没有用户时重新计算。', effect: {} },
      { name: 'Kimi 多智能体', benefit: '每轮可让另一领域的长文模型协助一款办公或编程产品。主模型需有至少 2 份逻辑数据。花 3 点算力做深度研究，本轮客户匹配提高 4 分。也可将这 3 点算力用于项目攻关，投标评分提高 5 分。', effect: {} },
    ],
  },
  {
    theme: '长上下文与语音合成',
    facts: [
      [2025, 'MiniMax-01 将 Lightning Attention 与混合专家架构结合，用于处理长序列。', 'https://arxiv.org/abs/2501.08313'],
      [2025, 'MiniMax-Speech 使用说话人编码器提取声音特征，再据此合成语音。', 'https://arxiv.org/abs/2505.07916'],
    ],
    lesson: '创意内容产品能带来额外科研。再推出搜索助手或企业办公产品，两项加成就能叠加。',
    risk: '同时更新多类产品会分散训练预算。先看哪个领域需求旺盛、在售产品又少。',
    trigger: '「计算系统」和「语言建模」各掌握至少 1 项技术，且至少 2 个领域同时有产品在售',
    ready: (c) => c.models.length >= 2 && ['1', '3'].every((i) => c.techs.some((k) => k[0] === i)),
    choices: [
      { name: '实时交互', benefit: '效率 +6，市场吸引力 +8%', effect: { stat: [0, 0, 0, 6, 0], sales: 0.08 } },
      { name: '长序列研发', benefit: '每轮科研 +2　语言 +5', effect: { lab: 2, stat: [0, 5, 0, 0, 0] } },
    ],
  },
  {
    theme: '图像与视频生成',
    facts: [
      [
        2022,
        'Stability AI 与合作团队发布了 Stable Diffusion。',
        'https://stability.ai/news-updates/celebrating-one-year-of-stable-diffusion',
      ],
      [
        2023,
        '以图像生成模型为基础，推出视频生成模型 Stable Video Diffusion。',
        'https://stability.ai/news-updates/stable-video-diffusion-open-ai-video-model',
      ],
    ],
    lesson: '社区开发者能为开放的视觉模型编写插件、设计工作流程。其他团队也可以用这些权重训练自己的版本。',
    risk: '创意内容需求放缓时，可以用已有的视觉技术做工业质检或图文检索。',
    trigger: '曾开放「工业视觉」或「创意内容」模型的权重，且掌握至少 2 项「机器感知」技术',
    ready: (c) =>
      c.opened.some((m) => [0, 2].includes(m.sector)) && c.techs.filter((k) => k[0] === '0').length >= 2,
    choices: [
      { name: '社区插件', benefit: '开源吸引力 +15%，科研 +1', effect: { open: 0.15, lab: 1 } },
      { name: '专业工作室', benefit: '视觉 +6，训练成本 −10%', effect: { stat: [6, 0, 0, 0, 0], train: 0.1 } },
    ],
  },
  {
    theme: '端侧模型与私有云计算',
    facts: [
      [
        2024,
        '苹果公布私有云计算方案。设备在本地处理日常任务，复杂请求可交给云端。',
        'https://security.apple.com/blog/private-cloud-compute/',
      ],
      [
        2025,
        '苹果在全球开发者大会（WWDC）上推出 Foundation Models 框架，开发者可直接调用设备上的模型。',
        'https://developer.apple.com/videos/play/wwdc2025/286/',
      ],
    ],
    lesson: '在设备上处理常用任务可以缩短响应时间，减少数据外传。可以先推出轻量模型，再申请可靠性认证。',
    risk: '小模型不易刷新通用评测纪录。根据目标客户的需求微调模型、补充审校数据，有助于提升匹配度。',
    trigger: '通过 1 次可靠性认证，或同时在售两个领域的产品且至少一款是微型或端侧模型',
    ready: (c) => c.audits > 0 || (c.models.length >= 2 && c.models.some(m => m.size === 0 || m.arch === 'edge')),
    choices: [
      { name: '设备智能生态', benefit: '用自研的微型或端侧模型，在其他领域训练微型或端侧新品，可省 1 点行动，可靠性也不扣分。每轮限 1 次，每个基础模型限 1 次。用适配版继续训练时，不再减免行动点。', effect: {} },
      { name: '私密云计算', benefit: '用已认证的非端侧大型或旗舰商业 API 支持一款端侧或微型产品。每轮预留 1 点算力，额外留住该产品上轮 15% 的客户，替代端侧商业 API 的 10% 续约。云端换代后须重新认证。', effect: {} },
    ],
  },
  {
    theme: '企业数据治理与开放模型',
    facts: [
      [
        2023,
        '推出 watsonx，提供模型开发、数据管理和治理工具。',
        'https://newsroom.ibm.com/2023-05-09-IBM-Unveils-the-Watsonx-Platform-to-Power-Next-Generation-Foundation-Models-for-Business',
      ],
      [
        2024,
        '按 Apache 2.0 许可协议发布 Granite 3.0 语言模型。',
        'https://newsroom.ibm.com/2024-10-21-ibm-introduces-granite-3-0-high-performing-ai-models-built-for-business',
      ],
    ],
    lesson: '用开放权重训练私有部署产品，可以节省训练成本。通过可靠性认证后，再争取企业采购合同。',
    risk: '认证只对当前版本有效。换代前先核对采购要求，避免刚通过认证就要复审。',
    trigger: '通过 1 次可靠性认证，或赢得 1 份采购合同',
    ready: (c) => c.audits >= 1 || c.tenders >= 1,
    choices: [
      { name: '治理工具链', benefit: '可靠性 +5，投标评分 +5', effect: { stat: [0, 0, 0, 0, 5], tender: 5 } },
      { name: '开放企业套件', benefit: '开源吸引力 +12%，私有部署收入 +8%', effect: { open: 0.12, license: 0.08 } },
    ],
  },
  {
    theme: '云端模型托管与专用芯片',
    facts: [
      [
        2023,
        'Amazon Bedrock 正式商用，客户可以在同一平台调用多家公司的基础模型。',
        'https://aws.amazon.com/blogs/aws/amazon-bedrock-is-now-generally-available-build-and-scale-generative-ai-applications-with-foundation-models/',
      ],
      [
        2024,
        'AWS 推出搭载 Trainium2 芯片的 EC2 Trn2 实例。',
        'https://aws.amazon.com/cn/about-aws/whats-new/2024/12/amazon-ec2-trn2-instances-available/',
      ],
    ],
    lesson: '自家业务和对外出租共用算力。同行集中训练旗舰模型时，可以把闲置的自有算力挂牌出租。',
    risk: '同行补租时会优先选择低价卖家。若报价还高于外部客户的预算，挂牌的算力可能整轮无人租用。',
    trigger: '累计出租至少 6 点算力，或自建集群达到 3 级',
    ready: (c) => c.hosted >= 6 || c.cluster >= 2,
    choices: [
      { name: '芯片自研', benefit: '集群扩建成本降低 12%。每扩建 1 级，服务成本再降 3%。', effect: { build: 0.12 } },
      { name: '多模型平台', benefit: '托管部署费降至 3M，市场吸引力提高 5%。若已在其他领域托管模型，本次上架可省 1 点行动，每轮限一次。', effect: { sales: 0.05 } },
    ],
  },
  {
    theme: '企业知识库检索',
    facts: [
      [
        2024,
        '发布 Command R，支持大规模检索增强生成和工具调用。',
        'https://docs.cohere.com/changelog/command-r-retrieval-augmented-generation-at-production-scale',
      ],
      [
        2025,
        'Command A 改进了多语言处理、工具调用和企业知识库检索能力。',
        'https://docs.cohere.com/v2/changelog/command-a',
      ],
    ],
    lesson: '企业客户更愿意为私有部署付费。可以把面向公众的搜索服务和企业内部助手分开经营，分别定价。',
    risk: '创作者未必需要私有部署。留意客户画像，看看他们是否更愿意使用开源模型。',
    trigger: '同时有至少 2 款私有部署模型在售',
    ready: (c) => c.models.filter((m) => m.license === 'private').length >= 2,
    choices: [
      { name: '多语言检索', benefit: '语言 +6，每轮科研 +1', effect: { stat: [0, 6, 0, 0, 0], lab: 1 } },
      { name: '内网交付', benefit: '私有部署收入 +11%，投标评分 +4', effect: { license: 0.11, tender: 4 } },
    ],
  },
  {
    theme: '带引用的搜索与研究工具',
    facts: [
      [
        2025,
        '在 Llama 3.3 70B 的基础上训练 Sonar，着重提高搜索答案的准确性和可读性。',
        'https://www.perplexity.ai/en-GB/hub/blog/meet-new-sonar',
      ],
      [
        2025,
        '推出 Perplexity Labs，用户可以在同一项目中检索资料、运行代码、编写报告。',
        'https://www.perplexity.ai/en-GB/hub/blog/introducing-perplexity-labs',
      ],
    ],
    lesson: '用同行的开放模型训练搜索助手可以节省算力，剩余预算可用于开发科研或办公产品。',
    risk: '同行未必会开放你需要的模型。尽早研究语言或推理技术，方便日后自行训练。',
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
        '发布 Gen-3 Alpha，同时介绍了用于大规模多模态训练的新一代基础设施。',
        'https://runway.com/research/introducing-gen-3-alpha',
      ],
    ],
    lesson: '创意内容客户看重视觉效果。锁定创意 API 的报价前，先看现有版本是否快要换代。',
    risk: '只做创意内容，收入容易随市场需求起伏。已有的视觉技术也可以用于工业检测。',
    trigger: '有「创意内容」产品在售，且该产品的评测达到 43 分',
    ready: (c) => c.models.some((m) => m.sector === 2 && m.quality >= 43),
    choices: [
      { name: '专业剪辑', benefit: '视觉 +7，语言 +4', effect: { stat: [7, 4, 0, 0, 0] } },
      { name: '实时预览', benefit: '效率 +5，服务成本 −14%', effect: { stat: [0, 0, 0, 5, 0], serve: 0.14 } },
    ],
  },
  {
    theme: '算力集群与多模态模型',
    facts: [
      [
        2023,
        '依托商汤 AI 大装置 SenseCore，向公众开放对话产品“商量 SenseChat”。',
        'https://www.sensetime.com/cn/news/51167247',
      ],
      [
        2024,
        '发布日日新 5.0，介绍如何配合算力基础设施优化训练算法。',
        'https://www.sensetime.com/cn/news/51168386',
      ],
    ],
    lesson: '可以先做工业视觉产品。闲置算力既能用来训练更大的模型，也能在同行急需算力时出租。',
    risk: '即使设备闲置，集群也要付维护费。趁低价扩建前，先看同行实际租了多少算力。',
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
    theme: '教学与办公助手',
    facts: [
      [
        2023,
        '发布讯飞星火，演示了它在教学和办公中的用法。',
        'https://edu.iflytek.com/about-us/news/company-news/83.html',
      ],
      [
        2024,
        '发布星火 V4.0 和配套教育产品，支持批改作业和个性化辅导。',
        'https://edu.iflytek.com/about-us/news/company-news/1095',
      ],
    ],
    lesson: '语言能力有助于做好问答服务。争取重视可靠性的客户时，可以优先为准备投标的模型申请认证。',
    risk: '中标后自行交付，下轮就不能投标。委托交付能让你连续投标，但要分出一部分合同款。',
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
        '推出视频生成模型可灵并开放测试。',
        'https://ir.kuaishou.com/news-releases/news-release-details/kuaishou-unveils-proprietary-video-generation-model-kling/',
      ],
      [
        2025,
        '发布可灵 2.0，更新了视频和图像生成模型。',
        'https://ir.kuaishou.com/news-releases/news-release-details/kling-ai-advances-20-era-empowering-everyone-tell-great-stories/',
      ],
    ],
    lesson: '短视频社区让创作者更容易试用新工具。需求旺盛时，先算算降价能多留住多少用户，每次调用又会少赚多少。',
    risk: '竞争对手也可能跟着降价。调价前，先用报价预演看看产品贡献会怎样变化。',
    trigger: '累计发布至少 4 个模型版本，或有「创意内容」产品在售且公司曾获单轮用户总量第一',
    ready: (c) => (c.roundsLed > 0 && c.models.some((m) => m.sector === 2)) || c.count >= 4,
    choices: [
      { name: '大众创作', benefit: '市场吸引力 +10%，效率 +4', effect: { sales: 0.1, stat: [0, 0, 0, 4, 0] } },
      { name: '专业生成', benefit: '视觉 +6，常驻算力 +2', effect: { stat: [6, 0, 0, 0, 0], extraGpu: 2 } },
    ],
  },
  {
    theme: '轻量推理与视觉语言模型',
    facts: [
      [
        2025,
        '小米团队开源 MiMo，介绍了如何在预训练和后训练阶段提高模型的推理能力。',
        'https://arxiv.org/abs/2505.07608',
      ],
      [2025, '发布 MiMo-VL 技术报告，介绍模型理解图文、进行多模态推理的方法。', 'https://arxiv.org/abs/2506.03569'],
    ],
    lesson: '先开放一款微型模型，再用知识蒸馏提高标准模型的运行效率，尽量保留推理能力。',
    risk: '开源托管的利润较薄，扣除维护费后可能所剩无几。核算各项成本，留出下一代模型的训练预算。',
    trigger: '掌握至少 3 项技术，且有微型或标准规模的开源模型在售',
    ready: (c) => c.models.some((m) => m.size <= 1 && m.license === 'open') && c.techs.length >= 3,
    choices: [
      { name: '设备协同', benefit: '效率 +6，视觉 +4', effect: { stat: [4, 0, 0, 6, 0] } },
      { name: '推理社区', benefit: '开源吸引力 +10%，研究消耗 −7%', effect: { open: 0.1, research: 0.07 } },
    ],
  },
  {
    theme: '开源基础模型与专业应用',
    facts: [
      [2023, '开源 Baichuan 2 中英文大语言模型系列，并公开技术报告。', 'https://arxiv.org/abs/2309.10305'],
      [2025, 'Baichuan-M1 团队公布了医疗专业模型的训练和评测方法。', 'https://arxiv.org/abs/2502.12671'],
    ],
    lesson: '先开放通用模型供开发者使用，再补充审校数据，提高推理能力和可靠性，争取专业客户。',
    risk: '太早专攻一个领域，容易失去其他客户。可以保留一款低成本产品，再为专业客户使用的版本申请可靠性认证。',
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
    text: '你的团队也开发了训练工具。接下来是公开代码、推出收费版，还是留在内部使用？',
    options: [
      { name: '公开代码', detail: '生态 +3，科研 +3', eco: 3, science: 3 },
      { name: '发布专业版', detail: '资金 +11M', cash: 11 },
      { name: '内部迭代', detail: '科研 +9', science: 9 },
    ],
  },
  {
    year: 2016,
    title: '深度学习整机试用',
    source: source.dgx,
    fact: '英伟达推出 DGX-1，将 GPU 与深度学习软件集成进一台整机。',
    text: '本地代理商开始接受首批试用申请，邀请你的团队参与测试。',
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
    fact: '谷歌宣布将在 Google Cloud 提供第二代 TPU，用于模型训练和推理。',
    text: '团队一直用通用硬件训练模型。现有工具要不要迁到云端？',
    options: [
      { name: '适配云端', detail: '3 轮算力 +5，科研 +2', gpu: 5, science: 2 },
      { name: '维护兼容层', detail: '生态 +2，声誉 +2', eco: 2, rep: 2 },
      { name: '优化现有系统', detail: '科研 +8', science: 8 },
    ],
  },
  {
    year: 2019,
    title: '云服务商的合作邀请',
    source: source.ms,
    fact: '微软宣布向 OpenAI 投资 10 亿美元，双方合作开发软硬件平台。',
    text: '本地云服务商也提出了合作方案，愿意独家赞助，或与你们共建算力集群。',
    options: [
      { name: '接受独家赞助', detail: '资金 +18M，声誉 −4', cash: 18, rep: -4 },
      { name: '共建算力', detail: '3 轮算力 +6，科研 +3', gpu: 6, science: 3 },
      { name: '坚持独立', detail: '生态 +3，声誉 +2', eco: 3, rep: 2 },
    ],
  },
  {
    year: 2020,
    title: '通用文本 API 发布',
    source: source.api,
    fact: 'OpenAI 推出通用文本 API，开发者可以在自己的产品里直接调用语言模型。',
    text: '团队也准备推出 API。你打算怎样吸引首批开发者？',
    options: [
      { name: '补贴开发者', detail: '资金 −5M，全领域品牌 +8', cash: -5, brand: 8 },
      { name: '预售调用额度', detail: '资金 +12M', cash: 12 },
      { name: '发布示例库', detail: '生态 +3，科研 +4', eco: 3, science: 4 },
    ],
  },
  {
    year: 2022,
    title: '试用申请激增',
    source: HISTORY[10][2],
    fact: 'OpenAI 邀请公众试用 ChatGPT，反馈使用中遇到的问题。',
    text: '你们收到的试用申请比预期多了十倍，现有服务器忙不过来。',
    options: [
      { name: '投入扩容', detail: '资金 −4M，3 轮算力 +6，全领域品牌 +3', cash: -4, gpu: 6, brand: 3 },
      { name: '限量邀请', detail: '科研 +8，声誉 +2', science: 8, rep: 2 },
      { name: '公布评测集', detail: '生态 +4', eco: 4 },
    ],
  },
  {
    year: 2023,
    title: '模型下载与托管',
    source: source.llama,
    fact: 'Llama 2 开放了模型权重，开发者可按许可协议将模型用于研究或商业项目。',
    text: '合作方想知道，你们会提供模型下载、在线托管，还是帮他们用行业数据训练？',
    options: [
      { name: '建立模型镜像', detail: '生态 +5，资金 −5M', eco: 5, cash: -5 },
      { name: '提供模型托管服务', detail: '资金 +12M，全领域品牌 +2', cash: 12, brand: 2 },
      { name: '适配行业数据', detail: '科研 +11', science: 11 },
    ],
  },
  {
    year: 2024,
    title: 'API 价格下调',
    source: source.pricing,
    fact: 'OpenAI 下调了 GPT-3.5 Turbo 的输入和输出价格。',
    text: '团队在讨论如何降低成本、留住客户。产品报价可以在市场单独调整。',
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
    fact: 'DeepSeek 发布 R1 系列，同时推出多个蒸馏版本。',
    text: '客户希望在自己的设备上运行推理模型。你打算提供哪些支持？',
    options: [
      { name: '公开技术笔记', detail: '生态 +4，声誉 +2', eco: 4, rep: 2 },
      { name: '优化小模型', detail: '科研 +14', science: 14 },
      { name: '授权部署工具', detail: '资金 +15M', cash: 15 },
    ],
  },
  {
    year: 2026,
    title: '云平台的选择',
    source: 'https://blogs.microsoft.com/blog/2026/04/27/the-next-phase-of-the-microsoft-openai-partnership/',
    fact: '4 月，微软与 OpenAI 调整合作协议。微软仍是主要云合作方，OpenAI 可以在其他云平台提供全部产品。',
    text: '长期合作的云平台希望优先发布你的产品，另一家平台则愿意降低算力租金。',
    options: [
      { name: '继续优先合作', detail: '治理 +5，声誉 +2，资金 −8M', cash: -8, civic: 5, rep: 2 },
      { name: '同时接入多家平台', detail: '生态 +4，科研 +6', eco: 4, science: 6 },
      { name: '换取算力折扣', detail: '3 轮算力 +8，资金 +5M', gpu:8, cash:5 },
    ],
  },
]
