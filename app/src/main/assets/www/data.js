// 五年级期末学习工作台 - 核心课程数据、拍照错题弱项诊断知识引擎与技能闯关题库

window.GRADE5_DATA = {
  subjects: {
    math: { id: "math", name: "数学", icon: "📐", badgeClass: "math" },
    chinese: { id: "chinese", name: "语文", icon: "📖", badgeClass: "chinese" },
    english: { id: "english", name: "英语", icon: "🔤", badgeClass: "english" }
  },

  skillLabels: {
    calc: "计算力",
    logic: "方程思维",
    careful: "审题细心",
    english: "英语语法",
    vocab: "词句积累",
    reading: "阅读理解"
  },

  // 视觉大模型国内直连 & 国际通道一键预设
  aiProviders: {
    offline: {
      id: "offline",
      name: "⚡ 纯本地离线引擎（零费用 · APK 内置端侧中文 OCR）",
      mode: "offline",
      baseUrl: "",
      defaultModel: "",
      tip: "完全无需 API Key，安卓 APK 内置 ML Kit 离线中文 OCR 自动识字匹配五年级弱项题库。"
    },
    zhipu: {
      id: "zhipu",
      name: "🇨🇳 智谱清言视觉 GLM-4V（国内直连 · 新手推荐）",
      mode: "openai",
      baseUrl: "https://open.bigmodel.cn/api/paas/v4/chat/completions",
      defaultModel: "glm-4v-flash",
      tip: "国内手机无需代理直连，glm-4v-flash 性价比极高，到 bigmodel.cn 获取 API Key 即可。"
    },
    qwen: {
      id: "qwen",
      name: "🇨🇳 通义千问视觉 Qwen-VL（阿里云国内直连）",
      mode: "openai",
      baseUrl: "https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions",
      defaultModel: "qwen-vl-plus",
      tip: "国内直连稳定，擅长识别中小学中文试卷与数学竖式，到阿里云百炼获取 API Key。"
    },
    doubao: {
      id: "doubao",
      name: "🇨🇳 豆包视觉（火山方舟国内直连）",
      mode: "openai",
      baseUrl: "https://ark.cn-beijing.volces.com/api/v3/chat/completions",
      defaultModel: "doubao-1-5-vision-pro-32k-250115",
      tip: "需在火山方舟控制台开通视觉模型，模型名可填官方 Model ID 或推理接入点 ep-xxxx。"
    },
    gemini: {
      id: "gemini",
      name: "🌐 Gemini 视觉（Google AI Studio）",
      mode: "gemini",
      baseUrl: "https://generativelanguage.googleapis.com/v1beta",
      defaultModel: "gemini-2.5-flash",
      tip: "适合网络可直连 Google 的环境，手写算式与图文推理能力强。"
    },
    custom: {
      id: "custom",
      name: "🔧 自定义 OpenAI 兼容视觉接口",
      mode: "openai",
      baseUrl: "https://api.example.com/v1/chat/completions",
      defaultModel: "gpt-4o-mini",
      tip: "支持任意兼容 OpenAI Chat Completions (image_url) 的中转站或局域网大模型。"
    }
  },

  levels: [
    { level: 1, title: "启航小萌星", minXp: 0 },
    { level: 2, title: "认真小能手", minXp: 120 },
    { level: 3, title: "错题侦察兵", minXp: 260 },
    { level: 4, title: "知识探险家", minXp: 420 },
    { level: 5, title: "星光探索家", minXp: 620 },
    { level: 6, title: "提分冲刺王", minXp: 860 },
    { level: 7, title: "五年级学霸星", minXp: 1150 },
    { level: 8, title: "期末全能冠军", minXp: 1500 }
  ],

  encouragements: [
    "拍一张错题照，我立刻帮你查出背后隐藏的弱项，再练 3 道同类题直接提分！",
    "算三角形和梯形面积时，记得大喊一声：先统一单位，别忘除以 2！",
    "语文古诗默写最怕写错同音字，默写完自己当小老师批改一遍最管用！",
    "英语看到 he / she / it，动词尾巴记得给它戴上 -s / -es 小帽子哦！",
    "专注 15 分钟比边玩边写 1 小时更厉害，来开启一瓶专注能量吧！",
    "错题不是敌人，是帮你提前扫雷的藏宝图！消灭它就能拿双倍星币！"
  ],

  habits: [
    { id: "h1", emoji: "🧮", name: "口算 10 题", xp: 15, coins: 5 },
    { id: "h2", emoji: "📜", name: "古诗/好词 10 分", xp: 15, coins: 5 },
    { id: "h3", emoji: "🎧", name: "英语听读 10 分", xp: 15, coins: 5 },
    { id: "h4", emoji: "📷", name: "拍并析 1 道错题", xp: 20, coins: 8 }
  ],

  defaultTasks: [
    { id: "t1", title: "数学：小数除法竖式计算 6 题（注意商的小数点对齐）", subject: "math", day: "today", mins: 15, xp: 30, coins: 12, priority: "痛点必刷", done: false },
    { id: "t2", title: "语文：默写《示儿》《题临安邸》并圈出易错字", subject: "chinese", day: "today", mins: 12, xp: 25, coins: 10, priority: "期末必考", done: true },
    { id: "t3", title: "英语：复习 Unit 1-3 性格词 + 10 句三单练习", subject: "english", day: "today", mins: 15, xp: 25, coins: 10, priority: "基础提分", done: false },
    { id: "t4", title: "数学：重做 2 道梯形与组合图形面积错题", subject: "math", day: "today", mins: 15, xp: 35, coins: 15, priority: "难点攻坚", done: false }
  ],

  defaultWeeklyPlan: {
    mon: [
      { id: "w1", title: "数学：小数乘法简便运算（乘法分配律专项）", subject: "math", done: true },
      { id: "w2", title: "语文：第一、二单元听写易错词语", subject: "chinese", done: true }
    ],
    tue: [
      { id: "w3", title: "数学：除数是小数的除法 + 循环小数", subject: "math", done: true },
      { id: "w4", title: "英语：Unit 1-2 四会单词默写过关", subject: "english", done: false }
    ],
    wed: [
      { id: "w5", title: "语文：说明文阅读 1 篇（练列数字/作比较答题模板）", subject: "chinese", done: true },
      { id: "w6", title: "数学：解方程 8 题 + 检验步骤规范", subject: "math", done: false }
    ],
    thu: [
      { id: "w7", title: "数学：列方程解应用题（抓等量关系专项）", subject: "math", done: false },
      { id: "w8", title: "英语：一般现在时第三人称单数专项 15 题", subject: "english", done: false }
    ],
    fri: [
      { id: "w9", title: "数学：多边形面积与组合图形割补法", subject: "math", done: false },
      { id: "w10", title: "语文：全册古诗与日积月累滚动默写", subject: "chinese", done: false }
    ],
    sat: [
      { id: "w11", title: "全科期末模拟卷（限时实战 + 拍照分析错题）", subject: "math", done: false },
      { id: "w12", title: "语文习作：打磨 1 篇「借物喻人」范文", subject: "chinese", done: false }
    ],
    sun: [
      { id: "w13", title: "本周痛点错题清零日（消灭 3 道红色错题）", subject: "math", done: false },
      { id: "w14", title: "英语听力 + 对话朗读打卡 20 分钟", subject: "english", done: false }
    ]
  },

  // 拍照错题分析 - 五年级 6 大高频弱项诊断模板 + 3 阶巩固练习库
  weaknessProfiles: [
    {
      id: "wp-area",
      subject: "math",
      name: "多边形面积公式与单位换算",
      keywords: ["面积", "三角形", "梯形", "平行四边形", "组合图形", "平方", "分米", "厘米", "底", "高", "÷2"],
      weakSkillKey: "careful",
      weakDimension: "审题细心度 & 几何公式严谨度",
      severity: "高频失分重灾区（期末约占 12–16 分）",
      reason: "审题遗漏+公式漏步",
      rootCause: "算三角形/梯形面积时惯性套用“底×高”而漏掉“÷2”；且看到题目数字就直接列式，忽略了厘米/分米/米等单位不统一陷阱。",
      mnemonic: "面积自检三字经：先看单位统不统 → 认准图形写公式 → 三角梯形必除以 2！",
      drills: [
        {
          tier: "基础回炉",
          q: "一块三角形菜地，底是 12 米，高是 5 米，这块菜地的面积是多少平方米？",
          options: ["60 平方米", "30 平方米", "17 平方米", "34 平方米"],
          ans: 1,
          explain: "三角形面积 S = 底 × 高 ÷ 2 = 12 × 5 ÷ 2 = 30（平方米）。"
        },
        {
          tier: "同类变式",
          q: "一个梯形装饰牌，上底 4 分米，下底 6 分米，高 50 厘米，面积是多少平方分米？",
          options: ["250 平方分米", "50 平方分米", "25 平方分米", "500 平方分米"],
          ans: 2,
          explain: "① 先统一单位：50 厘米 = 5 分米；② 梯形面积 S = (4 + 6) × 5 ÷ 2 = 25（平方分米）！"
        },
        {
          tier: "考场防坑",
          q: "已知一个三角形的面积是 24 cm²，底是 8 cm，这条底对应的高是多少厘米？",
          options: ["3 厘米", "6 厘米", "12 厘米", "4 厘米"],
          ans: 1,
          explain: "反求高最容易漏乘 2！由 S = 底×高÷2 得：高 = 面积 × 2 ÷ 底 = 24 × 2 ÷ 8 = 6（厘米）。"
        }
      ]
    },
    {
      id: "wp-equation",
      subject: "math",
      name: "简易方程与列方程找等量关系",
      keywords: ["方程", "x", "倍数", "少", "多", "一共", "相遇", "应用题", "未知数", "等量"],
      weakSkillKey: "logic",
      weakDimension: "代数顺向思维 & 等量关系抽象力",
      severity: "五年级核心分水岭（期末约占 18–22 分）",
      reason: "概念与思维卡点",
      rootCause: "仍停留在低年级算术逆推思维，遇到“比……的几倍多/少几”容易加减颠倒；解括号方程时也易漏写“解”字或忘记代入检验。",
      mnemonic: "列方程三步法：圈出“比/是/一共” → 顺着句子写等式 → 设 1 倍数为 x 稳赢！",
      drills: [
        {
          tier: "基础回炉",
          q: "解方程 4x - 12 = 28，正确的解是？",
          options: ["x = 4", "x = 10", "x = 8", "x = 16"],
          ans: 1,
          explain: "两边同时加 12 得 4x = 40，再同时除以 4 得 x = 10。检验：4×10-12=28，正确！"
        },
        {
          tier: "同类变式",
          q: "故宫面积约 72 万平方米，比天安门广场面积的 2 倍少 16 万平方米。设天安门广场面积为 x 万平方米，方程是？",
          options: ["2x + 16 = 72", "2x - 16 = 72", "2(x - 16) = 72", "72 - 2x = 16"],
          ans: 1,
          explain: "顺向翻译题目：“天安门广场面积×2 - 16 = 故宫面积”，即 2x - 16 = 72！"
        },
        {
          tier: "考场防坑",
          q: "甲乙两车同时从相距 360 千米的两地相对开出，3 小时相遇。甲车每小时行 65 千米，设乙车速度为 x，下面哪个方程不对？",
          options: ["(65 + x) × 3 = 360", "65 × 3 + 3x = 360", "360 - 3x = 65 × 3", "65 + 3x = 360"],
          ans: 3,
          explain: "相遇问题中甲车也开了 3 小时！D 项漏给甲车速度乘 3，是典型审题坑位。"
        }
      ]
    },
    {
      id: "wp-decimal",
      subject: "math",
      name: "小数乘除法定位与简便计算",
      keywords: ["小数", "除法", "乘法", "竖式", "简算", "循环", "余数", "近似", "商", "积"],
      weakSkillKey: "calc",
      weakDimension: "运算准确性 & 数感简算力",
      severity: "基础失分高频点（期末计算题占 30 分）",
      reason: "计算粗心",
      rootCause: "除数是小数时只移了除数小数点却漏补被除数的 0；商中间不够商 1 时忘记补 0 占位；乘法简算不会拆数凑 1。",
      mnemonic: "小数计算口诀：乘看总位数补零，除按商不变同移，不够商 1 必写 0！",
      drills: [
        {
          tier: "基础回炉",
          q: "下面算式中，得数大于 4.8 的是哪一个？",
          options: ["4.8 × 0.99", "4.8 ÷ 1.2", "4.8 ÷ 0.8", "4.8 × 0.5"],
          ans: 2,
          explain: "一个非 0 数除以小于 1 的数，商反而变大！4.8 ÷ 0.8 = 6 > 4.8。"
        },
        {
          tier: "同类变式",
          q: "计算 6.24 ÷ 0.6，正确结果是？",
          options: ["1.04", "10.4", "14", "1.4"],
          ans: 1,
          explain: "除数和被除数同时扩大 10 倍变成 62.4 ÷ 6 = 10.4，注意个位 2 不够除 6 要商 0 占位！"
        },
        {
          tier: "考场防坑",
          q: "用简便方法计算 9.9 × 6.5，最规范的变形是？",
          options: ["10 × 6.5 - 0.1", "(10 - 0.1) × 6.5", "(10 - 1) × 6.5", "9 × 6.5 + 0.9"],
          ans: 1,
          explain: "A 项漏给 0.1 乘 6.5 是最常见错误！正确运用乘法分配律：(10 - 0.1) × 6.5 = 65 - 0.65 = 64.35。"
        }
      ]
    },
    {
      id: "wp-cn-read",
      subject: "chinese",
      name: "说明文说明方法与阅读规范作答",
      keywords: ["说明", "阅读", "句子", "作用", "列数字", "作比较", "打比方", "举例子", "中心", "概括", "描写"],
      weakSkillKey: "reading",
      weakDimension: "文本信息提炼 & 阅卷采分点意识",
      severity: "语文拉分关键项（阅读理解占 25–30 分）",
      reason: "答题不规范",
      rootCause: "能看懂文章大意，但落笔过于口语化，漏掉“具体准确”“生动形象”“突出强调”等得分关键词，导致每题被扣 1–2 分步骤分。",
      mnemonic: "阅读满分公式：点手法 + 效果词（准确/生动/突出） + 事物特征/作者情感！",
      drills: [
        {
          tier: "基础回炉",
          q: "句子“鲸的鼻孔长在脑袋顶上，呼气的时候浮出海面，从鼻孔喷出来的气形成一股水柱，就像花园里的喷泉一样”运用了什么说明方法？",
          options: ["列数字", "打比方", "作比较", "下定义"],
          ans: 1,
          explain: "把鲸喷出的水柱比作“花园里的喷泉”，这是典型的打比方，作用是生动形象地说明水柱的形状特点。"
        },
        {
          tier: "同类变式",
          q: "分析说明文句子“约有一百三十万个地球的体积才能抵得上一个太阳”的作用，最拿满分的答法是？",
          options: [
            "说明太阳非常大。",
            "用了列数字和作比较，说明太阳很大。",
            "运用了列数字、作比较的说明方法，具体、准确、突出地说明了太阳体积非常庞大的特点。",
            "用了比喻，生动写出了太阳很圆很大。"
          ],
          ans: 2,
          explain: "C 项完整包含“方法 + 效果关键词（具体、准确、突出）+ 事物特征”，稳拿满分！"
        },
        {
          tier: "考场防坑",
          q: "说明文中“太阳离我们约有一亿五千万千米远”中的“约”字能否删去？为什么？",
          options: [
            "能删去，删掉后句子更简洁。",
            "不能删去，“约”表示大概估计，删去后变成精确数字，与事实不符，体现了说明文语言的准确性和严谨性。",
            "不能删去，因为这样读起来更有节奏感。",
            "能删去，不影响太阳很远的意思。"
          ],
          ans: 1,
          explain: "“能否删去某词”必考满分四步：表态（不能）→ 解词（表估计）→ 删后变化（太绝对、与事实不符）→ 扣特点（语言准确严谨）。"
        }
      ]
    },
    {
      id: "wp-cn-word",
      subject: "chinese",
      name: "易错字形、多音字与古诗零错字默写",
      keywords: ["古诗", "默写", "字", "多音字", "词语", "拼音", "错别字", "成语", "笔顺", "日积月累"],
      weakSkillKey: "vocab",
      weakDimension: "字词精准辨析 & 古诗默写细心度",
      severity: "送分题防失血区（基础题占 30–35 分）",
      reason: "审题遗漏+字形混淆",
      rootCause: "形近字和同音字记忆模糊（如 匣/田、慕/小、汴州/汴洲、销毁/消毁），背得滚瓜烂熟但一写就错偏旁。",
      mnemonic: "字词避坑诀：见字想意思（火烧才能“销”毁、心底仰“慕”下是⺗），写完逐字指读查！",
      drills: [
        {
          tier: "基础回炉",
          q: "下列加点多音字读音全部相同的一组是？",
          options: ["冠军 / 桂冠", "勉强 / 强逼", "计划 / 划船", "间断 / 间隔"],
          ans: 1,
          explain: "B 项“勉强、强逼”都读 qiǎng！A项 guàn/guān；C项 huà/huá；D项 jiàn/jiàn（注意：间隔读 jiàn，但“间不容发”也读 jiān，选最稳的 B 项！）。"
        },
        {
          tier: "同类变式",
          q: "补全诗句，完全没有错别字的一项是：“死去元知万事空，______。”",
          options: ["但悲不见九洲同", "但悲不见九州同", "但卑不见九州同", "但悲不见九舟同"],
          ans: 1,
          explain: "古代中国称“九州”，没有三点水！“洲”常指大洲、绿洲，千万别写错！"
        },
        {
          tier: "考场防坑",
          q: "下列四组词语中，完全没有错别字的一组是？",
          options: ["镜匣  爱慕  销毁", "金碧辉煌  不可估量  奇真异宝", "同心协力  完璧归赵  难以置信（含：负荆请罪）", "玲珑剔透  诗情画意  心旷神怡"],
          ans: 0,
          explain: "“镜匣(内为甲)、爱慕(下为⺗)、销毁(金字旁)”全对！B项应为“奇珍异宝”。"
        }
      ]
    },
    {
      id: "wp-en-grammar",
      subject: "english",
      name: "英语三单变形、There be 与名词单复数",
      keywords: ["英语", "三单", "there", "some", "any", "does", "do", "复数", "不可数", "介词", "句型", "单词", "he", "she"],
      weakSkillKey: "english",
      weakDimension: "英语核心语法规则 & 语境应用力",
      severity: "英语最高频失分点（语法句型占 40%）",
      reason: "语法痛点",
      rootCause: "主语是 he/she/单个人名时忘记给动词加 s/es；或者句子里已经出现 does/can 后又画蛇添足把后面的动词变三单；There be 不按就近原则判断。",
      mnemonic: "英语语法三铁律：三单肯定动词加 s，does 出现动词回原形，There be 紧盯第一个名词！",
      drills: [
        {
          tier: "基础回炉",
          q: "— Does Sarah often ___ pipa on the weekend? — Yes, she ___.",
          options: ["plays; does", "play the; does", "play; do", "plays the; do"],
          ans: 1,
          explain: "① 已有 Does，动词用原形 play；② 弹奏乐器前面必须加 the（play the pipa）！"
        },
        {
          tier: "同类变式",
          q: "There ___ a water bottle and two photos on the desk. Are there ___ plants in the room?",
          options: ["are; some", "is; any", "is; some", "are; any"],
          ans: 1,
          explain: "就近原则：紧跟 There 的是 a water bottle（单数）用 is；疑问句中 some 要变成 any！"
        },
        {
          tier: "考场防坑",
          q: "— What would you like to drink? — I'd like some ___ and two ___.",
          options: ["tea; sandwich", "teas; sandwiches", "tea; sandwiches", "milk; potatos"],
          ans: 2,
          explain: "tea 是不可数名词绝不加 s；sandwich 以 ch 结尾变复数加 es → sandwiches！"
        }
      ]
    },
    {
      id: "wp-tree-fee",
      subject: "math",
      name: "植树问题与分段计费应用题",
      keywords: ["植树", "栽树", "路灯", "间隔", "锯木", "分段", "出租车", "水费", "电费", "起步价", "不足1千米"],
      weakSkillKey: "logic",
      weakDimension: "生活建模能力 & 边界条件判断",
      severity: "期末压轴应用题高频考点（占 8–12 分）",
      reason: "概念与思维卡点",
      rootCause: "植树问题分不清“间隔数”和“棵数”的 +1/-1 关系；分段计费题忘记“不足 1 千米按 1 千米收（进一法）”或算完超出段忘记加上起步价。",
      mnemonic: "应用防坑诀：植树先求间隔数，两端都栽要加 1；分段计费进一法，起步费用别漏加！",
      drills: [
        {
          tier: "基础回炉",
          q: "在一条 60 米长的小路一侧每隔 6 米插一面彩旗，两端都插，一共要插多少面？",
          options: ["9 面", "10 面", "11 面", "12 面"],
          ans: 2,
          explain: "间隔数 = 60 ÷ 6 = 10；两端都插时，旗数 = 间隔数 + 1 = 11 面！"
        },
        {
          tier: "同类变式",
          q: "某市出租车起步价 3 千米以内 10 元，超过 3 千米的部分每千米 2 元（不足 1 千米按 1 千米算）。小明乘车 6.3 千米，应付多少元？",
          options: ["16 元", "16.6 元", "18 元", "14 元"],
          ans: 2,
          explain: "① 进一法：6.3 千米按 7 千米算；② 超出 7 - 3 = 4 千米；③ 总价 = 10 + 4 × 2 = 18 元！"
        },
        {
          tier: "考场防坑",
          q: "一根木头长 12 米，要把它平均锯成 4 段，每锯一次需要 3 分钟，锯完一共需要多少分钟？",
          options: ["12 分钟", "9 分钟", "15 分钟", "6 分钟"],
          ans: 1,
          explain: "锯成 4 段只需要锯 4 - 1 = 3 次！3 × 3 = 9 分钟，千万别直接用 4 × 3！"
        }
      ]
    },
    {
      id: "wp-cn-sentence",
      subject: "chinese",
      name: "句式改写、修辞与古诗情感鉴赏",
      keywords: ["缩句", "转述", "反问", "病句", "比喻", "拟人", "排比", "夸张", "古诗情感", "诗意", "仿写"],
      weakSkillKey: "vocab",
      weakDimension: "语言表达精准度 & 古诗意境理解",
      severity: "语文句段高频易错区（占 12–16 分）",
      reason: "答题不规范",
      rootCause: "转述句改人称和标点容易漏改“我/你”；缩句常把“着/了/过”或否定词“不”删掉导致原意改变；病句修改找不准搭配不当或重复啰嗦。",
      mnemonic: "句式改写口诀：缩句留主干不删“不着了”，转述改标点换人称，读一遍通顺才算过！",
      drills: [
        {
          tier: "基础回炉",
          q: "把“海力布对乡亲们说：‘我真的没有说谎。’”改为转述句，最规范的是？",
          options: [
            "海力布对乡亲们说：“他真的没有说谎。”",
            "海力布对乡亲们说，他真的没有说谎。",
            "海力布对乡亲们说，我真的没有说谎。",
            "海力布对乡亲们说：他真的没有说谎。"
          ],
          ans: 1,
          explain: "转述句两大要点：① 冒号改逗号、去双引号；② 第一人称“我”改为第三人称“他”。"
        },
        {
          tier: "同类变式",
          q: "缩句：“精致的玻璃匣子里静静地躺着一枚闪闪发光的勋章。”最准确的缩句结果是？",
          options: ["玻璃匣子里躺着勋章。", "匣子里躺着勋章。", "匣子里静静地躺着勋章。", "精致的匣子里躺着勋章。"],
          ans: 1,
          explain: "删去所有修饰定语“精致的、玻璃、静静地、一枚、闪闪发光的”，保留主干“匣子里躺着勋章。”"
        },
        {
          tier: "考场防坑",
          q: "下列句子中没有语病的一项是？",
          options: [
            "通过这次期末复习，使我的数学成绩提高了很多。",
            "五年级同学兴致勃勃地参观了科技馆和机器人的表演。",
            "我们要养成认真审题、仔细检查的好习惯。",
            "校园里开满了五颜六色的红花。"
          ],
          ans: 2,
          explain: "A项缺主语（删“通过”或“使”）；B项“参观”与“表演”搭配不当；D项“五颜六色”与“红花”矛盾。C项完全正确！"
        }
      ]
    },
    {
      id: "wp-en-dialogue",
      subject: "english",
      name: "英语情景问答与方位介词综合运用",
      keywords: ["what", "where", "can", "like", "would", "in front of", "behind", "between", "beside", "above", "对话", "答语", "情景"],
      weakSkillKey: "english",
      weakDimension: "英语情景交际反应 & 疑问词精准匹配",
      severity: "英语听力与阅读核心拿分区（占 30%）",
      reason: "审题遗漏+搭配混淆",
      rootCause: "混淆 What's he like（问性格外貌）与 What does he like（问喜好）；混淆 What would you like to eat/drink；方位介词 in front of / behind / between 读图易看反。",
      mnemonic: "英语问答锚点：看清开头疑问词，like 前有 be 问性格，would like 必答 I'd like！",
      drills: [
        {
          tier: "基础回炉",
          q: "— What can you do for the party? — ______",
          options: ["I like dancing.", "I can sing English songs.", "Yes, I can.", "I'd like some juice."],
          ans: 1,
          explain: "What can you do 询问“你会做什么”，必须用 I can + 动词原形 回答具体活动，不能用 Yes/No！"
        },
        {
          tier: "同类变式",
          q: "— What would you like to drink? — ______",
          options: ["I'd like a hamburger.", "I like tea.", "I'd like some orange juice, please.", "I have milk."],
          ans: 2,
          explain: "注意动词是 drink（喝）且是 would like 礼貌点餐，只能选 I'd like some orange juice！"
        },
        {
          tier: "考场防坑",
          q: "The ball is ___ the dog and the cat.（球在狗和猫的中间）",
          options: ["beside", "behind", "between", "above"],
          ans: 2,
          explain: "看到 “... and ...” 两者之间，锁定固定搭配 between A and B！"
        }
      ]
    }
  ],

  // 3 张一键试玩的模拟五年级试卷错题照片（离线 SVG Data URL）
  samplePhotos: [
    {
      id: "sp-math-area",
      subject: "math",
      title: "📐 数学试卷：三角形面积错题",
      hintText: "一块三角形警示牌底是 8 分米，高是 50 厘米，学生错算成 8×50=400，面积漏除以 2 且单位没换算",
      paperTitle: "五年级数学第六单元测验 · 第 4 题",
      questionLine1: "4. 一块三角形警示牌，底是 8 分米，高是 50 厘米，",
      questionLine2: "   它的面积是多少平方分米？",
      wrongWork: "学生错解：8 × 50 = 400 (平方分米)   ✕ -5分"
    },
    {
      id: "sp-math-eq",
      subject: "math",
      title: "📐 数学试卷：列方程应用题错题",
      hintText: "果园桃树 86 棵，比梨树的 2 倍少 14 棵，列方程错写成 2x+14=86",
      paperTitle: "五年级数学期末模拟卷 · 应用题第 2 题",
      questionLine1: "2. 桃树有 86 棵，比梨树的 2 倍少 14 棵，",
      questionLine2: "   梨树有多少棵？（列方程解答）",
      wrongWork: "学生错解：设梨树 x 棵，2x + 14 = 86   ✕ -4分"
    },
    {
      id: "sp-en-gram",
      subject: "english",
      title: "🔤 英语试卷：三单与 There be 错题",
      hintText: "英语单选 There be 就近原则和 Does Mike play 第三人称单数出错",
      paperTitle: "五年级英语 PEP 期末卷 · 单项选择",
      questionLine1: "12. There (are) a clock and two plants here.",
      questionLine2: "13. Does Mike (plays) football on Sundays?",
      wrongWork: "学生误选：are / plays   ✕ -4分"
    }
  ],

  // 五年级期末核心知识图谱
  curriculumUnits: [
    {
      id: "u-m1",
      subject: "math",
      title: "第一/三单元 · 小数乘除法与简便计算",
      examWeight: "期末占比 ~30%",
      points: [
        { id: "kp-m1", name: "小数点定位与补 0 规则", tip: "积的小数位数不够时，要在前面用 0 补足再点小数点", mastered: true },
        { id: "kp-m2", name: "除数是小数的转化法", tip: "商不变性质：除数扩几倍，被除数同步扩几倍", mastered: false },
        { id: "kp-m3", name: "乘法分配律拆数简算", tip: "如 0.25×3.2×1.25、9.9×4.5 拆成 (10-0.1)×4.5", mastered: false }
      ]
    },
    {
      id: "u-m2",
      subject: "math",
      title: "第五单元 · 简易方程（五年级核心分水岭）",
      examWeight: "期末占比 ~26%",
      points: [
        { id: "kp-m4", name: "用字母表示数与数量关系", tip: "数字写在字母前面，a² 表示 a×a 而不是 2a", mastered: true },
        { id: "kp-m5", name: "等式性质解复杂方程", tip: "ax±b=c 与 a(x±b)=c，写“解”字、等号对齐并口头检验", mastered: false },
        { id: "kp-m6", name: "列方程解相遇/倍比应用题", tip: "顺向思维：先圈关键词写出等量关系式，再设未知数 x", mastered: false }
      ]
    },
    {
      id: "u-m3",
      subject: "math",
      title: "第六/七单元 · 多边形面积与植树问题",
      examWeight: "期末占比 ~24%",
      points: [
        { id: "kp-m7", name: "三角形与梯形面积公式", tip: "S=ah÷2、S=(a+b)h÷2，高频痛点：切忌漏掉除以 2！", mastered: false },
        { id: "kp-m8", name: "组合图形割补与单位换算", tip: "先看单位是否统一（cm/dm/m²/公顷），再选分割或添补", mastered: false },
        { id: "kp-m9", name: "植树问题三大模型", tip: "两端都栽(+1)、一端栽(不变)、两端不栽(-1)", mastered: true }
      ]
    },
    {
      id: "u-c1",
      subject: "chinese",
      title: "基础积累 · 易错字词与全册古诗默写",
      examWeight: "期末占比 ~35%",
      points: [
        { id: "kp-c1", name: "高频易错字形辨析", tip: "“匣”里是甲不是田，“慕”下是⺗不是小，“鹤”左是隺", mastered: true },
        { id: "kp-c2", name: "多音字语境辨音", tip: "重点抓：强、冠、划、间、落、悄、奔、累", mastered: false },
        { id: "kp-c3", name: "爱国与山水古诗零错字默写", tip: "《示儿》《题临安邸》《己亥杂诗》《山居秋暝》《枫桥夜泊》", mastered: true }
      ]
    },
    {
      id: "u-c2",
      subject: "chinese",
      title: "阅读理解 · 说明方法与深层句意",
      examWeight: "期末占比 ~35%",
      points: [
        { id: "kp-c4", name: "说明方法作用规范答题", tip: "公式：运用了[方法] + 具体准确/生动形象地说明了[事物特征]", mastered: false },
        { id: "kp-c5", name: "概括主要内容（四要素法）", tip: "谁 + 在什么情况下 + 做了什么 + 结果怎样", mastered: false },
        { id: "kp-c6", name: "体会静态与动态描写之妙", tip: "抓动词与形容词，点出画面感与作者赞美之情", mastered: false }
      ]
    },
    {
      id: "u-c3",
      subject: "chinese",
      title: "习作表达 · 借物喻人与缩写故事",
      examWeight: "期末占比 ~30%",
      points: [
        { id: "kp-c7", name: "借物喻人结构模板", tip: "写物特点 → 联想相似品质的人 → 点明感悟升华", mastered: false },
        { id: "kp-c8", name: "缩写故事抓主干", tip: "保留主线情节，摘录+删减+改写长对话", mastered: true }
      ]
    },
    {
      id: "u-e1",
      subject: "english",
      title: "词汇与拼写 · 性格/饮食/日常活动四会词",
      examWeight: "期末占比 ~35%",
      points: [
        { id: "kp-e1", name: "描述人物与星期词汇", tip: "strict, polite, helpful, hard-working, Wednesday, Thursday", mastered: true },
        { id: "kp-e2", name: "可数复数与不可数名词", tip: "sandwich→sandwiches, potato→potatoes; water/salad 不可数", mastered: false }
      ]
    },
    {
      id: "u-e2",
      subject: "english",
      title: "核心语法 · 三单、There be 与核心句型",
      examWeight: "期末占比 ~45%",
      points: [
        { id: "kp-e3", name: "一般现在时第三人称单数", tip: "主语 he/she/it 动词加 s/es；疑问否定借 does 后动词回原形", mastered: false },
        { id: "kp-e4", name: "There be 句型就近原则", tip: "There is + 单数/不可数；There are + 复数；疑问句 some 变 any", mastered: false },
        { id: "kp-e5", name: "方位介词与情景问答", tip: "in front of / behind / beside / between; What would you like?", mastered: true }
      ]
    }
  ],

  defaultMistakes: [
    {
      id: "m1",
      subject: "math",
      title: "三角形面积忘记除以 2 且单位未统一",
      question: "一块三角形警示牌的底是 8 分米，高是 50 厘米，这块警示牌的面积是多少平方分米？",
      reason: "审题遗漏+公式漏步",
      trap: "直接算 8 × 50 = 400，既忘记把 50 厘米换成 5 分米，又忘记三角形面积要除以 2！",
      solution: "① 先统一单位：50 厘米 = 5 分米；② 再套公式 S = 底×高÷2 = 8 × 5 ÷ 2 = 20（平方分米）。",
      variantQ: "【举一反三变式】一个三角形花坛底是 6 米，高是 40 分米，它的面积是多少平方米？",
      variantOptions: ["24 平方米", "12 平方米", "120 平方米", "240 平方米"],
      variantAns: 1,
      variantHint: "先将 40 分米换算成 4 米，再算 6 × 4 ÷ 2 = 12（平方米）。",
      status: "red",
      wrongCount: 3
    },
    {
      id: "m2",
      subject: "math",
      title: "列方程应用题找错等量关系（逆向加减混淆）",
      question: "果园里桃树有 86 棵，比梨树的 2 倍少 14 棵。梨树有多少棵？（列方程解答）",
      reason: "概念与思维卡点",
      trap: "看到“少 14”直接写成 2x + 14 = 86，或者用算术法算成 (86 - 14) ÷ 2。",
      solution: "顺着题目翻译等量关系：梨树×2 - 14 = 桃树。设梨树有 x 棵，列方程 2x - 14 = 86 → 2x = 100 → x = 50。",
      variantQ: "【举一反三变式】故事书有 65 本，比科技书的 3 倍多 5 本。设科技书有 x 本，正确方程是？",
      variantOptions: ["3x - 5 = 65", "3x + 5 = 65", "3(x + 5) = 65", "x ÷ 3 + 5 = 65"],
      variantAns: 1,
      variantHint: "顺向翻译：“科技书的 3 倍多 5 本”就是 3x + 5 = 65！",
      status: "red",
      wrongCount: 2
    },
    {
      id: "m3",
      subject: "chinese",
      title: "说明文答题漏写“表达效果关键词”",
      question: "句子“太阳离我们约有一亿五千万千米远”运用了什么说明方法？有什么作用？",
      reason: "答题不规范",
      trap: "只写了“列数字，说明太阳很远”，没有写“具体准确地”，扣掉一半步骤分。",
      solution: "三段式满分解答：①点方法（列数字）+ ②套关键词（具体、准确地说明了）+ ③说特征（太阳离地球非常远的特点）。",
      variantQ: "【举一反三变式】“约一百三十万个地球的体积才能抵得上一个太阳”运用了哪两种说明方法？",
      variantOptions: ["举例子、打比方", "列数字、作比较", "打比方、分类别", "作比较、举例子"],
      variantAns: 1,
      variantHint: "“一百三十万个”是列数字，拿地球和太阳比大小是作比较！",
      status: "yellow",
      wrongCount: 2
    },
    {
      id: "m4",
      subject: "english",
      title: "There be 句型与第三人称单数混淆",
      question: "选择填空：There ___ a clock and two plants in my room. / Does Mike ___ football?",
      reason: "语法痛点",
      trap: "第一空看到 two plants 误选 are；第二空看到 Mike 误把 play 写成 plays。",
      solution: "① There be 遵循“就近原则”，紧挨着 a clock（单数）用 is；② 助动词 Does 已经把三单任务抢走了，后面动词必须回原形 play！",
      variantQ: "【举一反三变式】选出完全正确的一组：There ___ two books and a pen on the desk. She often ___ books.",
      variantOptions: ["is; read", "are; reads", "is; reads", "are; read"],
      variantAns: 1,
      variantHint: "紧挨 There 的是 two books（复数）用 are；She 是三单肯定句，read 要加 s 变 reads！",
      status: "red",
      wrongCount: 3
    }
  ],

  defaultMockExams: [
    { id: "e1", name: "期中测试", math: 84, chinese: 86, english: 89 },
    { id: "e2", name: "第六单元考", math: 88, chinese: 88, english: 92 },
    { id: "e3", name: "期末模拟一", math: 92, chinese: 90, english: 95 }
  ],

  skillCamps: [
    {
      id: "camp-calc",
      title: "小数计算与方程闪电战",
      subject: "math",
      icon: "⚡",
      skillKey: "calc",
      desc: "专治小数点错位、简算卡壳与解方程丢步骤，每次 4 题快速提速！",
      rewardXp: 45,
      rewardCoins: 20,
      questions: [
        {
          q: "计算 0.25 × 3.2 × 1.25，最巧妙的简便拆分是哪一种？",
          options: ["(0.25 × 4) × (0.8 × 1.25)", "(0.25 × 0.8) × (4 × 1.25)", "0.25 × 3 + 0.25 × 0.2", "直接从左往右硬算"],
          ans: 0,
          explain: "把 3.2 拆成 4 × 0.8，让好朋友 0.25×4=1 和 0.8×1.25=1 牵手，1×1=1，秒出答案！"
        },
        {
          q: "下面哪道除法算式的商和 7.2 ÷ 0.18 相等？",
          options: ["72 ÷ 18", "720 ÷ 18", "7.2 ÷ 18", "0.72 ÷ 1.8"],
          ans: 1,
          explain: "除数 0.18 小数点向右移动两位变成 18，被除数 7.2 也要向右移动两位补 0 变成 720！"
        },
        {
          q: "解方程 3(x - 4) = 24，x 的值是？",
          options: ["x = 4", "x = 8", "x = 12", "x = 10"],
          ans: 2,
          explain: "两边同时除以 3 得 x - 4 = 8，再两边同时加 4 得 x = 12。代入检验：3×(12-4)=24，完全正确！"
        },
        {
          q: "当 a = 3 时，a² 和 2a 分别等于多少？",
          options: ["6 和 6", "9 和 6", "6 和 9", "9 和 5"],
          ans: 1,
          explain: "高频易错点！a² 表示 a × a = 3 × 3 = 9；2a 表示 2 × a = 2 × 3 = 6。"
        }
      ]
    },
    {
      id: "camp-geo",
      title: "图形面积与防坑大侦探",
      subject: "math",
      icon: "🔺",
      skillKey: "logic",
      desc: "专攻多边形面积、等底等高转化与植树问题，练就一眼看穿命题陷阱的火眼金睛！",
      rewardXp: 45,
      rewardCoins: 20,
      questions: [
        {
          q: "一个梯形上底 4cm、下底 6cm、高 5cm，它的面积是多少？",
          options: ["50 cm²", "25 cm²", "30 cm²", "20 cm²"],
          ans: 1,
          explain: "梯形面积 S = (上底 + 下底) × 高 ÷ 2 = (4 + 6) × 5 ÷ 2 = 25 cm²。千万别忘 ÷ 2！"
        },
        {
          q: "一个平行四边形的面积是 36 cm²，与它等底等高的三角形面积是多少？",
          options: ["72 cm²", "36 cm²", "18 cm²", "9 cm²"],
          ans: 2,
          explain: "等底等高的三角形面积是平行四边形面积的一半：36 ÷ 2 = 18 cm²。"
        },
        {
          q: "把一个长方形木框拉成一个平行四边形，它的周长和面积如何变化？",
          options: ["周长不变，面积变大", "周长不变，面积变小", "周长变小，面积不变", "都不变"],
          ans: 1,
          explain: "四条边长度没变所以周长不变；但斜着拉扁后高变矮了，所以面积变小！"
        },
        {
          q: "一条 100 米长的小路一旁栽树，每隔 5 米栽一棵（两端都栽），一共栽多少棵？",
          options: ["19 棵", "20 棵", "21 棵", "22 棵"],
          ans: 2,
          explain: "间隔数 = 100 ÷ 5 = 20；两端都栽时：棵数 = 间隔数 + 1 = 21 棵！"
        }
      ]
    },
    {
      id: "camp-chinese",
      title: "语文古诗与阅读满分解码",
      subject: "chinese",
      icon: "🏮",
      skillKey: "reading",
      desc: "拿下易错字形、古诗精准默写与说明文满分答题套路，告别丢冤枉分！",
      rewardXp: 40,
      rewardCoins: 18,
      questions: [
        {
          q: "下面哪一句诗的字形完全正确，没有任何错别字？",
          options: ["王师北定中原日，家祭无忘告乃翁", "山外青山楼外楼，西湖歌舞几时休", "暖风熏得游人醉，直把杭州作汴洲", "我劝天公重抖擞，不拘一格降人才"],
          ans: 1,
          explain: "C项“汴洲”应为“汴州”；B项《题临安邸》全句零错字！"
        },
        {
          q: "下列词语中书写完全正确的一项是？",
          options: ["爱慕  粉粹  叮嘱", "协调  懒惰  俯冲", "联结  恩惠  消毁", "隐蔽  崩塌  镜田"],
          ans: 1,
          explain: "A“粉粹”应为“粉碎”；C“消毁”应为“销毁”；D“镜田”应为“镜匣”。B项全对！"
        },
        {
          q: "“松鼠的尾巴老是翘起来，一直翘到头上，自己就躲在尾巴底下歇凉。”这句话写出了松鼠的？",
          options: ["驯良与凶猛", "尾巴大而灵活的特点", "搭窝本领高强", "繁殖能力强"],
          ans: 1,
          explain: "抓关键词“翘起来”“躲在尾巴底下歇凉”，生动写出了松鼠尾巴又大又暖和、像伞一样灵活的特点。"
        },
        {
          q: "《落花生》一文中，父亲借花生告诉我们做人的道理，这种写法叫做？",
          options: ["先抑后扬", "借物喻人", "首尾呼应", "动态描写"],
          ans: 1,
          explain: "通过写花生埋在地里、朴实有用的特点，赞美默默奉献的人，这就是经典的「借物喻人」！"
        }
      ]
    },
    {
      id: "camp-english",
      title: "英语语法三单与句型闯关",
      subject: "english",
      icon: "🌟",
      skillKey: "english",
      desc: "锁定五年级最高频失分点：三单变形、There be 就近原则与可数/不可数名词！",
      rewardXp: 40,
      rewardCoins: 18,
      questions: [
        {
          q: "— What ___ your English teacher like? — She is kind and funny.",
          options: ["do", "does", "is", "are"],
          ans: 2,
          explain: "询问外貌/性格用固定句型 What is ... like?（like 这里是介词“像”，所以用 is！）"
        },
        {
          q: "I'd like two ___ and some ___ for lunch.",
          options: ["sandwich; waters", "sandwiches; water", "sandwiches; waters", "sandwich; water"],
          ans: 1,
          explain: "sandwich 以 ch 结尾变复数加 es → sandwiches；water 是不可数名词，绝对不加 s！"
        },
        {
          q: "Are there ___ tall buildings in the nature park?",
          options: ["some", "any", "a", "an"],
          ans: 1,
          explain: "黄金法则：肯定句用 some，疑问句和否定句中要把 some 变成 any！"
        },
        {
          q: "My brother often ___ his homework and ___ TV on Sundays.",
          options: ["do; watch", "does; watches", "does; watch", "do; watches"],
          ans: 1,
          explain: "My brother 是第三人称单数，并列的两个动词都要变三单：do → does，watch → watches！"
        }
      ]
    }
  ],

  shopOutfits: [
    { id: "outfit-default", name: "经典星光帽", emoji: "⭐", price: 0, desc: "星宝的默认闪亮造型" },
    { id: "outfit-grad", name: "学霸博士帽", emoji: "🎓", price: 60, desc: "戴上它，期末审题零失误！" },
    { id: "outfit-crown", name: "金色冠军皇冠", emoji: "👑", price: 110, desc: "全能冲刺王的专属荣耀" },
    { id: "outfit-astro", name: "太空护目镜", emoji: "🥽", price: 80, desc: "开启专注能量瓶的科幻装备" }
  ],

  defaultCoupons: [
    { id: "cp1", name: "兑换 30 分钟自由拼乐高 / 画画", cost: 80, emoji: "🧱", redeemed: 0 },
    { id: "cp2", name: "周末自选一部亲子动画电影", cost: 120, emoji: "🎬", redeemed: 0 },
    { id: "cp3", name: "去书店挑一本心仪的课外书", cost: 180, emoji: "📚", redeemed: 0 },
    { id: "cp4", name: "免做一次家务 / 愿望盲盒券", cost: 100, emoji: "🎁", redeemed: 0 }
  ],

  badges: [
    { id: "b-first", icon: "🌱", name: "初露锋芒", desc: "完成第 1 项学习任务", check: (s) => s.stats.tasksDone >= 1 },
    { id: "b-streak", icon: "🔥", name: "五日连胜", desc: "连续学习打卡满 5 天", check: (s) => s.streak >= 5 },
    { id: "b-photo", icon: "📷", name: "错题扫描官", desc: "完成 1 次拍照错题弱项诊断", check: (s) => (s.photoHistory || []).length >= 1 },
    { id: "b-pain", icon: "🛡️", name: "痛点清道夫", desc: "彻底消灭 1 道高频错题", check: (s) => s.mistakes.some((m) => m.status === "green") },
    { id: "b-camp", icon: "🚀", name: "技能闯关王", desc: "完成任意 1 次技能提升闯关", check: (s) => s.stats.campsDone >= 1 },
    { id: "b-master", icon: "🏆", name: "期末冲刺星", desc: "掌握至少 8 个期末核心考点", check: (s) => s.masteredKps.length >= 8 }
  ]
};
