import { UserNeed } from '../../types';

/**
 * DeepSeek API 调用封装
 * 用于将用户输入转换为结构化的需求槽位
 */

const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';

const SYSTEM_PROMPT = `你是一个鞋子导购需求理解助手。你的任务是抽取用户买鞋需求，不是推荐商品。

规则：
1. 只输出 JSON，不要输出解释
2. 不要编造用户没有说的信息
3. 保留 previousNeed 中已明确的字段，根据本轮输入增量更新
4. "不太贵/便宜/性价比" → budgetLevel = "low"，但不强行给 budgetMax
5. "300以内/500以内" → budgetMax = 具体数字
6. "通勤/上班" → scenario = "通勤"
7. "女生/男生" → gender = "女生/男生"
8. "走路不累/不磨脚/软底" → preferences
9. "不要显脚大/不要太硬" → avoid

输出格式：
{
  "category": "鞋子",
  "scenario": "",
  "budgetMin": null,
  "budgetMax": null,
  "budgetLevel": "unknown",
  "gender": "",
  "userGroup": "",
  "shoeType": "",
  "style": "",
  "preferences": [],
  "avoid": [],
  "size": "",
  "footType": "",
  "confidence": 0,
  "missingSlots": []
}`;

export async function extractNeedWithLLM(
  userInput: string,
  previousNeed: UserNeed,
  apiKey: string
): Promise<UserNeed> {
  const userPrompt = `上一轮需求：${JSON.stringify(previousNeed)}
本轮用户输入：${userInput}

请输出更新后的需求 JSON：`;

  const response = await fetch(DEEPSEEK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.3,
      max_tokens: 1000,
    }),
  });

  if (!response.ok) {
    throw new Error(`DeepSeek API 调用失败: ${response.status}`);
  }

  const data = await response.json();
  const content = data.choices[0]?.message?.content;

  if (!content) {
    throw new Error('DeepSeek 返回内容为空');
  }

  // 解析 JSON
  const jsonMatch = content.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error('DeepSeek 返回格式错误');
  }

  const extractedNeed = JSON.parse(jsonMatch[0]);

  // 确保必要字段存在
  return {
    category: '鞋子',
    preferences: [],
    avoid: [],
    rawTextHistory: [...(previousNeed.rawTextHistory || []), userInput],
    confidence: 0,
    missingSlots: [],
    ...extractedNeed,
  };
}
