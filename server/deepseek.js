const axios = require('axios');

/**
 * DeepSeek API 封装
 * 用于调用 DeepSeek API 进行需求槽位抽取
 */

const DEEPSEEK_API_URL = process.env.DEEPSEEK_API_URL || 'https://api.deepseek.com';
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

/**
 * 调用 DeepSeek API 抽取用户需求槽位
 * @param {string} userInput - 用户当前输入
 * @param {object} previousNeed - 上一轮需求
 * @returns {Promise<object>} - 结构化需求槽位
 */
async function extractNeedWithLLM(userInput, previousNeed) {
  if (!DEEPSEEK_API_KEY) {
    throw new Error('DEEPSEEK_API_KEY is not configured');
  }

  const systemPrompt = `你是一个鞋子导购需求理解助手。你的任务是从用户输入中抽取买鞋需求，输出严格的 JSON 格式。

规则：
1. 只输出 JSON，不要输出解释或其他内容
2. 不要编造用户没有说的信息
3. 保留 previousNeed 中已经明确的字段，根据本轮输入增量更新
4. 如果用户说"不太贵""便宜""性价比"，识别为 budgetLevel = "low"
5. 如果用户说"通勤""上班"，识别 scenario = "通勤"
6. 如果用户说"女生穿"，识别 gender = "女生"
7. 如果用户说"走路不累""不磨脚""软底"，识别到 preferences 数组
8. 如果用户说"不要显脚大""不要太硬"，识别到 avoid 数组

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
  "footType": ""
}`;

  const userPrompt = `上一轮需求：
${JSON.stringify(previousNeed, null, 2)}

用户本轮输入：
${userInput}

请输出更新后的需求 JSON：`;

  try {
    const response = await axios.post(
      `${DEEPSEEK_API_URL}/v1/chat/completions`,
      {
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.3,
        max_tokens: 1000,
      },
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${DEEPSEEK_API_KEY}`,
        },
        timeout: 10000, // 10秒超时
      }
    );

    const content = response.data.choices[0].message.content;

    // 尝试解析 JSON
    let parsedNeed;
    try {
      // 移除可能的 markdown 代码块标记
      const cleanContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      parsedNeed = JSON.parse(cleanContent);
    } catch (parseError) {
      console.error('Failed to parse LLM response:', content);
      throw new Error('LLM response is not valid JSON');
    }

    return parsedNeed;
  } catch (error) {
    console.error('DeepSeek API error:', error.message);
    throw error;
  }
}

module.exports = {
  extractNeedWithLLM,
};
