import { RecommendResult, UserNeed } from '../../types';

/**
 * DeepSeek API 生成推荐理由
 */

const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';

const SYSTEM_PROMPT = `你是一个电商鞋子导购助手。
你的任务是基于已有商品信息和匹配原因，生成简洁、真实、可信的推荐理由。

规则：
1. 禁止编造商品没有的功能、材质、品牌故事、优惠信息、销量信息
2. 如果某些信息缺失（尺码、脚型、具体预算），请温和提醒用户补充
3. 语气要自然，像导购，但不要夸张营销
4. 每条推荐理由控制在 80-120 字
5. 直接输出一段中文推荐理由，不要输出 JSON，不要输出多余解释`;

export async function generateReasonWithLLM(
  result: RecommendResult,
  need: UserNeed,
  apiKey: string
): Promise<string> {
  const { product, matchedReasons, weaknesses } = result;

  const userPrompt = `商品信息：
- 名称：${product.name}
- 价格：${product.price}元
- 鞋型：${product.shoeType}
- 性别：${product.gender}
- 场景：${product.scenarios.join('、')}
- 风格：${product.styles.join('、')}
- 特点：${product.features.join('、')}
- 卖点：${product.sellingPoints.join('、')}
- 评分：${product.rating}分（${product.reviewCount}人评价）

匹配原因：
${matchedReasons.join('、')}

注意事项：
${weaknesses.length > 0 ? weaknesses.join('、') : '无'}

用户需求：
- 场景：${need.scenario || '未明确'}
- 预算：${need.budgetMax ? `${need.budgetMax}元以内` : need.budgetLevel || '未明确'}
- 性别：${need.gender || '未明确'}
- 偏好：${need.preferences.join('、') || '无'}

请生成一段自然的推荐理由：`;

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
      temperature: 0.7,
      max_tokens: 200,
    }),
  });

  if (!response.ok) {
    throw new Error(`DeepSeek API 调用失败: ${response.status}`);
  }

  const data = await response.json();
  const reason = data.choices[0]?.message?.content?.trim();

  if (!reason) {
    throw new Error('DeepSeek 返回内容为空');
  }

  return reason;
}
