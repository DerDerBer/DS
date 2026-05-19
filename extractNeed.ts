import { UserNeed } from './types';

/**
 * 鞋子导购需求抽取模块
 * 优先使用 DeepSeek API，失败时回退到规则匹配
 */

// 场景关键词映射
const scenarioKeywords: Record<string, string[]> = {
  '通勤': ['通勤', '上班', '职场', '办公室', '工作'],
  '上班': ['上班', '职场', '办公室'],
  '运动': ['运动', '跑步', '健身', '打球', '锻炼'],
  '旅行': ['旅行', '旅游', '暴走', '走路多', '出游'],
  '约会': ['约会', '逛街', '聚会'],
  '日常': ['日常', '平时穿', '平常', '校园', '学生', '学校'],
};

// 预算关键词映射
const budgetKeywords = {
  low: ['不贵', '便宜', '性价比', '预算有限', '实惠', '平价'],
  high: ['贵一点', '高级', '高端', '奢侈'],
};

// 性别关键词映射
const genderKeywords: Record<string, string[]> = {
  '女生': ['女生', '女孩', '女性', '女士', '女款'],
  '男生': ['男生', '男性', '男士', '男款'],
  '不限': ['不限', '都可以', '男女', '通用'],
};

// 人群关键词映射
const userGroupKeywords: Record<string, string[]> = {
  '学生': ['学生', '大学生', '高中生', '学生党'],
  '上班族': ['上班族', '打工人', '职场', '白领'],
  '旅行人群': ['经常旅行', '走路多', '旅行'],
  '运动人群': ['运动', '跑步', '健身'],
};

// 鞋型关键词映射
const shoeTypeKeywords: Record<string, string[]> = {
  '小白鞋': ['小白鞋', '白鞋'],
  '运动鞋': ['运动鞋', '跑鞋', '球鞋'],
  '乐福鞋': ['乐福鞋', '豆豆鞋'],
  '帆布鞋': ['帆布鞋'],
  '老爹鞋': ['老爹鞋'],
  '休闲鞋': ['休闲鞋'],
  '高跟鞋': ['高跟鞋', '高跟'],
  '平底鞋': ['平底鞋', '平底'],
  '靴子': ['靴子', '马丁靴', '短靴', '雪地靴'],
  '凉鞋': ['凉鞋', '拖鞋'],
};

// 风格关键词映射
const styleKeywords: Record<string, string[]> = {
  '百搭': ['百搭', '好搭配'],
  '简约': ['简约', '简单', '极简'],
  '通勤': ['通勤', '职场'],
  '甜美': ['甜美', '可爱'],
  '运动': ['运动风', '运动'],
  '显高': ['显高', '增高', '显腿长'],
  '高级感': ['高级', '质感', '奢华'],
};

// 功能偏好关键词
const preferenceKeywords = [
  '轻便', '舒适', '软底', '防滑', '透气', '增高',
  '不磨脚', '走路不累', '适合久站', '显腿长', '不显脚大'
];

// 脚型关键词
const footTypeKeywords: Record<string, string[]> = {
  '宽脚': ['宽脚', '脚宽', '脚胖'],
  '脚背高': ['脚背高', '高脚背'],
  '正常': ['正常脚型', '脚型正常'],
};

/**
 * 使用 DeepSeek API 抽取需求（优先）
 */
async function extractNeedWithAPI(input: string, previousNeed: UserNeed): Promise<UserNeed | null> {
  try {
    const response = await fetch('http://localhost:3001/api/extract-need', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userInput: input,
        previousNeed,
      }),
    });

    const result = await response.json();

    if (result.success && result.data) {
      const apiNeed = result.data;
      return {
        ...apiNeed,
        category: '鞋子',
        rawTextHistory: [...previousNeed.rawTextHistory, input],
        confidence: calculateConfidence(apiNeed),
        missingSlots: calculateMissingSlots(apiNeed),
      };
    }

    return null;
  } catch (error) {
    console.error('API extraction failed:', error);
    return null;
  }
}

/**
 * 使用规则抽取需求（fallback）
 */
function extractNeedWithRules(input: string, previousNeed: UserNeed): UserNeed {
  const text = input.toLowerCase();
  const updated: UserNeed = {
    ...previousNeed,
    category: '鞋子',
  };

  updated.rawTextHistory = [...previousNeed.rawTextHistory, input];

  if (!updated.scenario) {
    for (const [scenario, keywords] of Object.entries(scenarioKeywords)) {
      if (keywords.some(kw => text.includes(kw))) {
        updated.scenario = scenario;
        break;
      }
    }
  }

  if (!updated.budgetMax && !updated.budgetLevel) {
    const budgetPatterns = [
      /(\d+)以内/,
      /(\d+)块以内/,
      /(\d+)元以内/,
      /预算(\d+)/,
      /(\d{3,4})左右/,
    ];

    for (const pattern of budgetPatterns) {
      const match = text.match(pattern);
      if (match) {
        const amount = parseInt(match[1]);
        if (amount >= 50) {
          updated.budgetMax = amount;
          break;
        }
      }
    }

    if (!updated.budgetMax) {
      for (const [level, keywords] of Object.entries(budgetKeywords)) {
        if (keywords.some(kw => text.includes(kw))) {
          updated.budgetLevel = level as 'low' | 'middle' | 'high' | 'unknown';
          break;
        }
      }
    }
  }

  if (!updated.gender) {
    for (const [gender, keywords] of Object.entries(genderKeywords)) {
      if (keywords.some(kw => text.includes(kw))) {
        updated.gender = gender as '女生' | '男生' | '不限';
        break;
      }
    }
  }

  if (!updated.userGroup) {
    for (const [group, keywords] of Object.entries(userGroupKeywords)) {
      if (keywords.some(kw => text.includes(kw))) {
        updated.userGroup = group;
        break;
      }
    }
  }

  if (!updated.shoeType) {
    for (const [type, keywords] of Object.entries(shoeTypeKeywords)) {
      if (keywords.some(kw => text.includes(kw))) {
        updated.shoeType = type;
        break;
      }
    }
  }

  if (!updated.style) {
    for (const [style, keywords] of Object.entries(styleKeywords)) {
      if (keywords.some(kw => text.includes(kw))) {
        updated.style = style;
        break;
      }
    }
  }

  preferenceKeywords.forEach(pref => {
    if (text.includes(pref) && !updated.preferences.includes(pref)) {
      updated.preferences.push(pref);
    }
  });

  const avoidPatterns = [
    { pattern: /不要(.{1,6}?)(?:的|，|。|$)/, index: 1 },
    { pattern: /不想要(.{1,6}?)(?:的|，|。|$)/, index: 1 },
    { pattern: /别太(.{1,4}?)(?:的|，|。|$)/, index: 1 },
    { pattern: /不能(.{1,4}?)(?:的|，|。|$)/, index: 1 },
  ];

  avoidPatterns.forEach(({ pattern, index }) => {
    const match = text.match(pattern);
    if (match && match[index]) {
      const avoided = match[index].trim();
      if (avoided && !updated.avoid.includes(avoided)) {
        updated.avoid.push(avoided);
      }
    }
  });

  if (!updated.size) {
    const sizeMatch = text.match(/(\d{2})码/);
    if (sizeMatch) {
      updated.size = sizeMatch[1];
    }
  }

  if (!updated.footType) {
    for (const [type, keywords] of Object.entries(footTypeKeywords)) {
      if (keywords.some(kw => text.includes(kw))) {
        updated.footType = type;
        break;
      }
    }
  }

  updated.confidence = calculateConfidence(updated);
  updated.missingSlots = calculateMissingSlots(updated);

  return updated;
}

function calculateConfidence(need: UserNeed): number {
  let confidence = 0;
  if (need.scenario) confidence += 25;
  if (need.budgetMax || need.budgetLevel) confidence += 20;
  if (need.gender) confidence += 10;
  if (need.shoeType) confidence += 15;
  if (need.style) confidence += 10;
  if (need.preferences && need.preferences.length > 0) {
    confidence += Math.min(need.preferences.length * 5, 20);
  }
  if (need.footType || need.size) confidence += 5;
  return Math.min(confidence, 100);
}

function calculateMissingSlots(need: UserNeed): string[] {
  const missingSlots: string[] = [];
  if (!need.scenario) missingSlots.push('scenario');
  if (!need.budgetMax && !need.budgetLevel) missingSlots.push('budget');
  if (!need.gender) missingSlots.push('gender');
  if (!need.shoeType) missingSlots.push('shoeType');
  return missingSlots;
}

/**
 * 主函数：优先使用 API，失败时使用规则
 */
export async function extractNeed(input: string, previousNeed: UserNeed): Promise<UserNeed> {
  const apiResult = await extractNeedWithAPI(input, previousNeed);

  if (apiResult) {
    console.log('✓ 使用 DeepSeek API 抽取需求');
    return apiResult;
  }

  console.log('⚠ API 失败，使用本地规则抽取需求');
  return extractNeedWithRules(input, previousNeed);
}
