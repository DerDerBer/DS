import { UserNeed, NextAction } from './types';

/**
 * 鞋子导购推荐/追问决策模块
 *
 * 设计理念：降低用户表达成本，先给结果再精修
 * - 信息足够时，先推荐 Top 3，再提供精筛问题
 * - 信息不足时，才追问关键信息
 * - 不要把"预算不明确"作为必须追问的理由
 */

/**
 * 根据用户需求完整度决定下一步动作
 */
export function decideNextAction(need: UserNeed): NextAction {
  const {
    scenario,
    budgetMax,
    budgetLevel,
    gender,
    shoeType,
    style,
    preferences,
    userGroup,
    footType,
    size,
  } = need;

  // 计算有效信息数量（除了 scenario 之外的其他维度）
  const otherInfoCount = [
    budgetMax || budgetLevel,
    gender,
    shoeType,
    style,
    preferences.length > 0,
    userGroup,
    footType,
    size,
  ].filter(Boolean).length;

  // 策略一：先推荐 recommend
  // 条件：有场景，并且至少有 1 个其他维度信息
  if (scenario && otherInfoCount >= 1) {
    // 生成推荐假设说明
    const assumptions: string[] = [];
    if (scenario) assumptions.push(`${scenario}场景`);
    if (gender) assumptions.push(`${gender}款式`);
    if (shoeType) assumptions.push(shoeType);
    if (style) assumptions.push(`${style}风格`);
    if (preferences.length > 0) {
      assumptions.push(preferences.slice(0, 2).join('、'));
    }
    if (!budgetMax && !budgetLevel) {
      assumptions.push('中低预算');
    }

    const assumption = `先按${assumptions.join('、')}方向推荐，后续可根据具体预算、鞋型或尺码继续精筛。`;

    // 生成精筛问题
    const refineQuestions: string[] = [];
    if (!budgetMax && !budgetLevel) {
      refineQuestions.push('明确预算');
    }
    if (!shoeType) {
      refineQuestions.push('具体鞋型');
    }
    if (!size) {
      refineQuestions.push('鞋码');
    }
    if (!footType) {
      refineQuestions.push('脚型');
    }

    const refineQuestion =
      refineQuestions.length > 0
        ? `如果你有${refineQuestions.slice(0, 2).join('或')}，我可以继续帮你精筛。`
        : undefined;

    return {
      action: 'recommend',
      assumption,
      refineQuestion,
    };
  }

  // 策略二：有场景但没有其他信息，也先推荐（降低表达成本）
  if (scenario) {
    const assumption = `先按${scenario}场景、中低预算、舒适百搭方向推荐，后续可根据预算、性别、鞋型继续精筛。`;

    return {
      action: 'recommend',
      assumption,
      refineQuestion: '如果你有明确预算、性别偏好或鞋型要求，我可以继续帮你精筛。',
    };
  }

  // 策略三：没有场景，但有其他明确信息（如鞋型、风格、偏好），也可以推荐
  if (otherInfoCount >= 2) {
    const assumptions: string[] = [];
    if (gender) assumptions.push(`${gender}款式`);
    if (shoeType) assumptions.push(shoeType);
    if (style) assumptions.push(`${style}风格`);
    if (preferences.length > 0) {
      assumptions.push(preferences.slice(0, 2).join('、'));
    }
    if (userGroup) assumptions.push(`适合${userGroup}`);

    const assumption = `先按${assumptions.join('、')}方向推荐，后续可根据使用场景继续精筛。`;

    return {
      action: 'recommend',
      assumption,
      refineQuestion: '如果你能告诉我主要用在什么场景（通勤、运动、旅行等），我可以推荐更合适的。',
    };
  }

  // 策略四：信息不足，先追问
  // 只有在完全没有方向时才追问
  const questions: string[] = [];

  if (!scenario && !shoeType && !style) {
    questions.push('你主要是通勤、上课、运动还是旅行穿？');
  }

  if (!budgetMax && !budgetLevel && !gender && !shoeType) {
    questions.push('预算大概是多少？有喜欢的鞋型吗（如小白鞋、运动鞋、乐福鞋等）？');
  }

  const nextQuestion = questions.length > 0 ? questions[0] : '你想买什么样的鞋子？可以告诉我使用场景、预算或喜欢的风格。';

  return {
    action: 'clarify',
    nextQuestion,
  };
}
