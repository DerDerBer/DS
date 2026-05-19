import { UserNeed, Product, RecommendResult } from './types';

/**
 * 鞋子商品推荐模块
 * 采用"硬条件过滤 + 软条件打分"策略
 */

/**
 * 根据用户需求推荐鞋子商品
 * @returns Top 3 推荐结果
 */
export function recommendProducts(
  need: UserNeed,
  products: Product[]
): RecommendResult[] {
  // 第一层：硬条件过滤
  let candidates = products.filter(product => {
    // 1. category 必须为"鞋子"
    if (product.category !== '鞋子') return false;

    // 2. 预算硬过滤：价格超过 budgetMax 50% 以上的不推荐
    if (need.budgetMax && product.price > need.budgetMax * 1.5) {
      return false;
    }

    return true;
  });

  if (candidates.length === 0) {
    return [];
  }

  // 第二层：软打分（总分 100）
  const scored = candidates.map(product => {
    let score = 0;
    const matchedReasons: string[] = [];
    const weaknesses: string[] = [];

    // 1. 场景匹配 25 分
    if (need.scenario) {
      if (product.scenarios.includes(need.scenario)) {
        score += 25;
        matchedReasons.push(`匹配${need.scenario}场景`);
      } else if (
        product.tags.some(tag => tag.includes(need.scenario)) ||
        product.styles.some(style => style.includes(need.scenario))
      ) {
        score += 15;
        matchedReasons.push(`适合${need.scenario}场景`);
      }
    }

    // 2. 预算匹配 20 分
    if (need.budgetMax) {
      if (product.price <= need.budgetMax) {
        score += 20;
        matchedReasons.push(`价格${product.price}元在预算内`);
      } else if (product.price <= need.budgetMax * 1.2) {
        score += 10;
        matchedReasons.push(`价格${product.price}元略超预算`);
      }
    } else if (need.budgetLevel) {
      const budgetRanges = {
        low: [0, 300],
        middle: [300, 600],
        high: [600, 99999],
        unknown: [0, 99999],
      };
      const [min, max] = budgetRanges[need.budgetLevel];
      if (product.price >= min && product.price <= max) {
        score += 20;
        const levelText = { low: '性价比高', middle: '价格适中', high: '高端品质', unknown: '价格合理' };
        matchedReasons.push(levelText[need.budgetLevel]);
      }
    } else {
      // 没有预算信息，给中性分
      score += 10;
      weaknesses.push('预算未明确，当前按中低预算推荐');
    }

    // 3. 鞋型/风格匹配 20 分
    if (need.shoeType && product.shoeType === need.shoeType) {
      score += 10;
      matchedReasons.push(`${need.shoeType}款式`);
    }
    if (need.style && product.styles.includes(need.style)) {
      score += 10;
      matchedReasons.push(`${need.style}风格`);
    }

    // 4. 功能偏好匹配 20 分
    let preferenceScore = 0;
    need.preferences.forEach(pref => {
      if (
        product.features.includes(pref) ||
        product.tags.includes(pref) ||
        product.sellingPoints.some(sp => sp.includes(pref))
      ) {
        preferenceScore += 5;
        matchedReasons.push(`具备${pref}特点`);
      }
    });
    score += Math.min(preferenceScore, 20);

    // 5. 人群/性别匹配 10 分
    if (need.gender) {
      if (product.gender === need.gender || product.gender === '不限') {
        score += 5;
        matchedReasons.push(`适合${need.gender}穿着`);
      } else {
        weaknesses.push(`商品为${product.gender}款，可能不太适合`);
      }
    }

    if (need.userGroup) {
      const groupKeywords = {
        '学生': ['学生', '性价比', '平价'],
        '上班族': ['通勤', '上班', '职场'],
        '旅行人群': ['旅行', '暴走', '舒适'],
        '运动人群': ['运动', '跑步', '健身'],
      };
      const keywords = groupKeywords[need.userGroup as keyof typeof groupKeywords] || [];
      if (
        keywords.some(kw =>
          product.tags.includes(kw) ||
          product.scenarios.includes(kw) ||
          product.sellingPoints.some(sp => sp.includes(kw))
        )
      ) {
        score += 5;
        matchedReasons.push(`适合${need.userGroup}`);
      }
    }

    // 6. 评分评价 5 分
    if (product.rating >= 4.7) {
      score += 3;
      matchedReasons.push(`用户评分${product.rating}分`);
    } else if (product.rating >= 4.5) {
      score += 2;
    }
    if (product.reviewCount > 5000) {
      score += 2;
      matchedReasons.push(`${product.reviewCount}人好评`);
    }

    // 排除条件降权
    need.avoid.forEach(avoid => {
      if (
        product.features.some(f => f.includes(avoid)) ||
        product.tags.some(t => t.includes(avoid)) ||
        product.name.includes(avoid)
      ) {
        score -= 30;
        weaknesses.push(`可能包含不想要的特征：${avoid}`);
      }
    });

    // 脚型匹配检查
    if (need.footType && !product.suitableFootTypes.includes(need.footType)) {
      weaknesses.push(`脚型为${need.footType}，建议确认是否合适`);
    }

    // 尺码提醒
    if (!need.size) {
      weaknesses.push('未提供尺码，建议下单前确认尺码');
    } else if (!product.sizes.includes(need.size)) {
      weaknesses.push(`该商品可能没有${need.size}码，请确认`);
    }

    // 生成推荐理由文本（简短版）
    const reasonText = matchedReasons.slice(0, 3).join('，');

    return {
      product,
      score: Math.max(0, score), // 确保分数不为负
      matchedReasons,
      weaknesses,
      reasonText,
    };
  });

  // 排序并返回 Top 3
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}
