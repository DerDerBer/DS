/**
 * 用户买鞋需求槽位
 * 用于存储从用户输入中抽取的需求信息
 */
export interface UserNeed {
  category: string; // 固定为"鞋子"
  scenario?: string; // 使用场景：通勤、上班、运动、旅行、上课、约会、日常
  budgetMin?: number; // 最低预算
  budgetMax?: number; // 最高预算
  budgetLevel?: 'low' | 'middle' | 'high' | 'unknown'; // 预算档位
  gender?: '女生' | '男生' | '不限'; // 性别
  userGroup?: string; // 用户群体：学生、上班族、旅行人群、运动人群
  shoeType?: string; // 鞋型：运动鞋、小白鞋、乐福鞋、帆布鞋、老爹鞋、休闲鞋
  style?: string; // 风格：百搭、简约、通勤、甜美、运动、显高
  preferences: string[]; // 功能偏好：轻便、舒适、防滑、透气、软底、增高、不磨脚
  avoid: string[]; // 排除条件：不要高跟、不要太硬、不要显脚大、不要厚重
  size?: string; // 尺码
  footType?: string; // 脚型：宽脚、脚背高、正常
  rawTextHistory: string[]; // 用户历史输入文本
  confidence: number; // 需求完整度 0-100
  missingSlots: string[]; // 缺失的关键字段
}

/**
 * 鞋子商品信息
 */
export interface Product {
  id: string;
  name: string;
  category: string; // 固定为"鞋子"
  shoeType: string; // 鞋型
  price: number;
  brand: string; // 虚拟品牌名
  gender: '女生' | '男生' | '不限';
  scenarios: string[]; // 适用场景
  styles: string[]; // 风格标签
  features: string[]; // 功能特性
  tags: string[]; // 其他标签
  suitableFootTypes: string[]; // 适合的脚型
  sizes: string[]; // 可选尺码
  rating: number; // 评分 0-5
  reviewCount: number; // 评价数
  sellingPoints: string[]; // 卖点
  image: string; // 图片 URL
}

/**
 * 推荐结果
 * 包含商品、匹配分数、匹配原因和不足之处
 */
export interface RecommendResult {
  product: Product;
  score: number; // 匹配分数
  matchedReasons: string[]; // 匹配原因列表
  weaknesses: string[]; // 不足之处
  reasonText: string; // 推荐理由文本
}

/**
 * 对话消息
 */
export interface Message {
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

/**
 * 系统下一步动作
 * recommend: 直接推荐商品
 * clarify: 需要追问澄清
 */
export interface NextAction {
  action: 'recommend' | 'clarify';
  nextQuestion?: string; // 下一个追问问题
  assumption?: string; // 系统做出的假设
  refineQuestion?: string; // 精筛问题
}
