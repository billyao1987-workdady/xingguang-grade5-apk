(function () {
  "use strict";

  const DATA = window.GRADE5_DATA;
  const STORAGE_KEY = "grade5_study_workbench_v2";

  const DAY_LABELS = [
    { key: "mon", short: "周一", full: "星期一" },
    { key: "tue", short: "周二", full: "星期二" },
    { key: "wed", short: "周三", full: "星期三" },
    { key: "thu", short: "周四", full: "星期四" },
    { key: "fri", short: "周五", full: "星期五" },
    { key: "sat", short: "周六", full: "星期六" },
    { key: "sun", short: "周日", full: "星期日" }
  ];

  function defaultExamDateStr() {
    const d = new Date();
    d.setDate(d.getDate() + 18);
    return d.toISOString().slice(0, 10);
  }

  function createDefaultState() {
    const masteredKps = [];
    DATA.curriculumUnits.forEach((u) => {
      u.points.forEach((p) => {
        if (p.mastered) masteredKps.push(p.id);
      });
    });

    return {
      profile: {
        name: "乐乐同学",
        term: "五年级上册 · 期末冲刺",
        examDate: defaultExamDateStr(),
        aiProvider: "offline",
        aiBaseUrl: "",
        aiModel: "",
        aiApiKey: "",
        geminiKey: ""
      },
      xp: 660,
      coins: 120,
      streak: 5,
      soundOn: true,
      equippedOutfit: "outfit-default",
      ownedOutfits: ["outfit-default"],
      activeTab: "daily",
      selectedWeekDay: "wed",
      finalSubjectFilter: "all",
      mistakeStatusFilter: "all",
      mistakeSubjectFilter: "all",
      dailyTasks: JSON.parse(JSON.stringify(DATA.defaultTasks)),
      habitsDone: ["h1"],
      weeklyPlan: JSON.parse(JSON.stringify(DATA.defaultWeeklyPlan)),
      masteredKps,
      mistakes: JSON.parse(JSON.stringify(DATA.defaultMistakes)),
      mockExams: JSON.parse(JSON.stringify(DATA.defaultMockExams)),
      coupons: JSON.parse(JSON.stringify(DATA.defaultCoupons)),
      photoHistory: [],
      skills: {
        calc: 74,
        logic: 62,
        reading: 70,
        vocab: 78,
        careful: 64,
        english: 72
      },
      stats: {
        tasksDone: 4,
        focusMins: 35,
        campsDone: 0,
        weekDaysDone: ["mon", "tue", "wed", "thu", "fri"]
      }
    };
  }

  let state = loadState();
  let deferredInstallPrompt = null;

  let focusTimer = {
    presetMins: 15,
    remainingSec: 15 * 60,
    running: false,
    intervalId: null
  };

  let activeQuiz = null;

  // Photo Mistake Analyzer transient session state
  let photoDraft = {
    imageDataUrl: "",
    subject: "math",
    noteText: "",
    ocrText: "",
    ocrRunning: false,
    analyzing: false,
    result: null,
    errorMsg: ""
  };

  // ---- Android Native On-Device ML Kit OCR Bridge ----
  const pendingOcrCallbacks = {};

  function hasAndroidNativeOcr() {
    return Boolean(window.AndroidNativeOCR && typeof window.AndroidNativeOCR.recognizeBase64 === "function");
  }

  window.__onAndroidOcrResult = function (reqId, ok, textOrErr) {
    const cb = pendingOcrCallbacks[reqId];
    if (!cb) return;
    delete pendingOcrCallbacks[reqId];
    if (ok) cb.resolve(String(textOrErr || ""));
    else cb.reject(new Error(String(textOrErr || "OCR failed")));
  };

  function runAndroidNativeOcr(dataUrl) {
    return new Promise((resolve, reject) => {
      if (!hasAndroidNativeOcr()) {
        return reject(new Error("NOT_IN_ANDROID_APK"));
      }
      const reqId = "ocr_" + Date.now() + "_" + Math.floor(Math.random() * 10000);
      const timer = setTimeout(() => {
        if (pendingOcrCallbacks[reqId]) {
          delete pendingOcrCallbacks[reqId];
          reject(new Error("OCR_TIMEOUT"));
        }
      }, 15000);
      pendingOcrCallbacks[reqId] = {
        resolve: (txt) => {
          clearTimeout(timer);
          resolve(txt);
        },
        reject: (err) => {
          clearTimeout(timer);
          reject(err);
        }
      };
      try {
        window.AndroidNativeOCR.recognizeBase64(dataUrl, reqId);
      } catch (err) {
        clearTimeout(timer);
        delete pendingOcrCallbacks[reqId];
        reject(err);
      }
    });
  }

  function inferSubjectFromText(text) {
    const t = (text || "").toLowerCase();
    if (!t.trim()) return null;
    const enHits = (t.match(/\b(there|does|what|would|like|sandwich|water|some|any|behind|between|he|she|often|play)\b/g) || []).length;
    const mathHits = (t.match(/方程|三角形|梯形|平行四边形|面积|平方|分米|厘米|小数|除法|乘法|竖式|简算|植树|分段|千米|未知数|解|÷|×|=|[0-9]+x/g) || []).length;
    const cnHits = (t.match(/说明方法|列数字|作比较|打比方|古诗|默写|缩句|转述|语病|多音字|词语|错别字|阅读|描写|落花生|示儿/g) || []).length;
    if (enHits >= 2 && enHits >= mathHits && enHits >= cnHits) return "english";
    if (cnHits > mathHits && cnHits >= 1) return "chinese";
    if (mathHits >= 1) return "math";
    return null;
  }

  function getActiveAiConfig() {
    const p = state.profile || {};
    const providerId = p.aiProvider || (p.geminiKey ? "gemini" : "offline");
    const preset = (DATA.aiProviders && DATA.aiProviders[providerId]) || DATA.aiProviders.offline;
    const apiKey = (p.aiApiKey || (providerId === "gemini" ? p.geminiKey : "") || "").trim();
    const baseUrl = (p.aiBaseUrl || preset.baseUrl || "").trim();
    const model = (p.aiModel || preset.defaultModel || "").trim();
    return { providerId, preset, apiKey, baseUrl, model };
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem("grade5_study_workbench_v1");
      if (!raw) return createDefaultState();
      const parsed = JSON.parse(raw);
      const base = createDefaultState();
      return Object.assign(base, parsed, {
        profile: Object.assign(base.profile, parsed.profile || {}),
        skills: Object.assign(base.skills, parsed.skills || {}),
        stats: Object.assign(base.stats, parsed.stats || {})
      });
    } catch {
      return createDefaultState();
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // If storage is tight due to photos, trim oldest photo history thumbnail
      if (state.photoHistory && state.photoHistory.length > 5) {
        state.photoHistory = state.photoHistory.slice(0, 5);
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {}
      }
    }
  }

  // ---- Audio & Celebration Effects ----
  function playTone(type) {
    if (!state.soundOn) return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const freqs =
        type === "win"
          ? [523.25, 659.25, 783.99, 1046.5]
          : type === "error"
          ? [320, 260]
          : [587.33, 880];
      freqs.forEach((f, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = type === "error" ? "triangle" : "sine";
        osc.frequency.setValueAtTime(f, now + i * 0.08);
        gain.gain.setValueAtTime(0.08, now + i * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.18);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + i * 0.08);
        osc.stop(now + i * 0.08 + 0.2);
      });
    } catch {}
  }

  function burstConfetti(count = 24) {
    const layer = document.getElementById("confetti-layer");
    if (!layer) return;
    const colors = ["#5B5CE6", "#F59E0B", "#12B76A", "#F05D5E", "#38BDF8", "#A855F7"];
    const originX = window.innerWidth * 0.5;
    const originY = window.innerHeight * 0.38;
    for (let i = 0; i < count; i++) {
      const el = document.createElement("div");
      el.className = "confetti-piece";
      const angle = Math.random() * Math.PI * 2;
      const dist = 80 + Math.random() * 200;
      el.style.left = originX + (Math.random() * 100 - 50) + "px";
      el.style.top = originY + (Math.random() * 60 - 30) + "px";
      el.style.background = colors[i % colors.length];
      el.style.setProperty("--dx", Math.cos(angle) * dist + "px");
      el.style.setProperty("--dy", Math.sin(angle) * dist + 140 + "px");
      el.style.setProperty("--rot", Math.floor(Math.random() * 720 - 360) + "deg");
      layer.appendChild(el);
      setTimeout(() => el.remove(), 1200);
    }
  }

  function showToast(msg) {
    const box = document.getElementById("toast-container");
    if (!box) return;
    const t = document.createElement("div");
    t.className = "toast";
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => {
      t.style.opacity = "0";
      t.style.transition = "opacity 0.25s";
      setTimeout(() => t.remove(), 260);
    }, 2500);
  }

  function addRewards(xpDelta, coinDelta, skillKey, skillDelta = 2) {
    state.xp = Math.max(0, state.xp + xpDelta);
    state.coins = Math.max(0, state.coins + coinDelta);
    if (skillKey && state.skills[skillKey] !== undefined) {
      state.skills[skillKey] = Math.min(100, Math.max(30, state.skills[skillKey] + skillDelta));
    }
    saveState();
  }

  function getLevelInfo(xp) {
    let current = DATA.levels[0];
    let next = DATA.levels[1];
    for (let i = 0; i < DATA.levels.length; i++) {
      if (xp >= DATA.levels[i].minXp) {
        current = DATA.levels[i];
        next = DATA.levels[i + 1] || null;
      }
    }
    const pct = next
      ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
      : 100;
    return { current, next, pct };
  }

  function getCountdownDays() {
    const target = new Date(state.profile.examDate + "T00:00:00");
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const diff = Math.ceil((target - today) / (1000 * 60 * 60 * 24));
    return Number.isNaN(diff) ? 18 : Math.max(0, diff);
  }

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // Generate a crisp simulated exam-paper photo as SVG Data URL for instant demo testing
  function buildSamplePaperDataUrl(sample) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="640" height="320" viewBox="0 0 640 320">
        <rect width="640" height="320" fill="#FDFBF5"/>
        <rect x="18" y="18" width="604" height="284" rx="10" fill="#FFFFFF" stroke="#E2D9C5" stroke-width="2"/>
        <line x1="36" y1="68" x2="604" y2="68" stroke="#EAE4D5" stroke-width="2"/>
        <text x="38" y="50" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="20" font-weight="800" fill="#23263B">${sample.paperTitle}</text>
        <text x="38" y="114" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="19" fill="#23263B">${sample.questionLine1}</text>
        <text x="38" y="148" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="19" fill="#23263B">${sample.questionLine2}</text>
        <line x1="38" y1="184" x2="600" y2="184" stroke="#E5E7EB" stroke-dasharray="6,6"/>
        <text x="38" y="232" font-family="PingFang SC, Microsoft YaHei, sans-serif" font-size="20" font-weight="700" fill="#DC2626">${sample.wrongWork}</text>
        <rect x="468" y="210" width="118" height="44" rx="22" fill="#FEE2E2" stroke="#EF4444" stroke-width="2"/>
        <text x="527" y="239" text-anchor="middle" font-family="PingFang SC, sans-serif" font-size="18" font-weight="900" fill="#DC2626">待分析错题</text>
      </svg>
    `.trim();
    return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  }

  function compressImageFile(file, maxW = 900) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(reader.result);
        img.onload = () => {
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  // ---- Photo Mistake Weakness Analysis Engine (On-Device OCR + Domestic/Gemini Vision AI + Offline Engine) ----
  function matchOfflineWeakness(subject, noteText) {
    const text = (noteText || "").toLowerCase();
    const inferred = inferSubjectFromText(text);
    const targetSubj = inferred || subject;
    const pool = DATA.weaknessProfiles.filter((p) => p.subject === targetSubj);
    const candidates = pool.length ? pool : DATA.weaknessProfiles;

    let best = candidates[0];
    let bestScore = -1;

    candidates.forEach((p) => {
      let score = 0;
      p.keywords.forEach((kw) => {
        if (text.includes(kw.toLowerCase())) score += 2;
      });
      if (score > bestScore) {
        bestScore = score;
        best = p;
      }
    });

    return best;
  }

  function parseJsonObjectLoose(rawText) {
    if (!rawText) return null;
    const cleaned = String(rawText).trim().replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/i, "");
    try {
      return JSON.parse(cleaned);
    } catch {
      const start = cleaned.indexOf("{");
      const end = cleaned.lastIndexOf("}");
      if (start !== -1 && end > start) {
        try {
          return JSON.parse(cleaned.slice(start, end + 1));
        } catch {
          return null;
        }
      }
      return null;
    }
  }

  function buildVisionAnalysisPrompt(subject, noteText, ocrText) {
    return `你是一位资深中国小学五年级全科老师。请结合照片与文字信息分析这道五年级学生的错题（学科参考：${DATA.subjects[subject].name}；端侧OCR识别文字：${ocrText || "无"}；家长/学生补充：${noteText || "无"}）。
请严格只输出一个合法 JSON 对象（不要任何 Markdown 代码块或多余文字），结构如下：
{
  "subject": "math 或 chinese 或 english",
  "questionSummary": "简要转写原题与学生做错的关键点",
  "profileName": "命中的五年级核心考点名称（14字内）",
  "weakSkillKey": "从 calc/logic/careful/english/vocab/reading 中选最匹配的一个",
  "weakDimension": "薄弱能力维度描述（16字内）",
  "severity": "期末失分风险提示（18字内）",
  "reason": "从 计算粗心/审题遗漏+公式漏步/概念与思维卡点/答题不规范/语法痛点 中选一",
  "rootCause": "深入剖析孩子为什么做错（65字内，温暖鼓励式语气）",
  "mnemonic": "一句朗朗上口的考场 3 秒防坑口诀",
  "drills": [
    {"tier":"基础回炉","q":"题干","options":["选项A","选项B","选项C","选项D"],"ans":0,"explain":"清晰步骤解析"},
    {"tier":"同类变式","q":"题干","options":["选项A","选项B","选项C","选项D"],"ans":1,"explain":"清晰步骤解析"},
    {"tier":"考场防坑","q":"题干","options":["选项A","选项B","选项C","选项D"],"ans":2,"explain":"清晰步骤解析"}
  ]
}`;
  }

  async function callOpenAiCompatibleVision(cfg, prompt, imageDataUrl) {
    const contentParts = [{ type: "text", text: prompt }];
    if (imageDataUrl && imageDataUrl.startsWith("data:image/") && !imageDataUrl.startsWith("data:image/svg+xml")) {
      contentParts.push({ type: "image_url", image_url: { url: imageDataUrl } });
    }
    const res = await fetch(cfg.baseUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${cfg.apiKey}`
      },
      body: JSON.stringify({
        model: cfg.model,
        temperature: 0.3,
        messages: [{ role: "user", content: contentParts }]
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const raw = data?.choices?.[0]?.message?.content;
    return parseJsonObjectLoose(raw);
  }

  async function callGeminiVision(cfg, prompt, imageDataUrl) {
    const parts = [{ text: prompt }];
    if (imageDataUrl && imageDataUrl.startsWith("data:image/")) {
      const m = imageDataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
      if (m) {
        parts.push({ inline_data: { mime_type: m[1], data: m[2] } });
      }
    }
    const url = `${cfg.baseUrl.replace(/\/$/, "")}/models/${encodeURIComponent(cfg.model || "gemini-2.5-flash")}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig: { responseMimeType: "application/json" }
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    return parseJsonObjectLoose(raw);
  }

  async function runPhotoMistakeAnalysis() {
    if (!photoDraft.imageDataUrl && !photoDraft.noteText.trim()) {
      showToast("请先拍照/上传错题图，或选择下方一张示例错题卷哦！");
      return;
    }

    photoDraft.analyzing = true;
    photoDraft.errorMsg = "";
    renderView();

    // Stage 1: Inside Android APK, run free on-device ML Kit Chinese OCR automatically if needed
    let usedNativeOcr = false;
    if (
      hasAndroidNativeOcr() &&
      photoDraft.imageDataUrl &&
      photoDraft.imageDataUrl.startsWith("data:image/") &&
      !photoDraft.imageDataUrl.startsWith("data:image/svg+xml") &&
      !photoDraft.ocrText
    ) {
      try {
        const recognized = (await runAndroidNativeOcr(photoDraft.imageDataUrl)).trim();
        if (recognized) {
          photoDraft.ocrText = recognized;
          if (!photoDraft.noteText.trim()) {
            photoDraft.noteText = recognized.replace(/\s+/g, " ").slice(0, 140);
          }
          const inferred = inferSubjectFromText(recognized);
          if (inferred) photoDraft.subject = inferred;
          usedNativeOcr = true;
        }
      } catch {
        // Continue cleanly
      }
    }

    const cfg = getActiveAiConfig();
    let analysisResult = null;
    let fallbackNotice = "";

    // Stage 2: Online Vision LLM (Domestic Qwen-VL / GLM-4V / Doubao / Custom OpenAI / Gemini)
    if (cfg.preset.mode !== "offline" && cfg.apiKey) {
      try {
        const prompt = buildVisionAnalysisPrompt(photoDraft.subject, photoDraft.noteText, photoDraft.ocrText);
        const parsed =
          cfg.preset.mode === "gemini"
            ? await callGeminiVision(cfg, prompt, photoDraft.imageDataUrl)
            : await callOpenAiCompatibleVision(cfg, prompt, photoDraft.imageDataUrl);

        if (parsed && Array.isArray(parsed.drills) && parsed.drills.length >= 1) {
          const validSubj = DATA.subjects[parsed.subject] ? parsed.subject : photoDraft.subject;
          analysisResult = {
            id: "pa-" + Date.now(),
            createdAt: new Date().toLocaleString("zh-CN", { hour12: false }),
            imageDataUrl: photoDraft.imageDataUrl,
            ocrText: photoDraft.ocrText,
            subject: validSubj,
            questionSummary: parsed.questionSummary || photoDraft.noteText || photoDraft.ocrText || "已识别拍照错题",
            profileName: parsed.profileName || "五年级核心薄弱考点",
            weakSkillKey: DATA.skillLabels[parsed.weakSkillKey] ? parsed.weakSkillKey : "careful",
            weakDimension: parsed.weakDimension || "审题与考点应用能力",
            severity: parsed.severity || "期末重点提分区",
            reason: parsed.reason || "概念与思维卡点",
            rootCause: parsed.rootCause || "定位到关键步骤遗漏，建议按口诀分步检查。",
            mnemonic: parsed.mnemonic || "圈条件 → 列公式 → 代入检验！",
            drills: parsed.drills.slice(0, 3),
            drillAnswers: {},
            savedToMistakes: false,
            rewarded: false,
            modeLabel: `✨ ${cfg.preset.name.split("（")[0]} 实时看图诊断`
          };
        }
      } catch {
        fallbackNotice = "云端视觉接口暂不可用，已自动切换本地离线引擎完成诊断！";
      }
    }

    // Stage 3: Offline Grade 5 Knowledge Engine (paired with on-device OCR when inside APK)
    if (!analysisResult) {
      await new Promise((r) => setTimeout(r, 320));
      const combinedText = `${photoDraft.ocrText || ""} ${photoDraft.noteText || ""}`.trim();
      const matched = matchOfflineWeakness(photoDraft.subject, combinedText);
      photoDraft.subject = matched.subject;
      analysisResult = {
        id: "pa-" + Date.now(),
        createdAt: new Date().toLocaleString("zh-CN", { hour12: false }),
        imageDataUrl: photoDraft.imageDataUrl,
        ocrText: photoDraft.ocrText,
        subject: matched.subject,
        questionSummary:
          photoDraft.noteText.trim() ||
          (photoDraft.ocrText ? photoDraft.ocrText.slice(0, 120) : `已拍摄${DATA.subjects[matched.subject].name}错题 · 定位考点「${matched.name}」`),
        profileId: matched.id,
        profileName: matched.name,
        weakSkillKey: matched.weakSkillKey,
        weakDimension: matched.weakDimension,
        severity: matched.severity,
        reason: matched.reason,
        rootCause: matched.rootCause,
        mnemonic: matched.mnemonic,
        drills: JSON.parse(JSON.stringify(matched.drills)),
        drillAnswers: {},
        savedToMistakes: false,
        rewarded: false,
        modeLabel:
          usedNativeOcr || photoDraft.ocrText
            ? "📱 安卓端侧离线 OCR + 弱项诊断"
            : "⚡ 五年级离线智能弱项诊断引擎"
      };
    }

    photoDraft.analyzing = false;
    photoDraft.result = analysisResult;

    state.photoHistory = state.photoHistory || [];
    state.photoHistory.unshift({
      id: analysisResult.id,
      createdAt: analysisResult.createdAt,
      subject: analysisResult.subject,
      profileName: analysisResult.profileName,
      weakDimension: analysisResult.weakDimension,
      questionSummary: analysisResult.questionSummary,
      imageDataUrl: analysisResult.imageDataUrl,
      resultSnapshot: analysisResult
    });
    if (state.photoHistory.length > 8) state.photoHistory = state.photoHistory.slice(0, 8);
    saveState();

    playTone("ok");
    showToast(fallbackNotice || "🔍 弱项诊断完成！已为您定制 3 道阶梯巩固练习题！");
    renderView();
  }

  // ---- SVG Mascot & Charts ----
  function renderMascotSVG(size = 112) {
    const outfit = state.equippedOutfit;
    let hatMarkup = `
      <line x1="60" y1="24" x2="60" y2="14" stroke="#5B5CE6" stroke-width="3.5" stroke-linecap="round"/>
      <polygon points="60,4 63,11 70,12 65,16 66,23 60,19 54,23 55,16 50,12 57,11" fill="#FFD43B" stroke="#D97706" stroke-width="1"/>
    `;
    if (outfit === "outfit-grad") {
      hatMarkup = `
        <polygon points="60,8 92,20 60,32 28,20" fill="#23263B"/>
        <rect x="44" y="24" width="32" height="10" rx="4" fill="#374151"/>
        <line x1="86" y1="21" x2="88" y2="38" stroke="#F59E0B" stroke-width="3" stroke-linecap="round"/>
        <circle cx="88" cy="40" r="3.5" fill="#F59E0B"/>
      `;
    } else if (outfit === "outfit-crown") {
      hatMarkup = `
        <polygon points="36,30 42,10 54,22 60,7 66,22 78,10 84,30" fill="#FBBF24" stroke="#D97706" stroke-width="2" stroke-linejoin="round"/>
        <circle cx="60" cy="21" r="3" fill="#EF4444"/>
        <circle cx="46" cy="23" r="2.2" fill="#3B82F6"/>
        <circle cx="74" cy="23" r="2.2" fill="#10B981"/>
      `;
    } else if (outfit === "outfit-astro") {
      hatMarkup = `
        <rect x="33" y="42" width="54" height="22" rx="11" fill="rgba(56,189,248,0.28)" stroke="#0284C7" stroke-width="3"/>
        <line x1="56" y1="53" x2="64" y2="53" stroke="#0284C7" stroke-width="3"/>
      `;
    }

    return `
      <svg class="mascot-svg" viewBox="0 0 120 120" width="${size}" height="${size}" aria-label="星宝学习搭档">
        <polygon points="32,48 22,22 48,34" fill="#FF9F43" stroke="#D97706" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="32,43 27,28 42,35" fill="#FFE8CC"/>
        <polygon points="88,48 98,22 72,34" fill="#FF9F43" stroke="#D97706" stroke-width="2" stroke-linejoin="round"/>
        <polygon points="88,43 93,28 78,35" fill="#FFE8CC"/>
        <ellipse cx="60" cy="68" rx="36" ry="34" fill="#FFB347" stroke="#D97706" stroke-width="2"/>
        <ellipse cx="60" cy="76" rx="26" ry="22" fill="#FFF7E6"/>
        <circle cx="46" cy="60" r="5" fill="#23263B"/>
        <circle cx="48" cy="58" r="1.8" fill="#FFF"/>
        <circle cx="74" cy="60" r="5" fill="#23263B"/>
        <circle cx="76" cy="58" r="1.8" fill="#FFF"/>
        <ellipse cx="36" cy="69" rx="5.5" ry="3.2" fill="#FF8787" opacity="0.55"/>
        <ellipse cx="84" cy="69" rx="5.5" ry="3.2" fill="#FF8787" opacity="0.55"/>
        <polygon points="57,66 63,66 60,70" fill="#23263B"/>
        <path d="M52,74 Q60,81 68,74" stroke="#23263B" stroke-width="2.5" stroke-linecap="round" fill="none"/>
        <path d="M35,95 Q60,104 85,95 L81,105 Q60,113 39,105 Z" fill="#5B5CE6"/>
        <circle cx="60" cy="103" r="4" fill="#FFD43B"/>
        ${hatMarkup}
      </svg>
    `;
  }

  function renderDonutSVG(pct) {
    const r = 32;
    const c = 2 * Math.PI * r;
    const offset = c * (1 - pct / 100);
    return `
      <svg viewBox="0 0 82 82" width="82" height="82">
        <circle cx="41" cy="41" r="${r}" fill="none" stroke="#ECE8DF" stroke-width="9"/>
        <circle cx="41" cy="41" r="${r}" fill="none" stroke="#5B5CE6" stroke-width="9"
          stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${offset.toFixed(1)}"
          transform="rotate(-90 41 41)"/>
        <text x="41" y="45" text-anchor="middle" font-size="16" font-weight="900" fill="#23263B">${pct}%</text>
      </svg>
    `;
  }

  function renderRadarSVG() {
    const dims = [
      { key: "calc", label: "计算力" },
      { key: "logic", label: "方程思维" },
      { key: "careful", label: "审题细心" },
      { key: "english", label: "英语语法" },
      { key: "vocab", label: "词句积累" },
      { key: "reading", label: "阅读理解" }
    ];
    const cx = 132;
    const cy = 104;
    const maxR = 62;
    const n = dims.length;

    const pt = (idx, ratio) => {
      const ang = -Math.PI / 2 + (idx * 2 * Math.PI) / n;
      return [cx + Math.cos(ang) * maxR * ratio, cy + Math.sin(ang) * maxR * ratio];
    };

    const gridPolys = [0.33, 0.66, 1]
      .map((r) => {
        const pts = dims.map((_, i) => pt(i, r).map((v) => v.toFixed(1)).join(",")).join(" ");
        return `<polygon points="${pts}" fill="none" stroke="#E5DEC9" stroke-width="1"/>`;
      })
      .join("");

    const axes = dims
      .map((_, i) => {
        const [x, y] = pt(i, 1);
        return `<line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#ECE6D8" stroke-width="1"/>`;
      })
      .join("");

    const dataPts = dims
      .map((d, i) => pt(i, (state.skills[d.key] || 60) / 100).map((v) => v.toFixed(1)).join(","))
      .join(" ");

    const labels = dims
      .map((d, i) => {
        const [x, y] = pt(i, 1.32);
        return `<text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="800" fill="#3F445E">${d.label}</text>`;
      })
      .join("");

    const dots = dims
      .map((d, i) => {
        const [x, y] = pt(i, (state.skills[d.key] || 60) / 100);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.8" fill="#5B5CE6" stroke="#FFF" stroke-width="1.5"/>`;
      })
      .join("");

    return `
      <svg viewBox="0 0 264 210" style="width:100%;max-width:250px;height:auto;display:block;margin:0 auto;">
        ${gridPolys}
        ${axes}
        <polygon points="${dataPts}" fill="rgba(91,92,230,0.22)" stroke="#5B5CE6" stroke-width="2.2"/>
        ${dots}
        ${labels}
      </svg>
    `;
  }

  function renderScoreChartSVG() {
    const exams = state.mockExams;
    if (!exams.length) return `<p class="muted-text">暂无模拟考记录，点击右上角录入成绩吧！</p>`;
    const w = Math.max(320, exams.length * 105);
    const h = 190;
    const padL = 40;
    const padR = 26;
    const padT = 22;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const xOf = (i) => (exams.length === 1 ? padL + plotW / 2 : padL + (i / (exams.length - 1)) * plotW);
    const yOf = (score) => padT + ((100 - Math.max(60, Math.min(100, score))) / 40) * plotH;

    const yTicks = [100, 90, 80, 70, 60]
      .map((s) => {
        const y = yOf(s);
        return `
          <line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="#EFEAE0" stroke-dasharray="3,3"/>
          <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="#8C91A8">${s}</text>
        `;
      })
      .join("");

    const series = [
      { key: "english", color: "#12A150", dy: -11, dx: 0 },
      { key: "math", color: "#257CE2", dy: 14, dx: -10 },
      { key: "chinese", color: "#E5484D", dy: 14, dx: 12 }
    ];

    const lines = series
      .map((s) => {
        const pts = exams.map((e, i) => `${xOf(i).toFixed(1)},${yOf(e[s.key]).toFixed(1)}`).join(" ");
        const circles = exams
          .map((e, i) => {
            const cx = xOf(i);
            const cy = yOf(e[s.key]);
            return `
              <circle cx="${cx}" cy="${cy}" r="4" fill="${s.color}" stroke="#FFF" stroke-width="1.8"/>
              <text x="${cx + s.dx}" y="${cy + s.dy}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${s.color}">${e[s.key]}</text>
            `;
          })
          .join("");
        return `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>${circles}`;
      })
      .join("");

    const xLabels = exams
      .map((e, i) => `<text x="${xOf(i)}" y="${h - 10}" text-anchor="middle" font-size="11.5" font-weight="700" fill="#525772">${escHtml(e.name)}</text>`)
      .join("");

    return `
      <div style="display:flex;gap:14px;margin-bottom:6px;font-size:12px;font-weight:700;">
        <span style="color:#2E86DE;">● 数学</span>
        <span style="color:#F05D5E;">● 语文</span>
        <span style="color:#12B76A;">● 英语</span>
      </div>
      <svg viewBox="0 0 ${w} ${h}" width="100%" style="max-height:200px;">
        ${yTicks}
        ${lines}
        ${xLabels}
      </svg>
    `;
  }

  function renderPotionSVG(ratio) {
    const fillH = Math.round(52 * Math.max(0.06, Math.min(1, ratio)));
    const y = 80 - fillH;
    return `
      <svg class="potion-visual" viewBox="0 0 78 92" width="74" height="88">
        <defs>
          <clipPath id="flaskClip">
            <path d="M29,26 L49,26 L53,36 C65,45 68,62 61,76 C57,84 48,86 39,86 C30,86 21,84 17,76 C10,62 13,45 25,36 Z"/>
          </clipPath>
          <linearGradient id="potionGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#818CF8"/>
            <stop offset="100%" stop-color="#5B5CE6"/>
          </linearGradient>
        </defs>
        <rect x="30" y="10" width="18" height="9" rx="3" fill="#D97706"/>
        <rect x="26" y="19" width="26" height="7" rx="3.5" fill="#E0E7FF" stroke="#5B5CE6" stroke-width="2"/>
        <path d="M29,26 L49,26 L53,36 C65,45 68,62 61,76 C57,84 48,86 39,86 C30,86 21,84 17,76 C10,62 13,45 25,36 Z" fill="#EEF0FF" stroke="#5B5CE6" stroke-width="2.5"/>
        <g clip-path="url(#flaskClip)">
          <rect x="8" y="${y}" width="64" height="${fillH + 10}" fill="url(#potionGrad)"/>
          <circle cx="32" cy="${Math.min(76, y + 12)}" r="3.5" fill="rgba(255,255,255,0.55)"/>
          <circle cx="47" cy="${Math.min(78, y + 22)}" r="2.5" fill="rgba(255,255,255,0.5)"/>
        </g>
      </svg>
    `;
  }

  // ---- Header, Sidebar, Right Panel Sync ----
  function syncChrome() {
    const lv = getLevelInfo(state.xp);
    document.getElementById("student-name-display").textContent = state.profile.name;
    document.getElementById("student-term-display").textContent = state.profile.term;
    document.getElementById("level-pill").textContent = `Lv.${lv.current.level}`;
    document.getElementById("xp-title").textContent = lv.current.title;
    document.getElementById("xp-numbers").textContent = lv.next
      ? `${state.xp} / ${lv.next.minXp} XP`
      : `${state.xp} XP`;
    document.getElementById("xp-bar-fill").style.width = lv.pct + "%";
    document.getElementById("sidebar-avatar").innerHTML = renderMascotSVG(36);

    document.getElementById("top-streak").textContent = `${state.streak}天连胜`;
    document.getElementById("top-coins").textContent = `${state.coins} 星币`;
    document.getElementById("top-countdown").textContent = `距期末 ${getCountdownDays()} 天`;
    const mCoins = document.getElementById("m-top-coins");
    const mCd = document.getElementById("m-top-countdown");
    if (mCoins) mCoins.textContent = `${state.coins}`;
    if (mCd) mCd.textContent = `期末${getCountdownDays()}天`;

    const pendingDaily = state.dailyTasks.filter((t) => !t.done).length;
    const redPains = state.mistakes.filter((m) => m.status !== "green").length;
    document.getElementById("nav-badge-daily").textContent = pendingDaily > 0 ? `${pendingDaily}待做` : "全清";
    document.getElementById("nav-badge-pain").textContent = `${redPains}题`;
    document.getElementById("nav-badge-coins").textContent = `${state.coins}`;

    document.querySelectorAll(".nav-item, .mb-tab").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.tab === state.activeTab);
    });

    document.getElementById("sound-icon").textContent = state.soundOn ? "🔊" : "🔇";
    document.getElementById("sound-label").textContent = state.soundOn ? "音效" : "静音";

    document.getElementById("mascot-stage").innerHTML = renderMascotSVG(112);
    const doneRatio = state.dailyTasks.length
      ? state.dailyTasks.filter((t) => t.done).length / state.dailyTasks.length
      : 0;
    document.getElementById("mascot-mood").textContent =
      doneRatio >= 1 ? "超级开心" : doneRatio >= 0.5 ? "状态火热" : "元气满满";

    const allWeekly = Object.values(state.weeklyPlan).flat();
    const weeklyDone = allWeekly.filter((w) => w.done).length;
    const weeklyPct = allWeekly.length ? Math.round((weeklyDone / allWeekly.length) * 100) : 0;
    document.getElementById("weekly-pct-label").textContent = `${weeklyPct}%`;
    document.getElementById("weekly-donut").innerHTML = renderDonutSVG(weeklyPct);
    document.getElementById("weekly-done-count").textContent = weeklyDone;
    document.getElementById("right-pain-count").textContent = redPains;
    document.getElementById("right-focus-mins").textContent = state.stats.focusMins;

    document.getElementById("week-streak-dots").innerHTML = DAY_LABELS.map((d) => {
      const done = state.stats.weekDaysDone.includes(d.key);
      const isToday = d.key === state.selectedWeekDay;
      return `
        <div class="week-dot-item">
          <div class="week-dot-circle ${done ? "done" : ""} ${isToday ? "today" : ""}">${done ? "✓" : "·"}</div>
          <span>${d.short.replace("周", "")}</span>
        </div>
      `;
    }).join("");

    document.getElementById("skill-radar").innerHTML = renderRadarSVG();
    const sortedSkills = Object.keys(DATA.skillLabels)
      .map((k) => ({ label: DATA.skillLabels[k], v: state.skills[k] || 60 }))
      .sort((a, b) => a.v - b.v);
    document.getElementById("radar-tip").textContent =
      `当前最值得冲刺提升的是「${sortedSkills[0].label}」与「${sortedSkills[1].label}」，拍错题分析或进技能营练一轮立刻涨分！`;
  }

  // ---- View Renderers ----
  function renderView() {
    const titles = {
      daily: ["今日学习任务台", "按节奏完成每日打卡、专注计时与微习惯养成"],
      weekly: ["每周学习计划表", "科学平衡语数英三科，提前消化一周重难点"],
      final: ["期末复习作战地图", "紧扣五年级期末高频考点，逐单元清零盲区"],
      photo: ["📷 拍照错题弱项分析", "手机拍错题 → 精准诊断薄弱点 → 定制 3 阶巩固练习"],
      painpoints: ["难点错题本", "沉淀所有高频易错题，通过变式练习彻底消灭"],
      skills: ["五年级技能提升营", "沉浸式闯关训练，强化计算、几何、阅读与英语语法"],
      rewards: ["星光小屋与亲子奖励", "用汗水换星币，装扮星宝或兑换现实愿望券"]
    };
    const [t, sub] = titles[state.activeTab] || titles.daily;
    document.getElementById("page-title").textContent = t;
    document.getElementById("page-subtitle").textContent = sub;
    const mobileShortTitles = {
      daily: "今日学习",
      weekly: "每周计划",
      final: "期末复习",
      photo: "拍照错题分析",
      painpoints: "难点错题本",
      skills: "技能提升营",
      rewards: "星光小屋"
    };
    const mTitle = document.getElementById("mobile-page-title");
    if (mTitle) mTitle.textContent = mobileShortTitles[state.activeTab] || "星光五年级";

    const stage = document.getElementById("stage-content");
    if (state.activeTab === "daily") stage.innerHTML = viewDaily();
    else if (state.activeTab === "weekly") stage.innerHTML = viewWeekly();
    else if (state.activeTab === "final") stage.innerHTML = viewFinal();
    else if (state.activeTab === "photo") stage.innerHTML = viewPhotoAnalyzer();
    else if (state.activeTab === "painpoints") stage.innerHTML = viewPainPoints();
    else if (state.activeTab === "skills") stage.innerHTML = viewSkills();
    else if (state.activeTab === "rewards") stage.innerHTML = viewRewards();

    syncChrome();
    bindStageEvents();
  }

  // ---- NEW VIEW: 拍照错题分析 → 弱项诊断 → 巩固练习 ----
  function viewPhotoAnalyzer() {
    const cfg = getActiveAiConfig();
    const aiOnlineReady = cfg.preset.mode !== "offline" && Boolean(cfg.apiKey);
    const nativeOcrReady = hasAndroidNativeOcr();
    const r = photoDraft.result;

    const sampleBtns = DATA.samplePhotos
      .map(
        (sp) => `
        <button class="sample-paper-btn" data-action="load-sample-photo" data-id="${sp.id}">
          <strong>${escHtml(sp.title)}</strong>
          <small>点我模拟拍照，1 秒体验弱项诊断</small>
        </button>
      `
      )
      .join("");

    let reportHtml = "";
    if (photoDraft.analyzing) {
      reportHtml = `
        <section class="card" style="text-align:center;padding:28px 18px;">
          <div style="font-size:38px;margin-bottom:8px;">🔬</div>
          <strong style="font-size:16px;">正在扫描错题并定位五年级薄弱知识点...</strong>
          <p class="muted-text" style="margin-top:6px;">正在匹配易错坑位与生成 3 道阶梯巩固练习题</p>
        </section>
      `;
    } else if (r) {
      const subj = DATA.subjects[r.subject] || DATA.subjects.math;
      const currentSkillVal = state.skills[r.weakSkillKey] || 65;
      const skillName = DATA.skillLabels[r.weakSkillKey] || "综合能力";
      const totalDrills = r.drills.length;
      const solvedCount = Object.values(r.drillAnswers || {}).filter((a) => a.correct).length;
      const allSolved = solvedCount === totalDrills && totalDrills > 0;
      const letters = ["A", "B", "C", "D"];

      // Allow switching matched weakness profile manually in offline mode
      const switchProfilePills = DATA.weaknessProfiles
        .filter((p) => p.subject === r.subject)
        .map(
          (p) =>
            `<button class="preset-chip ${r.profileId === p.id ? "active" : ""}" data-action="switch-photo-profile" data-pid="${p.id}">${escHtml(p.name)}</button>`
        )
        .join("");

      const drillsHtml = r.drills
        .map((d, dIdx) => {
          const ansState = (r.drillAnswers || {})[dIdx];
          const tierColor = dIdx === 0 ? "mint" : dIdx === 1 ? "gold" : "chinese";
          const optsHtml = d.options
            .map((opt, oIdx) => {
              let cls = "";
              if (ansState) {
                if (oIdx === d.ans) cls = "correct";
                else if (oIdx === ansState.picked) cls = "wrong";
              }
              return `
                <button class="quiz-option ${cls}" data-action="answer-photo-drill" data-didx="${dIdx}" data-oidx="${oIdx}" ${ansState && ansState.correct ? "disabled" : ""}>
                  <span class="tag-pill neutral">${letters[oIdx]}</span>
                  <span>${escHtml(opt)}</span>
                </button>
              `;
            })
            .join("");

          return `
            <div class="drill-step-card ${ansState && ansState.correct ? "solved" : ""}">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
                <span class="tag-pill ${tierColor}">第 ${dIdx + 1} 关 · ${escHtml(d.tier || "巩固练习")}</span>
                ${ansState && ansState.correct ? `<span class="tag-pill mint">✅ 已攻克</span>` : `<span class="muted-text">选出正确答案</span>`}
              </div>
              <div style="font-size:14.5px;font-weight:800;line-height:1.55;">${escHtml(d.q)}</div>
              <div class="task-list">${optsHtml}</div>
              ${
                ansState
                  ? `<div class="${ansState.correct ? "quiz-explain" : "analysis-box trap"}">
                      <strong>${ansState.correct ? "🎉 巩固成功！" : "💡 还没避开陷阱，看看解析再重选一次："}</strong>
                      <p style="margin-top:4px;">${escHtml(d.explain)}</p>
                    </div>`
                  : ""
              }
            </div>
          `;
        })
        .join("");

      reportHtml = `
        <section class="weakness-report">
          <div class="section-header" style="margin-bottom:0;">
            <h3>🔬 错题弱项诊断报告</h3>
            <span class="tag-pill purple">${escHtml(r.modeLabel)}</span>
          </div>

          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            <span class="tag-pill ${subj.badgeClass}">${subj.icon} ${subj.name}</span>
            <span class="tag-pill chinese">🎯 核心考点：${escHtml(r.profileName)}</span>
            <span class="tag-pill gold">${escHtml(r.severity)}</span>
          </div>

          <div class="weakness-meter-box">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:800;">
              <span>📊 定位薄弱项：${escHtml(r.weakDimension)}（对应雷达「${skillName}」）</span>
              <span style="color:${currentSkillVal < 70 ? "var(--chinese)" : "var(--indigo)"};">当前 ${currentSkillVal} 分</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${currentSkillVal < 70 ? "chinese" : "xp"}" style="width:${currentSkillVal}%"></div>
            </div>
            <div style="font-size:12px;color:var(--text-muted);">
              ${allSolved ? "🎉 恭喜！完成 3 阶巩固后，你的「" + skillName + "」已强势提升！" : "完成下方 3 道针对性巩固练习，立即提升「" + skillName + "」并领取 +50 XP、+30 星币！"}
            </div>
          </div>

          <div class="mistake-analysis">
            <div class="analysis-box trap">
              <strong>⚠️ 错因与弱项深层剖析（${escHtml(r.reason)}）</strong>
              <span>${escHtml(r.rootCause)}</span>
            </div>
            <div class="analysis-box fix">
              <strong>🛡️ 考场 3 秒防坑口诀</strong>
              <span>${escHtml(r.mnemonic)}</span>
            </div>
          </div>

          ${
            switchProfilePills
              ? `<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:12px;color:var(--text-muted);">
                  <span>换个同科细分弱项试试：</span>${switchProfilePills}
                </div>`
              : ""
          }

          <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;justify-content:space-between;">
            <button class="${r.savedToMistakes ? "btn-soft sm" : "btn-green sm"}" data-action="save-photo-to-mistakes" ${r.savedToMistakes ? "disabled" : ""}>
              ${r.savedToMistakes ? "✅ 已存入难点错题本" : "📥 存入难点错题本（含错题照片）"}
            </button>
            <span class="tag-pill ${allSolved ? "mint" : "purple"}">巩固进度：${solvedCount} / ${totalDrills} 题</span>
          </div>
        </section>

        <section class="card">
          <div class="section-header">
            <h3>🎯 针对此弱项的 3 阶巩固练习</h3>
            <span class="muted-text">由浅入深 · 练透为止</span>
          </div>
          <div class="task-list">${drillsHtml}</div>
          ${
            allSolved
              ? `<div class="quiz-explain" style="margin-top:14px;text-align:center;">
                  <strong style="font-size:15px;">🏆 太棒了！你已彻底巩固「${escHtml(r.profileName)}」！</strong>
                  <p style="margin:6px 0 10px;">雷达图「${skillName}」已 +8 分，奖励 +50 XP 与 +30 星光币已入账！</p>
                  <button class="btn-primary sm" data-action="clear-photo-draft">📷 继续拍下一道错题</button>
                </div>`
              : ""
          }
        </section>
      `;
    }

    const historyHtml = (state.photoHistory || [])
      .map((h) => {
        const subj = DATA.subjects[h.subject] || DATA.subjects.math;
        return `
          <div class="task-item" style="cursor:pointer;" data-action="open-photo-history" data-id="${h.id}">
            ${
              h.imageDataUrl
                ? `<img src="${h.imageDataUrl}" alt="错题缩略图" style="width:52px;height:40px;object-fit:cover;border-radius:8px;border:1px solid var(--border-warm);flex-shrink:0;" />`
                : `<div style="width:52px;height:40px;border-radius:8px;background:var(--bg-soft);display:flex;align-items:center;justify-content:center;font-size:20px;flex-shrink:0;">📷</div>`
            }
            <div class="task-body">
              <div class="task-title">${escHtml(h.profileName)}</div>
              <div class="task-meta">
                <span class="tag-pill ${subj.badgeClass}">${subj.name}</span>
                <span>${escHtml(h.weakDimension)}</span>
                <span>· ${escHtml(h.createdAt)}</span>
              </div>
            </div>
            <span class="tag-pill purple">查看练习 →</span>
          </div>
        `;
      })
      .join("");

    return `
      <section class="hero-banner violet">
        <div class="hero-copy">
          <h3>📷 拍一张错题，精准揪出薄弱项！</h3>
          <p>双引擎加持：APK 内置免费端侧离线中文 OCR，并可选配国内直连视觉大模型（智谱 / 通义 / 豆包 / Gemini）深度批改！</p>
        </div>
        <div class="hero-metrics cols-2">
          <div class="hero-metric-box"><strong>${(state.photoHistory || []).length}</strong><span>累计析题</span></div>
          <div class="hero-metric-box"><strong>${aiOnlineReady ? "AI视觉" : nativeOcrReady ? "端侧OCR" : "离线版"}</strong><span>当前引擎</span></div>
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3>📸 第一步：拍摄或上传错题照片</h3>
          <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
            <span class="tag-pill ${nativeOcrReady ? "mint" : "neutral"}">${nativeOcrReady ? "📱 端侧离线 OCR 就绪" : "📱 APK 内置离线 OCR"}</span>
            <button class="btn-soft sm" data-action="open-settings-ai">${aiOnlineReady ? `✨ ${cfg.preset.name.split("（")[0]}` : "⚙️ 配置视觉 AI 模型"}</button>
          </div>
        </div>

        <input type="file" id="input-camera-photo" accept="image/*" capture="environment" style="display:none;" />
        <input type="file" id="input-gallery-photo" accept="image/*" style="display:none;" />

        ${
          photoDraft.imageDataUrl
            ? `
            <div class="photo-preview-wrap">
              <img src="${photoDraft.imageDataUrl}" alt="已上传错题照片预览" />
              <button class="photo-clear-btn" data-action="clear-photo-image">✕ 重拍 / 换图</button>
            </div>
          `
            : `
            <div class="capture-grid">
              <button class="capture-btn camera" data-action="trigger-camera">
                <span class="capture-emoji">📸</span>
                <strong>直接拍照拍错题</strong>
                <small>安卓手机直连后置摄像头拍试卷</small>
              </button>
              <button class="capture-btn" data-action="trigger-gallery">
                <span class="capture-emoji">🖼️</span>
                <strong>从相册上传错题图</strong>
                <small>支持作业照片 / 错题截图</small>
              </button>
            </div>
          `
        }

        <div class="form-row" style="margin-bottom:10px;">
          <div class="form-field">
            <label>选择学科（端侧 OCR 识字后会自动判断）</label>
            <select class="form-select" id="photo-subject-select">
              <option value="math" ${photoDraft.subject === "math" ? "selected" : ""}>📐 数学</option>
              <option value="chinese" ${photoDraft.subject === "chinese" ? "selected" : ""}>📖 语文</option>
              <option value="english" ${photoDraft.subject === "english" ? "selected" : ""}>🔤 英语</option>
            </select>
          </div>
          <div class="form-field">
            <label>题干文字 / 错因线索（APK 拍照会自动离线识字填入）</label>
            <textarea class="form-textarea" rows="2" id="photo-note-input" placeholder="${photoDraft.ocrRunning ? "正在用端侧离线 OCR 识别试卷文字..." : "如：三角形面积、列方程、植树、说明文、三单"}">${escHtml(photoDraft.noteText)}</textarea>
          </div>
        </div>

        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;justify-content:space-between;">
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn-primary" data-action="run-photo-analysis">🔬 开始分析弱项并生成巩固练习</button>
            ${
              photoDraft.imageDataUrl && nativeOcrReady
                ? `<button class="btn-soft sm" data-action="manual-native-ocr">${photoDraft.ocrRunning ? "⏳ 识字中..." : "📝 重新离线识字"}</button>`
                : ""
            }
          </div>
          <span class="muted-text">没有手头试卷？点下方示例立刻体验 ↓</span>
        </div>

        <div class="sample-paper-row">${sampleBtns}</div>
      </section>

      ${reportHtml}

      ${
        historyHtml
          ? `<section class="card">
              <div class="section-header">
                <h3>🗂️ 最近拍照分析记录</h3>
                <span class="muted-text">点击随时回顾并重做巩固题</span>
              </div>
              <div class="task-list">${historyHtml}</div>
            </section>`
          : ""
      }
    `;
  }

  function viewDaily() {
    const total = state.dailyTasks.length;
    const done = state.dailyTasks.filter((t) => t.done).length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const mm = String(Math.floor(focusTimer.remainingSec / 60)).padStart(2, "0");
    const ss = String(focusTimer.remainingSec % 60).padStart(2, "0");
    const ratio = focusTimer.remainingSec / (focusTimer.presetMins * 60);

    const tasksHtml = state.dailyTasks
      .map((t) => {
        const subj = DATA.subjects[t.subject] || DATA.subjects.math;
        return `
          <div class="task-item ${t.done ? "done" : ""}">
            <button class="task-check" data-action="toggle-daily" data-id="${t.id}" aria-label="勾选完成">${t.done ? "✓" : ""}</button>
            <div class="task-body">
              <div class="task-title">${escHtml(t.title)}</div>
              <div class="task-meta">
                <span class="tag-pill ${subj.badgeClass}">${subj.icon} ${subj.name}</span>
                <span class="tag-pill neutral">⏱ 约 ${t.mins} 分钟</span>
                <span class="tag-pill purple">${escHtml(t.priority || "每日必做")}</span>
              </div>
            </div>
            <span class="task-reward">+${t.coins} 🪙</span>
            <button class="icon-btn-del" data-action="del-daily" data-id="${t.id}" title="删除任务">✕</button>
          </div>
        `;
      })
      .join("");

    const habitsHtml = DATA.habits
      .map((h) => {
        const isDone = state.habitsDone.includes(h.id);
        return `
          <button class="habit-tile ${isDone ? "done" : ""}" data-action="toggle-habit" data-id="${h.id}">
            <span class="habit-emoji">${h.emoji}</span>
            <span class="habit-name">${h.name}</span>
            <span class="habit-state">${isDone ? "✅ 已打卡" : `+${h.coins} 星币`}</span>
          </button>
        `;
      })
      .join("");

    return `
      <section class="hero-banner">
        <div class="hero-copy">
          <h3>嗨，${escHtml(state.profile.name)}！今天也要能量满满 ✨</h3>
          <p>今日任务已完成 ${done}/${total} 项；遇到错题可直接点「📷 拍错题」定位弱项并做巩固题！</p>
        </div>
        <div class="hero-metrics">
          <div class="hero-metric-box"><strong>${pct}%</strong><span>今日进度</span></div>
          <div class="hero-metric-box"><strong>${state.habitsDone.length}/${DATA.habits.length}</strong><span>微习惯</span></div>
          <div class="hero-metric-box"><strong>${getCountdownDays()}天</strong><span>距期末</span></div>
        </div>
      </section>

      <section class="card focus-card">
        <div id="potion-container">${renderPotionSVG(ratio)}</div>
        <div class="focus-info">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong>🧪 专注能量瓶（番茄学习法）</strong>
            <span class="tag-pill gold">+30 XP · +15 星币</span>
          </div>
          <div class="focus-clock" id="focus-clock">${mm}:${ss}</div>
          <div class="focus-controls">
            ${[15, 20, 25]
              .map(
                (m) =>
                  `<button class="preset-chip ${focusTimer.presetMins === m ? "active" : ""}" data-action="focus-preset" data-mins="${m}">${m} 分钟</button>`
              )
              .join("")}
            <button class="btn-primary sm" data-action="focus-toggle">${focusTimer.running ? "⏸ 暂停专注" : "▶ 开始专注"}</button>
            <button class="btn-soft sm" data-action="focus-reset">↺ 重置</button>
          </div>
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3>📋 今日学习任务清单</h3>
          <button class="btn-primary sm" data-action="open-add-daily">➕ 添加任务</button>
        </div>
        <div class="task-list">
          ${tasksHtml || `<p class="muted-text">今日任务已清空，点右上角添加新任务吧！</p>`}
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3>⚡ 每日 10 分钟微习惯打卡</h3>
          <span class="muted-text">积少成多，考前不慌</span>
        </div>
        <div class="habit-grid">${habitsHtml}</div>
      </section>
    `;
  }

  function viewWeekly() {
    const allWeekly = Object.values(state.weeklyPlan).flat();
    const doneAll = allWeekly.filter((t) => t.done).length;
    const pctAll = allWeekly.length ? Math.round((doneAll / allWeekly.length) * 100) : 0;

    const dayTabs = DAY_LABELS.map((d) => {
      const list = state.weeklyPlan[d.key] || [];
      const doneCnt = list.filter((i) => i.done).length;
      return `
        <button class="day-tab ${state.selectedWeekDay === d.key ? "active" : ""}" data-action="select-day" data-day="${d.key}">
          <span class="d-name">${d.short}</span>
          <span class="d-count">${doneCnt}/${list.length}</span>
        </button>
      `;
    }).join("");

    const activeDayObj = DAY_LABELS.find((d) => d.key === state.selectedWeekDay) || DAY_LABELS[0];
    const dayTasks = state.weeklyPlan[state.selectedWeekDay] || [];

    const dayTasksHtml = dayTasks
      .map((t) => {
        const subj = DATA.subjects[t.subject] || DATA.subjects.math;
        return `
          <div class="task-item ${t.done ? "done" : ""}">
            <button class="task-check" data-action="toggle-weekly" data-id="${t.id}">${t.done ? "✓" : ""}</button>
            <div class="task-body">
              <div class="task-title">${escHtml(t.title)}</div>
              <div class="task-meta">
                <span class="tag-pill ${subj.badgeClass}">${subj.icon} ${subj.name}</span>
              </div>
            </div>
            <button class="icon-btn-del" data-action="del-weekly" data-id="${t.id}" title="删除">✕</button>
          </div>
        `;
      })
      .join("");

    const subjectBars = ["math", "chinese", "english"]
      .map((sk) => {
        const subj = DATA.subjects[sk];
        const items = allWeekly.filter((i) => i.subject === sk);
        const done = items.filter((i) => i.done).length;
        const pct = items.length ? Math.round((done / items.length) * 100) : 0;
        return `
          <div class="subject-bar-row">
            <div class="subject-bar-head">
              <span>${subj.icon} ${subj.name}周计划</span>
              <span>${done}/${items.length} (${pct}%)</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${sk}" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <section class="hero-banner mint">
        <div class="hero-copy">
          <h3>📅 本周学习节奏总览</h3>
          <p>周一至周五稳抓同步难点，周六模拟演练，周日错题清零！</p>
        </div>
        <div class="hero-metrics cols-2">
          <div class="hero-metric-box"><strong>${doneAll}/${allWeekly.length}</strong><span>本周任务</span></div>
          <div class="hero-metric-box"><strong>${pctAll}%</strong><span>周达成率</span></div>
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3>🗓️ 按天安排（${activeDayObj.full}）</h3>
          <button class="btn-primary sm" data-action="open-add-weekly">➕ 给${activeDayObj.short}加任务</button>
        </div>
        <div class="week-day-tabs">${dayTabs}</div>
        <div class="task-list">
          ${dayTasksHtml || `<p class="muted-text">${activeDayObj.full}暂时没有安排，可以补充 1 项复习任务！</p>`}
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3>⚖️ 本周三科均衡度</h3>
          <span class="muted-text">避免偏科，弱项多配 1–2 次专项</span>
        </div>
        <div class="subject-bar-list">${subjectBars}</div>
      </section>
    `;
  }

  function viewFinal() {
    const allKps = DATA.curriculumUnits.flatMap((u) => u.points);
    const masteredCnt = allKps.filter((p) => state.masteredKps.includes(p.id)).length;
    const totalPct = Math.round((masteredCnt / allKps.length) * 100);

    const units = DATA.curriculumUnits.filter(
      (u) => state.finalSubjectFilter === "all" || u.subject === state.finalSubjectFilter
    );

    const unitCards = units
      .map((u) => {
        const subj = DATA.subjects[u.subject];
        const doneInU = u.points.filter((p) => state.masteredKps.includes(p.id)).length;
        const pctU = Math.round((doneInU / u.points.length) * 100);
        const kpsHtml = u.points
          .map((p) => {
            const ok = state.masteredKps.includes(p.id);
            return `
              <div class="kp-item ${ok ? "mastered" : ""}" data-action="toggle-kp" data-id="${p.id}" data-subj="${u.subject}">
                <div class="kp-check">${ok ? "✓" : ""}</div>
                <div class="kp-text">
                  <strong>${escHtml(p.name)}</strong>
                  <span>💡 ${escHtml(p.tip)}</span>
                </div>
              </div>
            `;
          })
          .join("");

        return `
          <div class="unit-card">
            <div class="unit-top">
              <div>
                <span class="tag-pill ${subj.badgeClass}">${subj.icon} ${subj.name}</span>
                <span class="tag-pill gold" style="margin-left:5px;">${u.examWeight}</span>
              </div>
              <strong style="font-size:12.5px;color:var(--indigo-dark);">${doneInU}/${u.points.length} 已掌握</strong>
            </div>
            <div class="unit-title">${escHtml(u.title)}</div>
            <div class="progress-track sm">
              <div class="progress-fill ${u.subject}" style="width:${pctU}%"></div>
            </div>
            <div class="kp-list">${kpsHtml}</div>
          </div>
        `;
      })
      .join("");

    return `
      <section class="hero-banner warm">
        <div class="hero-copy">
          <h3>🎯 五年级期末冲刺 · 还有 ${getCountdownDays()} 天</h3>
          <p>目标日期：${state.profile.examDate} · 逐个点亮核心考点，期末稳拿高分！</p>
        </div>
        <div class="hero-metrics cols-2">
          <div class="hero-metric-box"><strong>${masteredCnt}/${allKps.length}</strong><span>考点掌握</span></div>
          <div class="hero-metric-box"><strong>${totalPct}%</strong><span>总复习度</span></div>
        </div>
      </section>

      <section class="card mobile-companion-card">
        <div class="section-header">
          <h3>🎯 五年级核心能力图谱</h3>
          <span class="tag-pill mint">动态成长</span>
        </div>
        <div class="radar-wrap">${renderRadarSVG()}</div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3>📈 模拟考与单元考成绩曲线</h3>
          <button class="btn-primary sm" data-action="open-add-exam">➕ 录入成绩</button>
        </div>
        <div class="score-chart-wrap">${renderScoreChartSVG()}</div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3>🗺️ 五年级全科核心考点通关清单</h3>
          <div class="subject-tabs">
            ${[
              ["all", "全部"],
              ["math", "📐 数学"],
              ["chinese", "📖 语文"],
              ["english", "🔤 英语"]
            ]
              .map(
                ([k, label]) =>
                  `<button class="subject-pill-btn ${state.finalSubjectFilter === k ? "active" : ""}" data-action="filter-final" data-subj="${k}">${label}</button>`
              )
              .join("")}
          </div>
        </div>
        <div class="grid-2">${unitCards}</div>
      </section>
    `;
  }

  function viewPainPoints() {
    const redCnt = state.mistakes.filter((m) => m.status === "red").length;
    const yellowCnt = state.mistakes.filter((m) => m.status === "yellow").length;
    const greenCnt = state.mistakes.filter((m) => m.status === "green").length;

    const filtered = state.mistakes.filter((m) => {
      const okStatus = state.mistakeStatusFilter === "all" || m.status === state.mistakeStatusFilter;
      const okSubj = state.mistakeSubjectFilter === "all" || m.subject === state.mistakeSubjectFilter;
      return okStatus && okSubj;
    });

    const statusBadge = {
      red: `<span class="tag-pill chinese">🔴 高频痛点</span>`,
      yellow: `<span class="tag-pill gold">🟡 巩固中</span>`,
      green: `<span class="tag-pill english">🟢 已消灭</span>`
    };

    const cardsHtml = filtered
      .map((m) => {
        const subj = DATA.subjects[m.subject] || DATA.subjects.math;
        return `
          <article class="mistake-card status-${m.status}">
            <div class="mistake-head">
              <div class="mistake-tags">
                <span class="tag-pill ${subj.badgeClass}">${subj.icon} ${subj.name}</span>
                ${statusBadge[m.status]}
                <span class="tag-pill neutral">错因：${escHtml(m.reason)}</span>
                <span class="tag-pill purple">错 ${m.wrongCount} 次</span>
              </div>
              <button class="icon-btn-del" data-action="del-mistake" data-id="${m.id}" title="删除错题">✕</button>
            </div>
            <strong style="font-size:15.5px;">${escHtml(m.title)}</strong>
            ${m.photoDataUrl ? `<img class="mistake-thumb" src="${m.photoDataUrl}" alt="错题原图" />` : ""}
            <div class="mistake-q">📝 原题：${escHtml(m.question)}</div>
            <div class="mistake-analysis">
              <div class="analysis-box trap">
                <strong>⚠️ 容易踩的坑（痛点剖析）</strong>
                <span>${escHtml(m.trap)}</span>
              </div>
              <div class="analysis-box fix">
                <strong>✅ 满分破题秘籍</strong>
                <span>${escHtml(m.solution)}</span>
              </div>
            </div>
            <div class="mistake-actions">
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button class="btn-soft sm" data-action="set-mistake-status" data-id="${m.id}" data-status="red">🔴 未掌握</button>
                <button class="btn-soft sm" data-action="set-mistake-status" data-id="${m.id}" data-status="yellow">🟡 巩固中</button>
                <button class="btn-soft sm" data-action="set-mistake-status" data-id="${m.id}" data-status="green">🟢 已消灭</button>
              </div>
              ${
                m.variantQ
                  ? `<button class="btn-primary sm" data-action="open-drill-mistake" data-id="${m.id}">⚔️ 做变式题彻底消灭 (+25 星币)</button>`
                  : ""
              }
            </div>
          </article>
        `;
      })
      .join("");

    return `
      <section class="hero-banner coral">
        <div class="hero-copy">
          <h3>🔥 难点错题本</h3>
          <p>支持拍照析题一键收入，把红色高频错题通过变式训练彻底变成绿色！</p>
        </div>
        <div class="hero-metrics">
          <div class="hero-metric-box"><strong>${redCnt}</strong><span>红色急攻</span></div>
          <div class="hero-metric-box"><strong>${yellowCnt}</strong><span>巩固中</span></div>
          <div class="hero-metric-box"><strong>${greenCnt}</strong><span>已消灭</span></div>
        </div>
      </section>

      <section class="card">
        <div class="section-header" style="flex-direction:column;align-items:stretch;gap:10px;">
          <div class="filter-row">
            ${[
              ["all", "全部"],
              ["red", "🔴 未掌握"],
              ["yellow", "🟡 巩固中"],
              ["green", "🟢 已消灭"]
            ]
              .map(
                ([k, label]) =>
                  `<button class="preset-chip ${state.mistakeStatusFilter === k ? "active" : ""}" data-action="filter-m-status" data-val="${k}">${label}</button>`
              )
              .join("")}
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
            <div class="filter-row">
              ${[
                ["all", "全科"],
                ["math", "数学"],
                ["chinese", "语文"],
                ["english", "英语"]
              ]
                .map(
                  ([k, label]) =>
                    `<button class="preset-chip ${state.mistakeSubjectFilter === k ? "active" : ""}" data-action="filter-m-subj" data-val="${k}">${label}</button>`
                )
                .join("")}
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button class="btn-soft sm" data-action="go-photo-tab">📷 拍照录入</button>
              <button class="btn-primary sm" data-action="open-add-mistake">➕ 手动录入</button>
            </div>
          </div>
        </div>
        <div class="task-list">
          ${cardsHtml || `<p class="muted-text">当前筛选条件下没有错题，真棒！</p>`}
        </div>
      </section>
    `;
  }

  function viewSkills() {
    if (activeQuiz) return viewQuizArena();

    const campsHtml = DATA.skillCamps
      .map((c) => {
        const subj = DATA.subjects[c.subject];
        return `
          <div class="camp-card">
            <div style="display:flex;align-items:center;justify-content:space-between;">
              <div class="camp-icon-box ${c.subject}">${c.icon}</div>
              <span class="tag-pill gold">+${c.rewardXp} XP · +${c.rewardCoins} 星币</span>
            </div>
            <div>
              <span class="tag-pill ${subj.badgeClass}">${subj.icon} ${subj.name}专项</span>
              <h4 style="font-size:16.5px;font-weight:800;margin-top:8px;">${escHtml(c.title)}</h4>
              <p style="font-size:12.5px;color:var(--text-muted);margin-top:4px;">${escHtml(c.desc)}</p>
            </div>
            <div style="display:flex;align-items:center;justify-content:space-between;margin-top:auto;padding-top:6px;">
              <span class="muted-text">共 ${c.questions.length} 道精选提分题</span>
              <button class="btn-primary sm" data-action="start-camp" data-id="${c.id}">🚀 开始闯关</button>
            </div>
          </div>
        `;
      })
      .join("");

    return `
      <section class="hero-banner">
        <div class="hero-copy">
          <h3>🚀 五年级核心技能提升营</h3>
          <p>针对计算准确率、几何转化、阅读答题模板、英语语法四大硬核技能，短时高频特训！</p>
        </div>
        <div class="hero-metrics cols-2">
          <div class="hero-metric-box"><strong>${state.stats.campsDone}</strong><span>已通关</span></div>
          <div class="hero-metric-box"><strong>4大营</strong><span>全科覆盖</span></div>
        </div>
      </section>

      <div class="grid-2">${campsHtml}</div>
    `;
  }

  function viewQuizArena() {
    const camp = DATA.skillCamps.find((c) => c.id === activeQuiz.campId);
    if (!camp) return "";
    const total = camp.questions.length;

    if (activeQuiz.idx >= total) {
      const rate = Math.round((activeQuiz.score / total) * 100);
      return `
        <section class="quiz-arena" style="text-align:center;align-items:center;">
          <div style="font-size:48px;">${rate >= 75 ? "🏆" : "💪"}</div>
          <h3 style="font-size:20px;font-weight:900;">${escHtml(camp.title)} · 闯关完成！</h3>
          <p style="color:var(--text-muted);font-size:14px;">答对 <strong>${activeQuiz.score} / ${total}</strong> 题（正确率 ${rate}%）· 能力图谱已提升！</p>
          <div style="display:flex;gap:10px;margin:6px 0;">
            <span class="tag-pill purple" style="font-size:13.5px;padding:5px 13px;">+${activeQuiz.earnedXp} XP</span>
            <span class="tag-pill gold" style="font-size:13.5px;padding:5px 13px;">+${activeQuiz.earnedCoins} 星光币</span>
          </div>
          <div style="display:flex;gap:10px;margin-top:8px;">
            <button class="btn-soft" data-action="exit-camp">← 返回提升营</button>
            <button class="btn-primary" data-action="start-camp" data-id="${camp.id}">🔁 再挑战一次</button>
          </div>
        </section>
      `;
    }

    const q = camp.questions[activeQuiz.idx];
    const pct = Math.round(((activeQuiz.idx + (activeQuiz.answered ? 1 : 0)) / total) * 100);
    const letters = ["A", "B", "C", "D"];

    const optionsHtml = q.options
      .map((opt, idx) => {
        let cls = "";
        if (activeQuiz.answered) {
          if (idx === q.ans) cls = "correct";
          else if (idx === activeQuiz.selectedOpt) cls = "wrong";
        }
        return `
          <button class="quiz-option ${cls}" data-action="answer-quiz" data-idx="${idx}" ${activeQuiz.answered ? "disabled" : ""}>
            <span class="tag-pill neutral">${letters[idx]}</span>
            <span>${escHtml(opt)}</span>
          </button>
        `;
      })
      .join("");

    return `
      <section class="quiz-arena">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
          <button class="btn-soft sm" data-action="exit-camp">← 退出</button>
          <strong>${camp.icon} ${escHtml(camp.title)} · 第 ${activeQuiz.idx + 1}/${total} 题</strong>
          <span class="tag-pill gold">🔥 连对 ${activeQuiz.combo}</span>
        </div>
        <div class="progress-track">
          <div class="progress-fill xp" style="width:${pct}%"></div>
        </div>
        <div style="font-size:16px;font-weight:800;line-height:1.6;">${escHtml(q.q)}</div>
        <div class="task-list">${optionsHtml}</div>
        ${
          activeQuiz.answered
            ? `
            <div class="quiz-explain">
              <strong>${activeQuiz.selectedOpt === q.ans ? "🎉 回答正确！" : "💡 记住这个关键思路："}</strong>
              <p style="margin-top:4px;">${escHtml(q.explain)}</p>
            </div>
            <div style="display:flex;justify-content:flex-end;">
              <button class="btn-primary" data-action="next-quiz">${activeQuiz.idx + 1 < total ? "下一题 →" : "查看闯关战绩 🏆"}</button>
            </div>
          `
            : ""
        }
      </section>
    `;
  }

  function viewRewards() {
    const outfitsHtml = DATA.shopOutfits
      .map((o) => {
        const owned = state.ownedOutfits.includes(o.id);
        const equipped = state.equippedOutfit === o.id;
        return `
          <div class="shop-item ${owned ? "owned" : ""}">
            <div class="shop-emoji">${o.emoji}</div>
            <strong>${escHtml(o.name)}</strong>
            <small style="color:var(--text-muted);font-size:12px;">${escHtml(o.desc)}</small>
            ${
              equipped
                ? `<span class="tag-pill mint">✨ 穿戴中</span>`
                : owned
                ? `<button class="btn-soft sm" data-action="equip-outfit" data-id="${o.id}">换上这件</button>`
                : `<button class="btn-gold sm" data-action="buy-outfit" data-id="${o.id}">${o.price} 星币解锁</button>`
            }
          </div>
        `;
      })
      .join("");

    const couponsHtml = state.coupons
      .map(
        (c) => `
          <div class="shop-item">
            <div class="shop-emoji">${c.emoji || "🎁"}</div>
            <strong>${escHtml(c.name)}</strong>
            <small style="color:var(--text-muted);font-size:12px;">已兑换 ${c.redeemed || 0} 次</small>
            <button class="btn-primary sm" data-action="redeem-coupon" data-id="${c.id}">${c.cost} 星币兑换</button>
          </div>
        `
      )
      .join("");

    const badgesHtml = DATA.badges
      .map((b) => {
        const unlocked = b.check(state);
        return `
          <div class="badge-tile ${unlocked ? "" : "locked"}">
            <span class="b-icon">${b.icon}</span>
            <strong>${b.name}</strong>
            <small>${b.desc}</small>
            <span class="tag-pill ${unlocked ? "mint" : "neutral"}">${unlocked ? "已点亮" : "未解锁"}</span>
          </div>
        `;
      })
      .join("");

    return `
      <section class="hero-banner warm">
        <div class="hero-copy">
          <h3>🏅 星光小屋 · 积分兑换与成长勋章</h3>
          <p>每一次认真复习和错题巩固都能赚星币！和爸爸妈妈一起约定心愿券吧！</p>
        </div>
        <div class="hero-metrics cols-2">
          <div class="hero-metric-box"><strong>${state.coins}</strong><span>当前星币</span></div>
          <div class="hero-metric-box"><strong>${DATA.badges.filter((b) => b.check(state)).length}/${DATA.badges.length}</strong><span>点亮勋章</span></div>
        </div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3>🦊 星宝装扮衣橱</h3>
          <span class="muted-text">换装后星宝与头像同步变身</span>
        </div>
        <div class="grid-2">${outfitsHtml}</div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3>🎟️ 亲子现实心愿兑换券</h3>
          <button class="btn-primary sm" data-action="open-add-coupon">➕ 新增心愿券</button>
        </div>
        <div class="grid-2">${couponsHtml}</div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3>🎖️ 五年级期末成就勋章墙</h3>
        </div>
        <div class="grid-3">${badgesHtml}</div>
      </section>

      <section class="card">
        <div class="section-header">
          <h3>💾 学习档案备份与管理</h3>
          <span class="muted-text">数据保存在本机，支持导出 JSON 永久保存</span>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn-soft" data-action="export-json">⬇️ 导出档案 (.json)</button>
          <button class="btn-soft" data-action="import-json">⬆️ 导入恢复</button>
          <button class="btn-soft" data-action="reset-demo" style="color:var(--chinese);">🔄 恢复初始演示</button>
        </div>
      </section>
    `;
  }

  // ---- Focus Timer Logic ----
  function startOrPauseFocus() {
    if (focusTimer.running) {
      clearInterval(focusTimer.intervalId);
      focusTimer.running = false;
      renderView();
      return;
    }
    focusTimer.running = true;
    focusTimer.intervalId = setInterval(() => {
      focusTimer.remainingSec -= 1;
      if (focusTimer.remainingSec <= 0) {
        clearInterval(focusTimer.intervalId);
        focusTimer.running = false;
        focusTimer.remainingSec = focusTimer.presetMins * 60;
        state.stats.focusMins += focusTimer.presetMins;
        addRewards(30, 15, "careful", 4);
        playTone("win");
        burstConfetti(32);
        showToast(`🎉 专注 ${focusTimer.presetMins} 分钟达成！+30 XP、+15 星光币！`);
        renderView();
      } else {
        const clockEl = document.getElementById("focus-clock");
        const potionEl = document.getElementById("potion-container");
        if (clockEl) {
          const mm = String(Math.floor(focusTimer.remainingSec / 60)).padStart(2, "0");
          const ss = String(focusTimer.remainingSec % 60).padStart(2, "0");
          clockEl.textContent = `${mm}:${ss}`;
        }
        if (potionEl) {
          potionEl.innerHTML = renderPotionSVG(focusTimer.remainingSec / (focusTimer.presetMins * 60));
        }
      }
    }, 1000);
    renderView();
  }

  // ---- Modals ----
  function openModal(title, bodyHtml, onBind) {
    document.getElementById("modal-title").textContent = title;
    document.getElementById("modal-body").innerHTML = bodyHtml;
    document.getElementById("modal-backdrop").classList.remove("hidden");
    if (onBind) onBind();
  }

  function closeModal() {
    document.getElementById("modal-backdrop").classList.add("hidden");
  }

  function openAndroidInstallModal() {
    openModal(
      "📱 安装到安卓手机指南",
      `
      ${
        deferredInstallPrompt
          ? `<button class="btn-green" id="btn-trigger-pwa-install" style="width:100%;">📲 一键安装「星光五年级」到安卓桌面</button>`
          : ""
      }
      <div class="analysis-box fix">
        <strong>方式 1：安卓浏览器直接「添加到主屏幕」（离线独立 App）</strong>
        <span>在安卓手机 Chrome / Edge / 华为或小米浏览器打开本页面 → 点击右上角菜单 <b>⋮</b> → 选择<b>「添加到主屏幕」/「安装应用」</b>，桌面即出现「星光五年级」图标，全屏运行且支持离线使用与相机拍错题！</span>
      </div>
      <div class="analysis-box" style="background:var(--indigo-soft);border:1px solid #CFD3FF;">
        <strong>方式 2：安装原生 Android .apk 安装包</strong>
        <span>项目目录内已备好完整原生工程 <code>android-apk-project/</code>，支持通过 <b>GitHub Actions 云端一键编译出 APK</b>（无需本机安装 Android Studio）或用 Android Studio 直接构建安装到手机。</span>
      </div>
      <div style="display:flex;justify-content:flex-end;">
        <button class="btn-primary sm" id="m-close-install">我知道了</button>
      </div>
      `,
      () => {
        document.getElementById("m-close-install").onclick = closeModal;
        const pwaBtn = document.getElementById("btn-trigger-pwa-install");
        if (pwaBtn && deferredInstallPrompt) {
          pwaBtn.onclick = async () => {
            deferredInstallPrompt.prompt();
            await deferredInstallPrompt.userChoice;
            deferredInstallPrompt = null;
            closeModal();
          };
        }
      }
    );
  }

  function openSettingsModal() {
    const cfg = getActiveAiConfig();
    const providerOpts = Object.values(DATA.aiProviders)
      .map(
        (p) => `<option value="${p.id}" ${cfg.providerId === p.id ? "selected" : ""}>${escHtml(p.name)}</option>`
      )
      .join("");

    openModal(
      "⚙️ 学生信息与拍照识题引擎设置",
      `
      <div class="form-field">
        <label>孩子昵称</label>
        <input class="form-input" id="set-name" value="${escHtml(state.profile.name)}" />
      </div>
      <div class="form-row">
        <div class="form-field">
          <label>学期目标标题</label>
          <input class="form-input" id="set-term" value="${escHtml(state.profile.term)}" />
        </div>
        <div class="form-field">
          <label>期末考试日期</label>
          <input class="form-input" type="date" id="set-date" value="${escHtml(state.profile.examDate)}" />
        </div>
      </div>

      <hr style="border:none;border-top:1px dashed var(--border-warm);margin:2px 0;" />

      <div class="form-field">
        <label>📷 拍照识题大模型通道（国内直连 / 离线端侧 OCR）</label>
        <select class="form-select" id="set-ai-provider">${providerOpts}</select>
        <small id="set-ai-tip" style="font-size:12px;color:var(--text-muted);">${escHtml(cfg.preset.tip)}</small>
      </div>

      <div id="ai-online-fields" style="display:${cfg.providerId === "offline" ? "none" : "flex"};flex-direction:column;gap:10px;">
        <div class="form-field">
          <label>API Key（仅存在本机，不会上传第三方）</label>
          <input class="form-input" type="password" id="set-ai-key" value="${escHtml(cfg.apiKey)}" placeholder="粘贴对应平台的 API Key" />
        </div>
        <div class="form-row">
          <div class="form-field">
            <label>视觉模型名称</label>
            <input class="form-input" id="set-ai-model" value="${escHtml(cfg.model)}" placeholder="如 glm-4v-flash / qwen-vl-plus" />
          </div>
          <div class="form-field">
            <label>接口地址 (Endpoint)</label>
            <input class="form-input" id="set-ai-url" value="${escHtml(cfg.baseUrl)}" placeholder="https://..." />
          </div>
        </div>
      </div>

      <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:6px;">
        <button class="btn-soft" id="m-cancel">取消</button>
        <button class="btn-primary" id="m-save-settings">保存设置</button>
      </div>
      `,
      () => {
        const provSel = document.getElementById("set-ai-provider");
        const fieldsBox = document.getElementById("ai-online-fields");
        const tipEl = document.getElementById("set-ai-tip");
        const modelEl = document.getElementById("set-ai-model");
        const urlEl = document.getElementById("set-ai-url");

        provSel.addEventListener("change", () => {
          const p = DATA.aiProviders[provSel.value] || DATA.aiProviders.offline;
          tipEl.textContent = p.tip;
          fieldsBox.style.display = p.id === "offline" ? "none" : "flex";
          if (p.id !== "offline") {
            modelEl.value = p.defaultModel;
            urlEl.value = p.baseUrl;
          }
        });

        document.getElementById("m-cancel").onclick = closeModal;
        document.getElementById("m-save-settings").onclick = () => {
          const pickedProv = provSel.value;
          state.profile.name = document.getElementById("set-name").value.trim() || "乐乐同学";
          state.profile.term = document.getElementById("set-term").value.trim() || "五年级 · 期末冲刺";
          state.profile.examDate = document.getElementById("set-date").value || defaultExamDateStr();
          state.profile.aiProvider = pickedProv;
          state.profile.aiApiKey = document.getElementById("set-ai-key").value.trim();
          state.profile.aiModel = modelEl.value.trim();
          state.profile.aiBaseUrl = urlEl.value.trim();
          if (pickedProv === "gemini") state.profile.geminiKey = state.profile.aiApiKey;
          saveState();
          closeModal();
          renderView();
          showToast("✅ 设置已保存！");
        };
      }
    );
  }

  function openAddDailyModal() {
    openModal(
      "➕ 添加今日学习任务",
      `
      <div class="form-field">
        <label>任务内容</label>
        <input class="form-input" id="ad-title" placeholder="例如：数学解方程专项 5 道题" />
      </div>
      <div class="form-row">
        <div class="form-field">
          <label>学科</label>
          <select class="form-select" id="ad-subj">
            <option value="math">📐 数学</option>
            <option value="chinese">📖 语文</option>
            <option value="english">🔤 英语</option>
          </select>
        </div>
        <div class="form-field">
          <label>预计时长（分钟）</label>
          <input class="form-input" id="ad-mins" type="number" value="15" min="5" max="90" />
        </div>
      </div>
      <div class="form-row">
        <div class="form-field">
          <label>标签</label>
          <select class="form-select" id="ad-prio">
            <option value="痛点必刷">痛点必刷</option>
            <option value="期末必考">期末必考</option>
            <option value="基础提分">基础提分</option>
            <option value="技能提升">技能提升</option>
          </select>
        </div>
        <div class="form-field">
          <label>完成奖励星币</label>
          <input class="form-input" id="ad-coins" type="number" value="12" min="5" max="50" />
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn-soft" id="m-cancel">取消</button>
        <button class="btn-primary" id="m-save-daily">加入今日清单</button>
      </div>
      `,
      () => {
        document.getElementById("m-cancel").onclick = closeModal;
        document.getElementById("m-save-daily").onclick = () => {
          const title = document.getElementById("ad-title").value.trim();
          if (!title) return showToast("请先输入任务内容哦！");
          state.dailyTasks.unshift({
            id: "t-" + Date.now(),
            title,
            subject: document.getElementById("ad-subj").value,
            mins: Number(document.getElementById("ad-mins").value) || 15,
            priority: document.getElementById("ad-prio").value,
            coins: Number(document.getElementById("ad-coins").value) || 10,
            xp: 25,
            done: false
          });
          saveState();
          closeModal();
          renderView();
          showToast("✅ 新任务已加入今日学习台！");
        };
      }
    );
  }

  function openAddWeeklyModal() {
    const dayObj = DAY_LABELS.find((d) => d.key === state.selectedWeekDay) || DAY_LABELS[0];
    openModal(
      `➕ 给${dayObj.full}添加计划`,
      `
      <div class="form-field">
        <label>复习内容</label>
        <input class="form-input" id="aw-title" placeholder="例如：语文第六单元古诗默写" />
      </div>
      <div class="form-field">
        <label>学科</label>
        <select class="form-select" id="aw-subj">
          <option value="math">📐 数学</option>
          <option value="chinese">📖 语文</option>
          <option value="english">🔤 英语</option>
        </select>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn-soft" id="m-cancel">取消</button>
        <button class="btn-primary" id="m-save-weekly">保存计划</button>
      </div>
      `,
      () => {
        document.getElementById("m-cancel").onclick = closeModal;
        document.getElementById("m-save-weekly").onclick = () => {
          const title = document.getElementById("aw-title").value.trim();
          if (!title) return showToast("请输入复习内容");
          if (!state.weeklyPlan[state.selectedWeekDay]) state.weeklyPlan[state.selectedWeekDay] = [];
          state.weeklyPlan[state.selectedWeekDay].push({
            id: "w-" + Date.now(),
            title,
            subject: document.getElementById("aw-subj").value,
            done: false
          });
          saveState();
          closeModal();
          renderView();
          showToast("✅ 已添加到每周计划！");
        };
      }
    );
  }

  function openAddExamModal() {
    openModal(
      "📈 录入模拟考 / 单元考成绩",
      `
      <div class="form-field">
        <label>考试名称</label>
        <input class="form-input" id="ae-name" placeholder="例如：期末模拟二" />
      </div>
      <div class="grid-3">
        <div class="form-field"><label>📐 数学</label><input class="form-input" id="ae-math" type="number" value="94" min="0" max="100"/></div>
        <div class="form-field"><label>📖 语文</label><input class="form-input" id="ae-chinese" type="number" value="91" min="0" max="100"/></div>
        <div class="form-field"><label>🔤 英语</label><input class="form-input" id="ae-english" type="number" value="96" min="0" max="100"/></div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn-soft" id="m-cancel">取消</button>
        <button class="btn-primary" id="m-save-exam">保存成绩</button>
      </div>
      `,
      () => {
        document.getElementById("m-cancel").onclick = closeModal;
        document.getElementById("m-save-exam").onclick = () => {
          const name = document.getElementById("ae-name").value.trim() || `模拟考 ${state.mockExams.length + 1}`;
          state.mockExams.push({
            id: "e-" + Date.now(),
            name,
            math: Number(document.getElementById("ae-math").value) || 0,
            chinese: Number(document.getElementById("ae-chinese").value) || 0,
            english: Number(document.getElementById("ae-english").value) || 0
          });
          saveState();
          closeModal();
          renderView();
          showToast("📈 成绩已录入成长曲线！");
        };
      }
    );
  }

  function openAddMistakeModal() {
    openModal(
      "➕ 手动录入新错题",
      `
      <div class="form-row">
        <div class="form-field">
          <label>学科</label>
          <select class="form-select" id="am-subj">
            <option value="math">📐 数学</option>
            <option value="chinese">📖 语文</option>
            <option value="english">🔤 英语</option>
          </select>
        </div>
        <div class="form-field">
          <label>错因类型</label>
          <select class="form-select" id="am-reason">
            <option value="计算粗心">计算粗心</option>
            <option value="审题遗漏+公式漏步">审题遗漏+公式漏步</option>
            <option value="概念与思维卡点">概念与思维卡点</option>
            <option value="答题不规范">答题不规范</option>
            <option value="语法痛点">语法痛点</option>
          </select>
        </div>
      </div>
      <div class="form-field">
        <label>痛点标题</label>
        <input class="form-input" id="am-title" placeholder="例如：小数除法商中间漏写 0" />
      </div>
      <div class="form-field">
        <label>原题内容</label>
        <textarea class="form-textarea" rows="2" id="am-q" placeholder="抄写或粘贴错题题干"></textarea>
      </div>
      <div class="form-field">
        <label>⚠️ 当时踩了什么坑？</label>
        <input class="form-input" id="am-trap" placeholder="例如：不够商 1 时忘记在商里补 0 占位" />
      </div>
      <div class="form-field">
        <label>✅ 正确解法与防坑口诀</label>
        <textarea class="form-textarea" rows="2" id="am-sol" placeholder="写清规范步骤和自查提醒"></textarea>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn-soft" id="m-cancel">取消</button>
        <button class="btn-primary" id="m-save-mistake">存入错题本</button>
      </div>
      `,
      () => {
        document.getElementById("m-cancel").onclick = closeModal;
        document.getElementById("m-save-mistake").onclick = () => {
          const title = document.getElementById("am-title").value.trim();
          const q = document.getElementById("am-q").value.trim();
          if (!title || !q) return showToast("请填写痛点标题和原题内容");
          state.mistakes.unshift({
            id: "m-" + Date.now(),
            subject: document.getElementById("am-subj").value,
            reason: document.getElementById("am-reason").value,
            title,
            question: q,
            trap: document.getElementById("am-trap").value.trim() || "审题或步骤不够仔细",
            solution: document.getElementById("am-sol").value.trim() || "按规范步骤重做并口头检验",
            status: "red",
            wrongCount: 1
          });
          saveState();
          closeModal();
          renderView();
          showToast("🔥 已存入难点错题本！");
        };
      }
    );
  }

  function openDrillMistakeModal(mistakeId) {
    const m = state.mistakes.find((x) => x.id === mistakeId);
    if (!m || !m.variantQ) return;
    const letters = ["A", "B", "C", "D"];
    openModal(
      "⚔️ 痛点变式攻坚战",
      `
      <div class="analysis-box trap">
        <strong>🔍 先复盘防坑口诀：</strong>
        <span>${escHtml(m.solution)}</span>
      </div>
      <div style="font-size:15px;font-weight:800;">${escHtml(m.variantQ)}</div>
      <div class="task-list" id="drill-opts">
        ${m.variantOptions
          .map(
            (opt, idx) =>
              `<button class="quiz-option" data-didx="${idx}"><span class="tag-pill neutral">${letters[idx]}</span><span>${escHtml(opt)}</span></button>`
          )
          .join("")}
      </div>
      <div id="drill-feedback"></div>
      `,
      () => {
        document.querySelectorAll("#drill-opts .quiz-option").forEach((btn) => {
          btn.onclick = () => {
            const picked = Number(btn.dataset.didx);
            const fb = document.getElementById("drill-feedback");
            if (picked === m.variantAns) {
              btn.classList.add("correct");
              document.querySelectorAll("#drill-opts .quiz-option").forEach((b) => (b.disabled = true));
              m.status = "green";
              addRewards(40, 25, m.subject === "math" ? "logic" : m.subject === "english" ? "english" : "reading", 6);
              playTone("win");
              burstConfetti(30);
              fb.innerHTML = `
                <div class="quiz-explain">
                  <strong>🎉 太棒了！这道痛点已标记为「🟢 已消灭」！</strong>
                  <p style="margin-top:4px;">${escHtml(m.variantHint)}</p>
                  <div style="margin-top:10px;text-align:right;">
                    <button class="btn-green sm" id="drill-done-btn">收下 +40 XP 与 +25 星币</button>
                  </div>
                </div>
              `;
              document.getElementById("drill-done-btn").onclick = () => {
                closeModal();
                renderView();
              };
            } else {
              btn.classList.add("wrong");
              playTone("error");
              fb.innerHTML = `<div class="analysis-box trap"><strong>💡 再想一想：</strong><span>${escHtml(m.variantHint)}</span></div>`;
            }
          };
        });
      }
    );
  }

  function openAddCouponModal() {
    openModal(
      "🎟️ 添加亲子现实奖励券",
      `
      <div class="form-field">
        <label>奖励内容</label>
        <input class="form-input" id="ac-name" placeholder="例如：周末去吃最爱的冰淇淋 / 公园骑车 1 小时" />
      </div>
      <div class="form-row">
        <div class="form-field">
          <label>所需星光币</label>
          <input class="form-input" id="ac-cost" type="number" value="90" min="10" max="500" />
        </div>
        <div class="form-field">
          <label>图标 Emoji</label>
          <input class="form-input" id="ac-emoji" value="🍦" />
        </div>
      </div>
      <div style="display:flex;justify-content:flex-end;gap:8px;">
        <button class="btn-soft" id="m-cancel">取消</button>
        <button class="btn-primary" id="m-save-coupon">上架奖励券</button>
      </div>
      `,
      () => {
        document.getElementById("m-cancel").onclick = closeModal;
        document.getElementById("m-save-coupon").onclick = () => {
          const name = document.getElementById("ac-name").value.trim();
          if (!name) return showToast("请输入奖励内容");
          state.coupons.push({
            id: "cp-" + Date.now(),
            name,
            cost: Number(document.getElementById("ac-cost").value) || 80,
            emoji: document.getElementById("ac-emoji").value.trim() || "🎁",
            redeemed: 0
          });
          saveState();
          closeModal();
          renderView();
          showToast("🎟️ 新心愿券已上架！");
        };
      }
    );
  }

  // ---- Bind Dynamic Stage Events ----
  function bindStageEvents() {
    const stage = document.getElementById("stage-content");

    // Photo inputs & controls if on photo tab
    const camInput = document.getElementById("input-camera-photo");
    const galInput = document.getElementById("input-gallery-photo");
    const handleFilePick = async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        photoDraft.imageDataUrl = await compressImageFile(file, 960);
        photoDraft.ocrText = "";
        photoDraft.result = null;
        if (hasAndroidNativeOcr()) {
          photoDraft.ocrRunning = true;
          renderView();
          try {
            const recognized = (await runAndroidNativeOcr(photoDraft.imageDataUrl)).trim();
            photoDraft.ocrRunning = false;
            if (recognized) {
              photoDraft.ocrText = recognized;
              photoDraft.noteText = recognized.replace(/\s+/g, " ").slice(0, 140);
              const inferred = inferSubjectFromText(recognized);
              if (inferred) photoDraft.subject = inferred;
              showToast("📱 端侧离线 OCR 识字完成！可直接点击「开始分析弱项」！");
            } else {
              showToast("📸 照片已就绪！点击「开始分析弱项」即可诊断！");
            }
          } catch {
            photoDraft.ocrRunning = false;
            showToast("📸 照片已就绪！点击「开始分析弱项」即可诊断！");
          }
          renderView();
        } else {
          renderView();
          showToast("📸 错题照片已就绪！点击「开始分析弱项」即可诊断！");
        }
      } catch {
        showToast("读取照片失败，请重试");
      }
    };
    if (camInput) camInput.addEventListener("change", handleFilePick);
    if (galInput) galInput.addEventListener("change", handleFilePick);

    const subjSel = document.getElementById("photo-subject-select");
    if (subjSel) {
      subjSel.addEventListener("change", (e) => {
        photoDraft.subject = e.target.value;
      });
    }
    const noteInp = document.getElementById("photo-note-input");
    if (noteInp) {
      noteInp.addEventListener("input", (e) => {
        photoDraft.noteText = e.target.value;
      });
    }

    stage.querySelectorAll("[data-action]").forEach((el) => {
      el.addEventListener("click", () => {
        const act = el.dataset.action;

        // Photo Analyzer actions
        if (act === "trigger-camera") {
          document.getElementById("input-camera-photo")?.click();
        } else if (act === "trigger-gallery") {
          document.getElementById("input-gallery-photo")?.click();
        } else if (act === "clear-photo-image") {
          photoDraft.imageDataUrl = "";
          photoDraft.ocrText = "";
          photoDraft.result = null;
          renderView();
        } else if (act === "clear-photo-draft") {
          photoDraft = { imageDataUrl: "", subject: photoDraft.subject, noteText: "", ocrText: "", ocrRunning: false, analyzing: false, result: null, errorMsg: "" };
          renderView();
        } else if (act === "manual-native-ocr") {
          if (!photoDraft.imageDataUrl || !hasAndroidNativeOcr()) return;
          photoDraft.ocrRunning = true;
          renderView();
          runAndroidNativeOcr(photoDraft.imageDataUrl)
            .then((txt) => {
              photoDraft.ocrRunning = false;
              const clean = txt.trim();
              if (clean) {
                photoDraft.ocrText = clean;
                photoDraft.noteText = clean.replace(/\s+/g, " ").slice(0, 140);
                const inferred = inferSubjectFromText(clean);
                if (inferred) photoDraft.subject = inferred;
                showToast("📱 端侧离线 OCR 识别成功！");
              } else {
                showToast("未识别到清晰文字，建议对准题目再拍一张");
              }
              renderView();
            })
            .catch(() => {
              photoDraft.ocrRunning = false;
              showToast("离线识字失败，可手动补充关键词");
              renderView();
            });
        } else if (act === "load-sample-photo") {
          const sp = DATA.samplePhotos.find((x) => x.id === el.dataset.id);
          if (!sp) return;
          photoDraft.imageDataUrl = buildSamplePaperDataUrl(sp);
          photoDraft.subject = sp.subject;
          photoDraft.noteText = sp.hintText;
          photoDraft.result = null;
          runPhotoMistakeAnalysis();
        } else if (act === "run-photo-analysis") {
          runPhotoMistakeAnalysis();
        } else if (act === "open-settings-ai") {
          openSettingsModal();
        } else if (act === "switch-photo-profile") {
          const p = DATA.weaknessProfiles.find((x) => x.id === el.dataset.pid);
          if (!p || !photoDraft.result) return;
          photoDraft.result.profileId = p.id;
          photoDraft.result.profileName = p.name;
          photoDraft.result.weakSkillKey = p.weakSkillKey;
          photoDraft.result.weakDimension = p.weakDimension;
          photoDraft.result.severity = p.severity;
          photoDraft.result.reason = p.reason;
          photoDraft.result.rootCause = p.rootCause;
          photoDraft.result.mnemonic = p.mnemonic;
          photoDraft.result.drills = JSON.parse(JSON.stringify(p.drills));
          photoDraft.result.drillAnswers = {};
          photoDraft.result.rewarded = false;
          renderView();
          showToast(`已切换弱项考点：${p.name}`);
        } else if (act === "answer-photo-drill") {
          const r = photoDraft.result;
          if (!r) return;
          const dIdx = Number(el.dataset.didx);
          const oIdx = Number(el.dataset.oidx);
          const drill = r.drills[dIdx];
          if (!drill) return;
          const correct = oIdx === drill.ans;
          r.drillAnswers[dIdx] = { picked: oIdx, correct };
          playTone(correct ? "ok" : "error");

          const solvedCnt = Object.values(r.drillAnswers).filter((a) => a.correct).length;
          if (solvedCnt === r.drills.length && !r.rewarded) {
            r.rewarded = true;
            addRewards(50, 30, r.weakSkillKey, 8);
            playTone("win");
            burstConfetti(36);
            showToast(`🏆 弱项巩固全部过关！+${50} XP、+${30} 星币！`);
          }
          renderView();
        } else if (act === "save-photo-to-mistakes") {
          const r = photoDraft.result;
          if (!r || r.savedToMistakes) return;
          const firstDrill = r.drills[1] || r.drills[0];
          state.mistakes.unshift({
            id: "m-photo-" + Date.now(),
            subject: r.subject,
            title: `【拍照诊题】${r.profileName}`,
            question: r.questionSummary,
            reason: r.reason,
            trap: r.rootCause,
            solution: r.mnemonic,
            photoDataUrl: r.imageDataUrl,
            variantQ: firstDrill ? `【举一反三】${firstDrill.q}` : "",
            variantOptions: firstDrill ? firstDrill.options : [],
            variantAns: firstDrill ? firstDrill.ans : 0,
            variantHint: firstDrill ? firstDrill.explain : "",
            status: r.rewarded ? "green" : "red",
            wrongCount: 1
          });
          r.savedToMistakes = true;
          saveState();
          playTone("ok");
          showToast("📥 已连同错题照片存入「难点错题本」！");
          renderView();
        } else if (act === "open-photo-history") {
          const item = (state.photoHistory || []).find((x) => x.id === el.dataset.id);
          if (!item || !item.resultSnapshot) return;
          photoDraft.imageDataUrl = item.imageDataUrl || "";
          photoDraft.subject = item.subject;
          photoDraft.noteText = item.questionSummary || "";
          photoDraft.result = JSON.parse(JSON.stringify(item.resultSnapshot));
          renderView();
          window.scrollTo({ top: 0, behavior: "smooth" });
        } else if (act === "go-photo-tab") {
          state.activeTab = "photo";
          saveState();
          renderView();
        }

        // Daily / Weekly / Final / PainPoints / Skills / Rewards
        else if (act === "toggle-daily") {
          const t = state.dailyTasks.find((x) => x.id === el.dataset.id);
          if (!t) return;
          t.done = !t.done;
          if (t.done) {
            state.stats.tasksDone += 1;
            const sk = t.subject === "math" ? "calc" : t.subject === "english" ? "english" : "vocab";
            addRewards(t.xp || 25, t.coins || 10, sk, 3);
            playTone("win");
            burstConfetti(18);
            showToast(`🌟 任务完成！+${t.xp || 25} XP，+${t.coins || 10} 星光币！`);
          } else {
            saveState();
          }
          renderView();
        } else if (act === "del-daily") {
          state.dailyTasks = state.dailyTasks.filter((x) => x.id !== el.dataset.id);
          saveState();
          renderView();
        } else if (act === "open-add-daily") {
          openAddDailyModal();
        } else if (act === "toggle-habit") {
          const h = DATA.habits.find((x) => x.id === el.dataset.id);
          if (!h) return;
          if (state.habitsDone.includes(h.id)) {
            state.habitsDone = state.habitsDone.filter((id) => id !== h.id);
            saveState();
          } else {
            state.habitsDone.push(h.id);
            addRewards(h.xp, h.coins, "careful", 2);
            playTone("ok");
            showToast(`✅ 习惯「${h.name}」打卡成功！+${h.coins} 星币`);
          }
          renderView();
        } else if (act === "focus-preset") {
          if (focusTimer.running) {
            clearInterval(focusTimer.intervalId);
            focusTimer.running = false;
          }
          focusTimer.presetMins = Number(el.dataset.mins);
          focusTimer.remainingSec = focusTimer.presetMins * 60;
          renderView();
        } else if (act === "focus-toggle") {
          startOrPauseFocus();
        } else if (act === "focus-reset") {
          if (focusTimer.running) {
            clearInterval(focusTimer.intervalId);
            focusTimer.running = false;
          }
          focusTimer.remainingSec = focusTimer.presetMins * 60;
          renderView();
        } else if (act === "select-day") {
          state.selectedWeekDay = el.dataset.day;
          saveState();
          renderView();
        } else if (act === "open-add-weekly") {
          openAddWeeklyModal();
        } else if (act === "toggle-weekly") {
          const list = state.weeklyPlan[state.selectedWeekDay] || [];
          const item = list.find((x) => x.id === el.dataset.id);
          if (!item) return;
          item.done = !item.done;
          if (item.done) {
            state.stats.tasksDone += 1;
            if (!state.stats.weekDaysDone.includes(state.selectedWeekDay)) {
              state.stats.weekDaysDone.push(state.selectedWeekDay);
            }
            addRewards(20, 10, item.subject === "math" ? "calc" : item.subject === "english" ? "english" : "reading", 2);
            playTone("ok");
            showToast("📅 周计划完成一项！+10 星光币");
          } else {
            saveState();
          }
          renderView();
        } else if (act === "del-weekly") {
          state.weeklyPlan[state.selectedWeekDay] = (state.weeklyPlan[state.selectedWeekDay] || []).filter(
            (x) => x.id !== el.dataset.id
          );
          saveState();
          renderView();
        } else if (act === "filter-final") {
          state.finalSubjectFilter = el.dataset.subj;
          renderView();
        } else if (act === "toggle-kp") {
          const id = el.dataset.id;
          const subj = el.dataset.subj;
          if (state.masteredKps.includes(id)) {
            state.masteredKps = state.masteredKps.filter((x) => x !== id);
            saveState();
          } else {
            state.masteredKps.push(id);
            const sk = subj === "math" ? "logic" : subj === "english" ? "english" : "vocab";
            addRewards(25, 10, sk, 3);
            playTone("ok");
            showToast("🎯 又掌握一个期末核心考点！+25 XP");
          }
          renderView();
        } else if (act === "open-add-exam") {
          openAddExamModal();
        } else if (act === "filter-m-status") {
          state.mistakeStatusFilter = el.dataset.val;
          renderView();
        } else if (act === "filter-m-subj") {
          state.mistakeSubjectFilter = el.dataset.val;
          renderView();
        } else if (act === "open-add-mistake") {
          openAddMistakeModal();
        } else if (act === "del-mistake") {
          state.mistakes = state.mistakes.filter((x) => x.id !== el.dataset.id);
          saveState();
          renderView();
        } else if (act === "set-mistake-status") {
          const m = state.mistakes.find((x) => x.id === el.dataset.id);
          if (!m) return;
          m.status = el.dataset.status;
          if (m.status === "green") {
            addRewards(20, 12, "careful", 3);
            playTone("win");
            showToast("🟢 恭喜消灭 1 道高频错题！");
          } else {
            saveState();
          }
          renderView();
        } else if (act === "open-drill-mistake") {
          openDrillMistakeModal(el.dataset.id);
        } else if (act === "start-camp") {
          activeQuiz = { campId: el.dataset.id, idx: 0, score: 0, combo: 0, answered: false, selectedOpt: -1, earnedXp: 0, earnedCoins: 0 };
          renderView();
        } else if (act === "exit-camp") {
          activeQuiz = null;
          renderView();
        } else if (act === "answer-quiz") {
          if (!activeQuiz || activeQuiz.answered) return;
          const camp = DATA.skillCamps.find((c) => c.id === activeQuiz.campId);
          const q = camp.questions[activeQuiz.idx];
          const picked = Number(el.dataset.idx);
          activeQuiz.answered = true;
          activeQuiz.selectedOpt = picked;
          if (picked === q.ans) {
            activeQuiz.score += 1;
            activeQuiz.combo += 1;
            playTone("ok");
          } else {
            activeQuiz.combo = 0;
            playTone("error");
          }
          renderView();
        } else if (act === "next-quiz") {
          if (!activeQuiz) return;
          const camp = DATA.skillCamps.find((c) => c.id === activeQuiz.campId);
          activeQuiz.idx += 1;
          activeQuiz.answered = false;
          activeQuiz.selectedOpt = -1;
          if (activeQuiz.idx >= camp.questions.length) {
            const ratio = activeQuiz.score / camp.questions.length;
            activeQuiz.earnedXp = Math.max(15, Math.round(camp.rewardXp * ratio));
            activeQuiz.earnedCoins = Math.max(8, Math.round(camp.rewardCoins * ratio));
            state.stats.campsDone += 1;
            addRewards(activeQuiz.earnedXp, activeQuiz.earnedCoins, camp.skillKey, Math.max(3, activeQuiz.score * 2));
            playTone("win");
            burstConfetti(36);
          }
          renderView();
        } else if (act === "buy-outfit") {
          const o = DATA.shopOutfits.find((x) => x.id === el.dataset.id);
          if (!o) return;
          if (state.coins < o.price) return showToast(`还需要 ${o.price - state.coins} 枚星光币才能解锁哦！`);
          state.coins -= o.price;
          state.ownedOutfits.push(o.id);
          state.equippedOutfit = o.id;
          saveState();
          playTone("win");
          burstConfetti(22);
          showToast(`✨ 成功解锁并换上「${o.name}」！`);
          renderView();
        } else if (act === "equip-outfit") {
          state.equippedOutfit = el.dataset.id;
          saveState();
          playTone("ok");
          showToast("🦊 星宝新造型换装完成！");
          renderView();
        } else if (act === "redeem-coupon") {
          const c = state.coupons.find((x) => x.id === el.dataset.id);
          if (!c) return;
          if (state.coins < c.cost) return showToast(`星币还差 ${c.cost - state.coins} 枚，快去完成任务赚星币吧！`);
          state.coins -= c.cost;
          c.redeemed = (c.redeemed || 0) + 1;
          saveState();
          playTone("win");
          burstConfetti(30);
          showToast(`🎉 已兑换「${c.name}」！快拿给爸爸妈妈兑现吧！`);
          renderView();
        } else if (act === "open-add-coupon") {
          openAddCouponModal();
        } else if (act === "export-json") {
          const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = `五年级学习档案_${new Date().toISOString().slice(0, 10)}.json`;
          a.click();
          URL.revokeObjectURL(url);
          showToast("💾 学习档案已导出！");
        } else if (act === "import-json") {
          const inp = document.createElement("input");
          inp.type = "file";
          inp.accept = ".json";
          inp.onchange = () => {
            const file = inp.files[0];
            if (!file) return;
            const reader = new FileReader();
            reader.onload = () => {
              try {
                const imported = JSON.parse(reader.result);
                state = Object.assign(createDefaultState(), imported);
                saveState();
                renderView();
                showToast("✅ 学习档案已成功恢复！");
              } catch {
                showToast("❌ 文件格式不正确");
              }
            };
            reader.readAsText(file);
          };
          inp.click();
        } else if (act === "reset-demo") {
          state = createDefaultState();
          activeQuiz = null;
          photoDraft = { imageDataUrl: "", subject: "math", noteText: "", analyzing: false, result: null, errorMsg: "" };
          saveState();
          renderView();
          showToast("🔄 已恢复为初始演示数据");
        }
      });
    });
  }

  // ---- Mobile Left Sidebar Drawer Toggle & Left-Edge Swipe ----
  function openMobileSidebar() {
    document.getElementById("sidebar")?.classList.add("expanded");
    document.getElementById("sidebar-scrim")?.classList.remove("hidden");
  }

  function closeMobileSidebar() {
    document.getElementById("sidebar")?.classList.remove("expanded");
    document.getElementById("sidebar-scrim")?.classList.add("hidden");
  }

  // ---- Init ----
  function init() {
    // Register Offline PWA Service Worker
    if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost" || location.hostname === "127.0.0.1")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }

    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
    });

    const openBtn = document.getElementById("btn-open-drawer");
    const closeBtn = document.getElementById("btn-close-drawer");
    const scrim = document.getElementById("sidebar-scrim");
    if (openBtn) openBtn.addEventListener("click", openMobileSidebar);
    if (closeBtn) closeBtn.addEventListener("click", closeMobileSidebar);
    if (scrim) scrim.addEventListener("click", closeMobileSidebar);

    // Swipe right from left edge to open left functional sidebar on Android phone
    let touchStartX = 0;
    let touchStartY = 0;
    document.addEventListener("touchstart", (e) => {
      if (!e.touches || !e.touches.length) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    }, { passive: true });
    document.addEventListener("touchend", (e) => {
      if (!e.changedTouches || !e.changedTouches.length) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = Math.abs(e.changedTouches[0].clientY - touchStartY);
      if (touchStartX < 36 && dx > 56 && dy < 45) openMobileSidebar();
      if (dx < -60 && dy < 45 && document.getElementById("sidebar")?.classList.contains("expanded")) closeMobileSidebar();
    }, { passive: true });

    document.querySelectorAll(".nav-item, .mb-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeQuiz = null;
        state.activeTab = btn.dataset.tab;
        saveState();
        closeMobileSidebar();
        renderView();
        window.scrollTo(0, 0);
        document.documentElement.scrollTop = 0;
        document.body.scrollTop = 0;
      });
    });

    const installBtn = document.getElementById("btn-install-guide");
    if (installBtn) {
      installBtn.addEventListener("click", () => {
        closeMobileSidebar();
        openAndroidInstallModal();
      });
    }

    document.getElementById("btn-sound-toggle").addEventListener("click", () => {
      state.soundOn = !state.soundOn;
      saveState();
      syncChrome();
      showToast(state.soundOn ? "🔊 已开启奖励音效" : "🔇 已切换为静音模式");
    });

    document.getElementById("btn-settings").addEventListener("click", () => {
      closeMobileSidebar();
      openSettingsModal();
    });
    document.getElementById("pill-countdown")?.addEventListener("click", openSettingsModal);
    document.getElementById("m-pill-countdown")?.addEventListener("click", openSettingsModal);
    document.getElementById("pill-coins")?.addEventListener("click", () => {
      state.activeTab = "rewards";
      renderView();
    });
    document.getElementById("m-pill-coins")?.addEventListener("click", () => {
      state.activeTab = "rewards";
      renderView();
    });

    document.getElementById("btn-cheer").addEventListener("click", () => {
      const msg = DATA.encouragements[Math.floor(Math.random() * DATA.encouragements.length)];
      document.getElementById("mascot-speech").textContent = msg;
      playTone("ok");
    });

    document.getElementById("btn-quick-photo").addEventListener("click", () => {
      state.activeTab = "photo";
      saveState();
      renderView();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });

    document.getElementById("modal-close").addEventListener("click", closeModal);
    document.getElementById("modal-backdrop").addEventListener("click", (e) => {
      if (e.target.id === "modal-backdrop") closeModal();
    });

    // Android hardware back button hook (called from native MainActivity.kt if wrapped in APK)
    window.__handleAndroidBack = function () {
      const modal = document.getElementById("modal-backdrop");
      if (modal && !modal.classList.contains("hidden")) {
        closeModal();
        return true;
      }
      const sb = document.getElementById("sidebar");
      if (sb && sb.classList.contains("expanded")) {
        closeMobileSidebar();
        return true;
      }
      if (activeQuiz) {
        activeQuiz = null;
        renderView();
        return true;
      }
      if (state.activeTab !== "daily") {
        state.activeTab = "daily";
        renderView();
        return true;
      }
      return false;
    };

    renderView();
  }

  document.addEventListener("DOMContentLoaded", init);
})();
