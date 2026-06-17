const fallbackFeedback = [
  { id: "U001", source: "App内反馈", userStage: "新用户", feedback: "刚注册后不知道第一步该做什么，页面上按钮很多，有点迷茫。", scenario: "新手引导", submittedAt: "2026-06-18 09:20" },
  { id: "U002", source: "社群反馈", userStage: "活跃用户", feedback: "活动规则写得太复杂了，看了半天才知道怎么参与，希望能简单一点。", scenario: "活动参与", submittedAt: "2026-06-18 09:45" },
  { id: "U003", source: "客服记录", userStage: "付费用户", feedback: "购买会员后权益入口不明显，我找了好久才找到专属内容。", scenario: "会员权益", submittedAt: "2026-06-18 10:10" },
  { id: "U004", source: "问卷反馈", userStage: "流失风险用户", feedback: "最近推送太频繁了，而且内容和我兴趣不太相关，所以想关掉通知。", scenario: "消息推送", submittedAt: "2026-06-18 10:35" },
  { id: "U005", source: "活动评论", userStage: "新用户", feedback: "新人任务奖励挺好，但是完成路径有点长，中途不知道还差几步。", scenario: "新人任务", submittedAt: "2026-06-18 11:00" },
  { id: "U006", source: "App内反馈", userStage: "活跃用户", feedback: "搜索结果经常不准，输入关键词后出来很多无关内容。", scenario: "搜索体验", submittedAt: "2026-06-18 11:25" },
  { id: "U007", source: "社群反馈", userStage: "付费用户", feedback: "希望会员能有更清楚的成长等级和专属福利，现在感觉付费感知不强。", scenario: "会员运营", submittedAt: "2026-06-18 13:10" },
  { id: "U008", source: "客服记录", userStage: "沉默用户", feedback: "之前参加过活动，后来没有再收到相关提醒，就慢慢不用了。", scenario: "用户召回", submittedAt: "2026-06-18 13:42" },
  { id: "U009", source: "问卷反馈", userStage: "活跃用户", feedback: "内容标签不够细，我想看效率工具相关内容，但推荐里经常混入娱乐内容。", scenario: "内容推荐", submittedAt: "2026-06-18 14:05" },
  { id: "U010", source: "活动评论", userStage: "新用户", feedback: "活动海报挺吸引人，但点进去后不知道奖品什么时候发放。", scenario: "活动转化", submittedAt: "2026-06-18 14:31" }
];

let rawFeedback = [];
let analyzedItems = [];
let reportData = { summary: [], keyIssues: [], actions: [], demandPool: [] };

const $ = (id) => document.getElementById(id);

function setStatus(message, tone = "info") {
  const status = $("status");
  status.textContent = message;
  status.style.background = tone === "warn" ? "#fff7ed" : "#eff6ff";
  status.style.borderColor = tone === "warn" ? "#fed7aa" : "#dbeafe";
  status.style.color = tone === "warn" ? "#9a3412" : "#1d4ed8";
}

async function api(path, options = {}) {
  const response = await fetch(path, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options
  });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || `请求失败：${response.status}`);
  }
  return response.json();
}

function localAnalyze(item) {
  const text = `${item.feedback || ""}${item.scenario || ""}`;
  if (text.includes("注册") || text.includes("第一步") || text.includes("新手")) return enrich(item, "新手引导", "P1", "负面", "产品", "新用户注册后缺少明确首步引导。", "优化首屏任务路径，增加新手引导卡片和默认推荐动作。");
  if (text.includes("规则") || text.includes("奖品") || text.includes("邀请") || text.includes("活动")) return enrich(item, "活动转化", "P2", "中性", "运营", "活动参与路径和奖励信息不够清晰。", "简化活动规则，增加进度展示、奖励发放时间和常见问题说明。");
  if (text.includes("会员") || text.includes("权益") || text.includes("续费")) return enrich(item, "会员运营", text.includes("入口") ? "P1" : "P2", text.includes("不明显") ? "负面" : "中性", "运营", "会员权益感知和续费触达需要加强。", "强化会员权益入口、成长等级和续费提醒。");
  if (text.includes("推送") || text.includes("通知")) return enrich(item, "消息推送", "P1", "负面", "运营", "推送频率和内容匹配度影响体验。", "按兴趣标签调整推送策略，降低低相关内容触达频次。");
  if (text.includes("搜索") || text.includes("标签") || text.includes("推荐")) return enrich(item, "内容推荐", "P1", "负面", "产品", "内容发现效率和推荐准确性不足。", "细化内容标签体系，优化搜索排序和推荐匹配规则。");
  if (text.includes("加载") || text.includes("退出")) return enrich(item, "性能体验", "P1", "负面", "研发", "页面加载慢导致用户退出。", "排查核心页面加载耗时，补充性能监控和降级方案。");
  if (text.includes("新功能") || text.includes("不用") || text.includes("没有再收到")) return enrich(item, "用户召回", "P2", "中性", "运营", "沉默用户缺少持续触达。", "建立沉默用户召回链路，推送新功能月报和活动提醒。");
  if (text.includes("收藏") || text.includes("专题")) return enrich(item, "需求池", "P3", "正面", "产品", "用户提出长期内容管理建议。", "沉淀为长期需求，评估收藏自动分组能力。");
  return enrich(item, "体验优化", "P2", "中性", "运营", "用户反馈指向局部体验优化。", "补充用户路径记录，持续观察反馈频次。");
}

function enrich(item, category, priority, sentiment, owner, summary, action) {
  return { ...item, category, priority, sentiment, owner, summary, action, analysisSource: "local" };
}

function buildLocalReport(items) {
  const p1 = items.filter(item => item.priority === "P0" || item.priority === "P1");
  const negative = items.filter(item => item.sentiment === "负面");
  const topCategory = topCount(items, "category");
  const topStage = topCount(items, "userStage");
  return {
    summary: [
      `今日共收集 ${items.length} 条用户反馈，其中重点反馈 ${p1.length} 条，需要优先进入产品/运营复盘。`,
      `负面反馈 ${negative.length} 条，主要集中在${topCategory?.name || "若干体验问题"}等方向。`,
      `反馈最多的用户阶段为${topStage?.name || "未分层用户"}，建议结合用户阶段设计差异化触达。`,
      "下一步建议优先处理影响转化和留存的问题，同时将长期优化建议沉淀到需求池。"
    ],
    keyIssues: p1.slice(0, 5),
    actions: [],
    demandPool: items.filter(item => item.priority === "P2" || item.priority === "P3" || item.category === "需求池")
  };
}

async function loadFeedback() {
  setStatus("正在同步数据...");
  try {
    const data = await api("/api/feedback");
    rawFeedback = data.items || [];
    setStatus(data.message || `已加载 ${rawFeedback.length} 条反馈。`);
  } catch (error) {
    rawFeedback = fallbackFeedback;
    setStatus(`无法连接本地后端，已使用浏览器内置模拟数据：${error.message}`, "warn");
  }
  await analyzeFeedback();
}

async function analyzeFeedback() {
  setStatus("正在运行分析...");
  try {
    const data = await api("/api/analyze", {
      method: "POST",
      body: JSON.stringify({ feedback: rawFeedback })
    });
    analyzedItems = data.items || [];
    setStatus(data.source === "ai" ? "已使用大模型完成分析。" : "未配置大模型或调用失败，已使用规则模拟分析。", data.source === "ai" ? "info" : "warn");
  } catch (error) {
    analyzedItems = rawFeedback.map(localAnalyze);
    setStatus(`后端分析不可用，已使用前端规则分析：${error.message}`, "warn");
  }
  await refreshReport();
  renderAll();
}

async function refreshReport() {
  try {
    reportData = await api("/api/report", {
      method: "POST",
      body: JSON.stringify({ items: analyzedItems })
    });
  } catch {
    reportData = buildLocalReport(analyzedItems);
  }
}

function renderAll() {
  renderFilters();
  renderKpis();
  renderTable();
  renderCharts();
  renderSegments();
  renderReport();
  renderDemandPool();
  renderTags();
}

function renderFilters() {
  fillSelect($("priorityFilter"), "全部优先级", unique(analyzedItems, "priority"));
  fillSelect($("stageFilter"), "全部用户阶段", unique(analyzedItems, "userStage"));
  fillSelect($("categoryFilter"), "全部分类", unique(analyzedItems, "category"));
}

function fillSelect(select, firstLabel, values) {
  const previous = select.value;
  select.innerHTML = `<option value="">${firstLabel}</option>` + values.map(value => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("");
  if (values.includes(previous)) select.value = previous;
}

function unique(items, key) {
  return [...new Set(items.map(item => item[key]).filter(Boolean))];
}

function filteredItems() {
  const priority = $("priorityFilter").value;
  const stage = $("stageFilter").value;
  const category = $("categoryFilter").value;
  return analyzedItems.filter(item => (!priority || item.priority === priority) && (!stage || item.userStage === stage) && (!category || item.category === category));
}

function renderKpis() {
  const negative = analyzedItems.filter(item => item.sentiment === "负面").length;
  const demands = demandItems();
  $("totalCount").textContent = analyzedItems.length;
  $("p1Count").textContent = analyzedItems.filter(item => item.priority === "P0" || item.priority === "P1").length;
  $("negativeRate").textContent = analyzedItems.length ? `${Math.round(negative / analyzedItems.length * 100)}%` : "0%";
  $("stageCount").textContent = unique(analyzedItems, "userStage").length;
  $("demandCount").textContent = demands.length;
}

function renderTable() {
  $("feedbackRows").innerHTML = filteredItems().map(item => `
    <tr>
      <td>${escapeHtml(item.id)}</td>
      <td>${escapeHtml(item.source)}</td>
      <td><span class="pill">${escapeHtml(item.userStage)}</span></td>
      <td class="feedback-col">${escapeHtml(item.feedback)}<br><span class="muted">${escapeHtml(item.scenario || "")}</span></td>
      <td><span class="pill">${escapeHtml(item.category || "未分类")}</span></td>
      <td><span class="pill ${sentimentClass(item.sentiment)}">${escapeHtml(item.sentiment || "中性")}</span></td>
      <td><span class="pill ${(item.priority || "P2").toLowerCase()}">${escapeHtml(item.priority || "P2")}</span></td>
      <td>${escapeHtml(item.owner || "运营")}</td>
      <td>${escapeHtml(item.action || "")}</td>
    </tr>
  `).join("");
}

function renderCharts() {
  renderChart("categoryChart", countBy(analyzedItems, "category"), "#7c3aed");
  renderChart("stageChart", countBy(analyzedItems, "userStage"), "#0891b2");
}

function renderChart(id, counts, color) {
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...entries.map(entry => entry[1]));
  $(id).innerHTML = entries.map(([name, value]) => `
    <div class="bar-row">
      <div>${escapeHtml(name)}</div>
      <div class="bar-track"><div class="bar" style="width:${Math.round(value / max * 100)}%; background:${color}"></div></div>
      <div>${value}</div>
    </div>
  `).join("");
}

function renderSegments() {
  const stages = unique(analyzedItems, "userStage");
  $("segmentCards").innerHTML = stages.map(stage => {
    const items = analyzedItems.filter(item => item.userStage === stage);
    const top = topCount(items, "category");
    const p1 = items.filter(item => item.priority === "P0" || item.priority === "P1").length;
    const actions = [...new Set(items.map(item => item.action).filter(Boolean))].slice(0, 3);
    return `
      <article class="segment-card">
        <h3>${escapeHtml(stage)}</h3>
        <p class="muted">反馈 ${items.length} 条，重点反馈 ${p1} 条，最高频问题：${escapeHtml(top?.name || "暂无")}</p>
        ${actions.map(action => `<p>${escapeHtml(action)}</p>`).join("")}
      </article>
    `;
  }).join("");
}

function renderReport() {
  $("reportList").innerHTML = (reportData.summary || []).map(item => `<div class="report-item">${escapeHtml(item)}</div>`).join("");
  $("keyIssues").innerHTML = (reportData.keyIssues || []).map(item => `
    <div class="issue">
      <strong>${escapeHtml(item.id)} · ${escapeHtml(item.category || "")} · ${escapeHtml(item.priority || "")}</strong>
      <p>${escapeHtml(item.summary || item.feedback || "")}</p>
      <p class="muted">${escapeHtml(item.action || "")}</p>
    </div>
  `).join("") || "<p class=\"muted\">暂无 P0/P1 重点问题。</p>";
}

function renderDemandPool() {
  $("demandRows").innerHTML = demandItems().map(item => `
    <tr>
      <td>${escapeHtml(item.id)}</td>
      <td>${escapeHtml(item.source)}</td>
      <td>${escapeHtml(item.userStage)}</td>
      <td>${escapeHtml(item.summary || item.feedback)}</td>
      <td><span class="pill ${(item.priority || "P2").toLowerCase()}">${escapeHtml(item.priority || "P2")}</span></td>
      <td>${escapeHtml(item.owner || "产品")}</td>
      <td>${escapeHtml(item.action || "")}</td>
    </tr>
  `).join("");
}

function demandItems() {
  return analyzedItems.filter(item => item.priority === "P2" || item.priority === "P3" || item.category === "需求池");
}

function renderTags() {
  const tags = ["飞书多维表格", "CSV 备用导入", "大模型分析", "新手引导", "活动转化", "会员运营", "内容推荐", "用户召回", "需求池", "运营日报"];
  $("tagCloud").innerHTML = tags.map(tag => `<span class="pill">${escapeHtml(tag)}</span>`).join("");
}

function countBy(items, key) {
  return items.reduce((acc, item) => {
    const value = item[key] || "未分类";
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});
}

function topCount(items, key) {
  const entries = Object.entries(countBy(items, key)).sort((a, b) => b[1] - a[1]);
  return entries.length ? { name: entries[0][0], count: entries[0][1] } : null;
}

function sentimentClass(value) {
  if (value === "负面") return "negative";
  if (value === "正面") return "positive";
  return "neutral";
}

function escapeHtml(value = "") {
  return String(value).replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#039;" }[char]));
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const next = text[i + 1];
    if (char === "\"" && quoted && next === "\"") {
      cell += "\"";
      i += 1;
    } else if (char === "\"") {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      row.push(cell);
      cell = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && next === "\n") i += 1;
      row.push(cell);
      if (row.some(value => value.trim())) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += char;
    }
  }
  row.push(cell);
  if (row.some(value => value.trim())) rows.push(row);
  const headers = rows.shift() || [];
  return rows.map((values, index) => {
    const record = Object.fromEntries(headers.map((header, i) => [header.trim(), values[i] || ""]));
    return {
      id: record.id || record.ID || record["反馈ID"] || `C${String(index + 1).padStart(3, "0")}`,
      source: record.source || record["反馈来源"] || record["来源"] || "CSV导入",
      userStage: record.userStage || record.user_stage || record["用户阶段"] || record["用户分层"] || "未分层",
      feedback: record.feedback || record["反馈内容"] || record["原始反馈"] || record.content || "",
      scenario: record.scenario || record["发生场景"] || record["问题场景"] || record["场景"] || "未标注场景",
      submittedAt: record.submittedAt || record["提交时间"] || ""
    };
  }).filter(item => item.feedback);
}

document.querySelectorAll(".nav-item").forEach(button => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));
    document.querySelectorAll(".view").forEach(view => view.classList.remove("active"));
    button.classList.add("active");
    $(`${button.dataset.view}View`).classList.add("active");
  });
});

["priorityFilter", "stageFilter", "categoryFilter"].forEach(id => $(id).addEventListener("change", renderTable));
$("syncBtn").addEventListener("click", loadFeedback);
$("analyzeBtn").addEventListener("click", analyzeFeedback);
$("refreshReportBtn").addEventListener("click", async () => {
  await refreshReport();
  renderReport();
  setStatus("已重新生成运营日报。");
});

$("csvInput").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;
  const text = await file.text();
  rawFeedback = parseCsv(text);
  setStatus(`已从 CSV 导入 ${rawFeedback.length} 条反馈。`);
  await analyzeFeedback();
  event.target.value = "";
});

loadFeedback();
