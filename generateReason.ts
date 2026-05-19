import { RecommendResult, UserNeed } from './types';

/**
 * 推荐理由生成模块
 * 优先使用 DeepSeek 生成自然推荐理由，失败时使用本地模板
 */

/**
 * 本地模板生成推荐理由（fallback）
 */
function generateReasonLocal(result: RecommendResult, need: UserNeed): string {
  const { product, matchedReasons, weaknesses } = result;

  const parts: string[] = [];

  // 第一部分：为什么适合用户
  if (matchedReasons.length > 0) {
    const reasons = matchedReasons.slice(0, 4).join('，');
    parts.push(`这款${product.name}${reasons}`);
  } else {
    parts.push(`这款${product.name}是${product.brand}品牌的${product.shoeType}`);
  }

  // 第二部分：商品亮点
  if (product.sellingPoints.length > 0) {
    const highlights = product.sellingPoints.slice(0, 2).join('，');
    parts.push(`${highlights}`);
  }

  // 第三部分：价格信息
  parts.push(`价格为${product.price}元`);

  // 第四部分：注意事项
  if (weaknesses.length > 0) {
    const concerns = weaknesses.slice(0, 2).join('，');
    parts.push(`需要注意的是，${concerns}`);
  }

  return parts.join('。') + '。';
}

/**
 * 生成推荐理由文本（异步）
 * 优先使用 DeepSeek API，失败时使用本地模板
 */
export async function generateReason(
  result: RecommendResult,
  need: UserNeed
): Promise<string> {
  try {
    const response = await fetch('/api/generate-reason', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ result, need }),
    });

    if (!response.ok) {
      throw new Error('API 调用失败');
    }

    const data = await response.json();

    if (data.useFallback || !data.reason) {
      throw new Error('使用 fallback');
    }

    return data.reason;
  } catch (error) {
    console.warn('DeepSeek 推荐理由生成失败，使用本地模板:', error);
    return generateReasonLocal(result, need);
  }
}

/**
 * 同步版本（用于兼容旧代码）
 */
export function generateReasonSync(result: RecommendResult, need: UserNeed): string {
  return generateReasonLocal(result, need);
}
