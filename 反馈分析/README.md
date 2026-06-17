# AI 用户运营反馈分析工作流 Demo

这是一个面向产品运营/用户运营岗位的 AI 工作流 Demo。项目模拟团队从 App 内反馈、社群、客服、问卷和活动评论中收集用户反馈，再通过飞书多维表格和大模型完成结构化分析，输出反馈看板、用户分层、运营日报和需求池。

项目适合放到 GitHub 作为面试作品。真实密钥通过本地 `.env` 管理，不会提交到仓库。

## 核心能力

- 反馈分析看板：展示反馈来源、用户阶段、问题分类、情绪、优先级、负责人和运营建议。
- 用户分层：按新用户、活跃用户、付费用户、沉默用户、流失风险用户汇总问题和动作。
- 运营日报：自动生成重点问题、高频分类、负面反馈和下一步动作。
- 需求池沉淀：将 P2/P3 或长期优化建议沉淀为需求池事项。
- 飞书接入：支持读取飞书多维表格记录。
- 大模型分析：支持 OpenAI-compatible API，未配置时自动使用规则模拟分析。
- CSV 备用导入：面试现场没有飞书权限或网络不稳定时，仍可导入 CSV 演示。

## 本地运行

```bash
npm install
npm start
```

打开：

```text
http://localhost:3000
```

如果不配置 `.env`，系统会自动使用模拟数据和规则分析，保证 Demo 可以直接演示。

## 环境变量配置

复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```

Windows PowerShell 可以用：

```powershell
Copy-Item .env.example .env
```

`.env` 示例：

```text
PORT=3000
FEISHU_APP_ID=
FEISHU_APP_SECRET=
FEISHU_APP_TOKEN=
FEISHU_TABLE_ID=
AI_API_KEY=
AI_BASE_URL=https://api.openai.com/v1
AI_MODEL=gpt-4o-mini
```

## 飞书多维表格字段

建议飞书多维表格包含这些字段：

| 字段名 | 说明 |
| --- | --- |
| 反馈ID | 可选，没有时系统自动生成 |
| 反馈来源 | App内反馈、社群反馈、客服记录、问卷反馈、活动评论 |
| 用户阶段 | 新用户、活跃用户、付费用户、沉默用户、流失风险用户 |
| 反馈内容 | 用户原始反馈 |
| 发生场景 | 新手引导、活动参与、会员权益、消息推送等 |
| 提交时间 | 可选 |

后端也兼容部分英文或近义字段，例如 `source`、`feedback`、`scenario`、`userStage`。

## 大模型接口

项目使用 OpenAI-compatible 的 `/chat/completions` 接口格式。可以配置 OpenAI、DeepSeek、通义千问兼容接口等。

如果没有配置 `AI_API_KEY`，点击“运行 AI 分析”会自动回退到规则模拟分析。

## API

### `GET /api/feedback`

优先读取飞书多维表格。飞书配置缺失时返回模拟数据。

### `POST /api/analyze`

输入：

```json
{
  "feedback": []
}
```

输出结构化分析结果：

```json
{
  "source": "ai",
  "items": []
}
```

### `POST /api/report`

输入分析后的反馈列表，输出运营日报摘要、重点问题和需求池。

## CSV 导入格式

CSV 可以包含这些表头：

```text
id,source,userStage,feedback,scenario,submittedAt
```

也支持中文表头：

```text
反馈ID,反馈来源,用户阶段,反馈内容,发生场景,提交时间
```

## 面试介绍

可以这样介绍：

> 这个 Demo 模拟产品/用户运营中常见的用户反馈整理场景。反馈可能来自 App、社群、客服、问卷和活动评论。传统做法需要人工整理和分类，我把它拆成标准流程：先用飞书多维表格收集反馈，再由大模型识别分类、情绪、优先级、负责人和建议动作，最后生成反馈看板、用户分层、运营日报和需求池。没有真实接口时，系统也能用模拟数据和规则分析完成演示。

## GitHub 注意事项

- `.env` 不要提交。
- `.env.example` 可以提交。
- 如果只用 GitHub Pages 静态展示，飞书和大模型接口不会运行；需要本地 `npm start` 或云端 Node 服务才能使用真实接口。

