const path = require("path");
const express = require("express");
require("dotenv").config();

const app = express();
const port = Number(process.env.PORT || 3000);

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));

const sampleFeedback = [
  { id: "U001", source: "App内反馈", userStage: "新用户", feedback: "刚注册后不知道第一步该做什么，页面上按钮很多，有点迷茫。", scenario: "新手引导", submittedAt: "2026-06-18 09:20" },
  { id: "U002", source: "社群反馈", userStage: "活跃用户", feedback: "活动规则写得太复杂了，看了半天才知道怎么参与，希望能简单一点。", scenario: "活动参与", submittedAt: "2026-06-18 09:45" },
  { id: "U003", source: "客服记录", userStage: "付费用户", feedback: "购买会员后权益入口不明显，我找了好久才找到专属内容。", scenario: "会员权益", submittedAt: "2026-06-18 10:10" },
  { id: "U004", source: "问卷反馈", userStage: "流失风险用户", feedback: "最近推送太频繁了，而且内容和我兴趣不太相关，所以想关掉通知。", scenario: "消息推送", submittedAt: "2026-06-18 10:35" },
  { id: "U005", source: "活动评论", userStage: "新用户", feedback: "新人任务奖励挺好，但是完成路径有点长，中途不知道还差几步。", scenario: "新人任务", submittedAt: "2026-06-18 11:00" },
  { id: "U006", source: "App内反馈", userStage: "活跃用户", feedback: "搜索结果经常不准，输入关键词后出来很多无关内容。", scenario: "搜索体验", submittedAt: "2026-06-18 11:25" },
  { id: "U007", source: "社群反馈", userStage: "付费用户", feedback: "希望会员能有更清楚的成长等级和专属福利，现在感觉付费感知不强。", scenario: "会员运营", submittedAt: "2026-06-18 13:10" },
  { id: "U008", source: "客服记录", userStage: "沉默用户", feedback: "之前参加过活动，后来没有再收到相关提醒，就慢慢不用了。", scenario: "用户召回", submittedAt: "2026-06-18 13:42" },
  { id: "U009", source: "问卷反馈", userStage: "活跃用户", feedback: "内容标签不够细，我想看效率工具相关内容，但推荐里经常混入娱乐内容。", scenario: "内容推荐", submittedAt: "2026-06-18 14:05" },
  { id: "U010", source: "活动评论", userStage: "新用户", feedback: "活动海报挺吸引人，但点进去后不知道奖品什么时候发放。", scenario: "活动转化", submittedAt: "2026-06-18 14:31" },
  { id: "U011", source: "App内反馈", userStage: "流失风险用户", feedback: "页面加载有时候比较慢，等太久就直接退出了。", scenario: "性能体验", submittedAt: "2026-06-18 15:10" },
  { id: "U012", source: "社群反馈", userStage: "活跃用户", feedback: "如果能把我的收藏内容自动整理成专题就好了，后续查找会方便很多。", scenario: "内容管理", submittedAt: "2026-06-18 15:48" },
  { id: "U013", source: "客服记录", userStage: "付费用户", feedback: "会员到期提醒只提前一天，来不及考虑是否续费，希望提前一些。", scenario: "会员续费", submittedAt: "2026-06-18 16:12" },
  { id: "U014", source: "问卷反馈", userStage: "沉默用户", feedback: "不是不想用，而是不知道这个产品最近有什么新功能。", scenario: "功能触达", submittedAt: "2026-06-18 16:30" },
  { id: "U015", source: "活动评论", userStage: "新用户", feedback: "邀请好友奖励不错，但不知道邀请成功后在哪里看进度。", scenario: "裂变活动", submittedAt: "2026-06-18 17:02" }
];

function hasFeishuConfig() {
  return Boolean(process.env.FEISHU_APP_ID && process.env.FEISHU_APP_SECRET && process.env.FEISHU_APP_TOKEN && process.env.FEISHU_TABLE_ID);
}

function hasAiConfig() {
  return Boolean(process.env.AI_API_KEY && process.env.AI_BASE_URL && process.env.AI_MODEL);
}

function valueOf(fields, names, fallback = "") {
  for (const name of names) {
    if (fields[name] !== undefined && fields[name] !== null && fields[name] !== "") {
      return normalizeField(fields[name]);
    }
  }
  return fallback;
}

function normalizeField(value) {
  if (Array.isArray(value)) {
    return value.map(normalizeField).filter(Boolean).join("、");
  }
  if (typeof value === "object" && value !== null) {
    if (value.text) return String(value.text);
    if (value.name) return String(value.name);
    if (value.value) return normalizeField(value.value);
    if (value.link) return String(value.link);
    return Object.values(value).map(normalizeField).filter(Boolean).join("、");
  }
  return String(value);
}

async function getTenantAccessToken() {
  const response = await fetch("https://open.feishu.cn/open-apis/auth/v3/tenant_access_token/internal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      app_id: process.env.FEISHU_APP_ID,
      app_secret: process.env.FEISHU_APP_SECRET
    })
  });
  const data = await response.json();
  if (!response.ok || data.code !== 0) {
    throw new Error(data.msg || "获取飞书 tenant_access_token 失败");
  }
  return data.tenant_access_token;
}

async function fetchFeishuRecords() {
  const token = await getTenantAccessToken();
  const url = new URL(`https://open.feishu.cn/open-apis/bitable/v1/apps/${process.env.FEISHU_APP_TOKEN}/tables/${process.env.FEISHU_TABLE_ID}/records`);
  url.searchParams.set("page_size", "100");

  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${token}` }
  });
  const data = await response.json();
  if (!response.ok || data.code !== 0) {
    throw new Error(data.msg || "读取飞书多维表格失败");
  }

  return (data.data.items || []).map((record, index) => {
    const fields = record.fields || {};
    return {
      id: valueOf(fields, ["反馈ID", "ID", "id"], `F${String(index + 1).padStart(3, "0")}`),
      source: valueOf(fields, ["反馈来源", "来源", "source"], "飞书表格"),
      userStage: valueOf(fields, ["用户阶段", "用户分层", "user_stage", "userStage"], "未分层"),
      feedback: valueOf(fields, ["反馈内容", "原始反馈", "feedback", "content"], ""),
      scenario: valueOf(fields, ["发生场景", "问题场景", "场景", "scenario"], "未标注场景"),
      submittedAt: valueOf(fields, ["提交时间", "时间", "submitted_at", "createdAt"], "")
    };
  }).filter(item => item.feedback);
}

function ruleAnalyze(item) {
  const text = `${item.feedback || ""}${item.scenario || ""}`;

  if (text.includes("注册") || text.includes("第一步") || text.includes("新手")) {
    return result(item, "新手引导", "P1", "负面", "产品", "新用户注册后缺少明确的首步引导。", "优化首屏任务路径，增加新手引导卡片和默认推荐动作。", "rule");
  }
  if (text.includes("规则") || text.includes("奖品") || text.includes("邀请") || text.includes("活动")) {
    return result(item, "活动转化", "P2", "中性", "运营", "活动参与路径和奖励信息不够清晰。", "简化活动规则，增加进度展示、奖励发放时间和常见问题说明。", "rule");
  }
  if (text.includes("会员") || text.includes("权益") || text.includes("续费")) {
    return result(item, "会员运营", text.includes("入口") ? "P1" : "P2", text.includes("不明显") ? "负面" : "中性", "运营", "会员权益感知和续费触达需要加强。", "强化会员权益入口、成长等级和续费提醒，提升付费价值感。", "rule");
  }
  if (text.includes("推送") || text.includes("通知")) {
    return result(item, "消息推送", "P1", "负面", "运营", "推送频率和内容匹配度影响用户体验。", "按兴趣标签调整推送策略，降低低相关内容触达频次。", "rule");
  }
  if (text.includes("搜索") || text.includes("标签") || text.includes("推荐")) {
    return result(item, "内容推荐", "P1", "负面", "产品", "内容发现效率和推荐准确性不足。", "细化内容标签体系，优化搜索排序和推荐匹配规则。", "rule");
  }
  if (text.includes("加载") || text.includes("退出")) {
    return result(item, "性能体验", "P1", "负面", "研发", "页面加载慢导致用户直接退出。", "排查核心页面加载耗时，补充性能监控和降级方案。", "rule");
  }
  if (text.includes("没有再收到") || text.includes("新功能") || text.includes("不用")) {
    return result(item, "用户召回", "P2", "中性", "运营", "沉默用户缺少持续触达和功能感知。", "建立沉默用户召回链路，推送新功能月报和相关活动提醒。", "rule");
  }
  if (text.includes("收藏") || text.includes("专题")) {
    return result(item, "需求池", "P3", "正面", "产品", "用户提出长期内容管理能力建议。", "沉淀为长期需求，评估收藏内容自动分组和专题化能力。", "rule");
  }
  return result(item, "体验优化", "P2", "中性", "运营", "用户反馈指向局部体验优化。", "补充用户路径记录，持续观察反馈频次。", "rule");
}

function result(item, category, priority, sentiment, owner, summary, action, analysisSource) {
  return { ...item, category, priority, sentiment, owner, summary, action, analysisSource };
}

function safeJsonFromText(text) {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\[[\s\S]*\]|\{[\s\S]*\}/);
    if (!match) throw new Error("模型输出不是 JSON");
    return JSON.parse(match[0]);
  }
}

async function aiAnalyze(feedback) {
  if (!hasAiConfig()) return feedback.map(ruleAnalyze);

  const prompt = [
    "你是产品运营/用户运营助理。请把用户反馈分析成结构化 JSON 数组。",
    "每条输出字段必须包含：id, category, priority, sentiment, owner, summary, action。",
    "priority 只能是 P0/P1/P2/P3；sentiment 只能是 负面/中性/正面；owner 只能是 产品/运营/研发/客服。",
    "category 可用：新手引导、活动转化、会员运营、消息推送、内容推荐、用户召回、需求池、性能体验、体验优化。",
    "action 要具体，能成为运营或产品下一步动作。",
    JSON.stringify(feedback, null, 2)
  ].join("\n\n");

  const baseUrl = process.env.AI_BASE_URL.replace(/\/$/, "");
  const response = await fetch(`${baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.AI_API_KEY}`
    },
    body: JSON.stringify({
      model: process.env.AI_MODEL,
      messages: [
        { role: "system", content: "你只输出 JSON，不要输出 Markdown。" },
        { role: "user", content: prompt }
      ],
      temperature: 0.2
    })
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data.error?.message || "大模型接口调用失败");
  }
  const content = data.choices?.[0]?.message?.content || "";
  const parsed = safeJsonFromText(content);
  const list = Array.isArray(parsed) ? parsed : parsed.items;
  if (!Array.isArray(list)) throw new Error("模型输出缺少数组结果");

  const byId = new Map(feedback.map(item => [item.id, item]));
  return list.map(item => ({
    ...(byId.get(item.id) || {}),
    ...item,
    analysisSource: "ai"
  }));
}

function buildReport(items) {
  const total = items.length;
  const p1 = items.filter(item => item.priority === "P0" || item.priority === "P1");
  const negative = items.filter(item => item.sentiment === "负面");
  const topCategory = topCount(items, "category");
  const topStage = topCount(items, "userStage");
  const demandPool = items.filter(item => item.priority === "P2" || item.priority === "P3" || item.category === "需求池");

  return {
    summary: [
      `今日共收集 ${total} 条用户反馈，其中重点反馈 ${p1.length} 条，需要优先进入产品/运营复盘。`,
      `负面反馈 ${negative.length} 条，主要集中在${topCategory?.name || "若干体验问题"}等方向。`,
      `反馈最多的用户阶段为${topStage?.name || "未分层用户"}，建议结合用户阶段设计差异化触达。`,
      "下一步建议优先处理影响转化和留存的问题，同时将长期优化建议沉淀到需求池。"
    ],
    keyIssues: p1.slice(0, 5),
    actions: buildActions(items),
    demandPool
  };
}

function topCount(items, key) {
  const counts = new Map();
  for (const item of items) {
    const value = item[key] || "未分类";
    counts.set(value, (counts.get(value) || 0) + 1);
  }
  const sorted = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  if (!sorted.length) return null;
  return { name: sorted[0][0], count: sorted[0][1] };
}

function buildActions(items) {
  const actions = [];
  const categories = new Set(items.map(item => item.category));
  if (categories.has("新手引导")) actions.push("优化新用户首屏任务路径，增加下一步提示和新人任务进度。");
  if (categories.has("活动转化")) actions.push("简化活动规则说明，补充奖励发放时间、参与进度和 FAQ。");
  if (categories.has("会员运营")) actions.push("强化会员权益入口、成长等级展示和续费提醒链路。");
  if (categories.has("内容推荐")) actions.push("细化内容标签，复盘高频搜索词并优化推荐匹配。");
  if (categories.has("用户召回")) actions.push("建立沉默用户召回链路，按用户兴趣推送新功能和活动内容。");
  return actions.length ? actions : ["持续收集反馈，按用户阶段和问题类型观察变化。"];
}

app.get("/api/feedback", async (req, res) => {
  try {
    if (!hasFeishuConfig()) {
      res.json({ source: "sample", items: sampleFeedback, message: "未配置飞书，已返回模拟数据。" });
      return;
    }
    const items = await fetchFeishuRecords();
    res.json({ source: "feishu", items, message: "已同步飞书多维表格数据。" });
  } catch (error) {
    res.status(500).json({ error: error.message, source: "sample", items: sampleFeedback });
  }
});

app.post("/api/analyze", async (req, res) => {
  try {
    const feedback = Array.isArray(req.body.feedback) ? req.body.feedback : [];
    const items = feedback.length ? feedback : sampleFeedback;
    const analyzed = await aiAnalyze(items);
    res.json({ source: hasAiConfig() ? "ai" : "rule", items: analyzed });
  } catch (error) {
    const fallback = (req.body.feedback || sampleFeedback).map(ruleAnalyze);
    res.json({ source: "rule", warning: error.message, items: fallback });
  }
});

app.post("/api/report", (req, res) => {
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  res.json(buildReport(items));
});

app.listen(port, () => {
  console.log(`AI 用户运营反馈分析 Demo 已启动：http://localhost:${port}`);
});
