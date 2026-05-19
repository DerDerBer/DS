import React, { useState } from 'react';
import { Message, UserNeed, RecommendResult } from './types';
import { extractNeed } from './extractNeed';
import { decideNextAction } from './decideNextAction';
import { recommendProducts } from './recommend';
import { generateReason } from './generateReason';
import { mockProducts } from './mockProducts';

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: '您好！我是您的鞋子导购助手，请告诉我您想买什么样的鞋子？',
      timestamp: Date.now(),
    },
  ]);
  const [userNeed, setUserNeed] = useState<UserNeed>({
    category: '鞋子',
    preferences: [],
    avoid: [],
    rawTextHistory: [],
    confidence: 0,
    missingSlots: [],
  });
  const [recommendations, setRecommendations] = useState<RecommendResult[]>([]);
  const [input, setInput] = useState('');
  const [useLocalExtract, setUseLocalExtract] = useState(false);

  // API 调用函数（带 fallback）
  const extractNeedWithAPI = async (userInput: string, previousNeed: UserNeed): Promise<UserNeed> => {
    try {
      const response = await fetch('/api/extract-need', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userInput, previousNeed }),
      });

      if (!response.ok) {
        throw new Error('API 调用失败');
      }

      const result = await response.json();

      if (result.useFallback) {
        throw new Error(result.error);
      }

      setUseLocalExtract(false);
      return result.data;
    } catch (error) {
      console.warn('DeepSeek API 调用失败，使用本地规则抽取:', error);
      setUseLocalExtract(true);
      return extractNeed(userInput, previousNeed);
    }
  };

  const handleSend = async () => {
    if (!input.trim()) return;

    // 1. 添加用户消息
    const userMessage: Message = {
      role: 'user',
      content: input,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, userMessage]);

    // 2. 抽取需求（使用 API，失败则 fallback 到本地规则）
    const updatedNeed = await extractNeedWithAPI(input, userNeed);
    setUserNeed(updatedNeed);

    // 3. 决定下一步动作
    const action = decideNextAction(updatedNeed);

    let assistantReply = '';

    if (action.action === 'clarify') {
      // 4. 追问模式（不清空已有推荐）
      assistantReply = action.nextQuestion || '请告诉我更多信息，比如使用场景、预算或喜欢的风格。';
      // 注意：不清空 recommendations，保留之前的推荐结果
    } else {
      // 5. 推荐模式
      const results = recommendProducts(updatedNeed, mockProducts);
      setRecommendations(results);

      if (results.length === 0) {
        assistantReply = '抱歉，暂时没有找到符合您需求的鞋子，您可以调整一下需求试试。';
      } else {
        // 显示推荐假设
        if (action.assumption) {
          assistantReply = `${action.assumption}\n\n`;
        }

        assistantReply += `根据您的需求，为您推荐以下${results.length}款鞋子：\n\n`;

        // 6. 为每个商品生成推荐理由（异步）
        for (let i = 0; i < results.length; i++) {
          const r = results[i];
          const reason = await generateReason(r, updatedNeed);
          assistantReply += `${i + 1}. ${r.product.name} - ¥${r.product.price}\n`;
          assistantReply += `   ${reason}\n`;
          assistantReply += `   匹配度：${r.score}分\n\n`;
        }

        // 添加精筛问题
        if (action.refineQuestion) {
          assistantReply += `\n${action.refineQuestion}`;
        }
      }
    }

    // 添加助手回复
    const assistantMessage: Message = {
      role: 'assistant',
      content: assistantReply,
      timestamp: Date.now(),
    };
    setMessages(prev => [...prev, assistantMessage]);

    setInput('');
  };

  return (
    <div className="flex h-screen bg-gray-50">
      {/* 左侧：对话区 */}
      <div className="flex-1 flex flex-col border-r border-gray-200 bg-white">
        <div className="p-4 border-b border-gray-200 bg-blue-600 text-white">
          <h1 className="text-xl font-bold">AI 购物助手</h1>
        </div>

        {/* 消息列表 */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[70%] rounded-lg px-4 py-2 ${
                  msg.role === 'user'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-800'
                }`}
              >
                <div className="whitespace-pre-wrap">{msg.content}</div>
              </div>
            </div>
          ))}
        </div>

        {/* 输入框 */}
        <div className="p-4 border-t border-gray-200">
          <div className="flex gap-2">
            <input
              type="text"
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyPress={e => e.key === 'Enter' && handleSend()}
              placeholder="输入您的需求..."
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              onClick={handleSend}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
            >
              发送
            </button>
          </div>
        </div>
      </div>

      {/* 右侧：需求槽位 + 推荐商品 */}
      <div className="w-96 overflow-y-auto p-4 space-y-4">
        {/* 需求槽位 */}
        <div className="bg-white rounded-lg shadow p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold text-gray-800">当前需求</h2>
            {useLocalExtract && (
              <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-1 rounded">
                本地规则
              </span>
            )}
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex">
              <span className="w-20 text-gray-500">场景：</span>
              <span className="font-medium">{userNeed.scenario || '未识别'}</span>
            </div>
            <div className="flex">
              <span className="w-20 text-gray-500">预算：</span>
              <span className="font-medium">
                {userNeed.budgetMax
                  ? `¥${userNeed.budgetMax}以内`
                  : userNeed.budgetLevel
                  ? { low: '低', middle: '中', high: '高', unknown: '未知' }[userNeed.budgetLevel]
                  : '未识别'}
              </span>
            </div>
            <div className="flex">
              <span className="w-20 text-gray-500">性别：</span>
              <span className="font-medium">{userNeed.gender || '未识别'}</span>
            </div>
            <div className="flex">
              <span className="w-20 text-gray-500">鞋型：</span>
              <span className="font-medium">{userNeed.shoeType || '未识别'}</span>
            </div>
            <div className="flex">
              <span className="w-20 text-gray-500">风格：</span>
              <span className="font-medium">{userNeed.style || '未识别'}</span>
            </div>
            {userNeed.preferences.length > 0 && (
              <div className="flex">
                <span className="w-20 text-gray-500">偏好：</span>
                <span className="font-medium">{userNeed.preferences.join('、')}</span>
              </div>
            )}
            {userNeed.avoid.length > 0 && (
              <div className="flex">
                <span className="w-20 text-gray-500">排除：</span>
                <span className="font-medium">{userNeed.avoid.join('、')}</span>
              </div>
            )}
            {userNeed.size && (
              <div className="flex">
                <span className="w-20 text-gray-500">尺码：</span>
                <span className="font-medium">{userNeed.size}码</span>
              </div>
            )}
            {userNeed.footType && (
              <div className="flex">
                <span className="w-20 text-gray-500">脚型：</span>
                <span className="font-medium">{userNeed.footType}</span>
              </div>
            )}
            <div className="flex items-center mt-3 pt-3 border-t">
              <span className="w-20 text-gray-500">完整度：</span>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <div className="flex-1 bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${userNeed.confidence}%` }}
                    ></div>
                  </div>
                  <span className="text-xs font-medium">{userNeed.confidence}%</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 推荐商品 */}
        {recommendations.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-lg font-bold text-gray-800">推荐商品</h2>
            {recommendations.map((rec, idx) => (
              <div key={rec.product.id} className="bg-white rounded-lg shadow p-4">
                <div className="flex gap-3">
                  <img
                    src={rec.product.image}
                    alt={rec.product.name}
                    className="w-20 h-20 rounded object-cover"
                  />
                  <div className="flex-1">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-gray-800">{rec.product.name}</h3>
                        <p className="text-xs text-gray-500">{rec.product.brand}</p>
                      </div>
                      <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                        #{idx + 1}
                      </span>
                    </div>
                    <div className="text-lg font-bold text-red-600 mt-1">
                      ¥{rec.product.price}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      {rec.product.shoeType} · {rec.product.gender}
                    </div>
                    <div className="text-xs text-gray-500 mt-1">
                      ⭐ {rec.product.rating} ({rec.product.reviewCount}人评价)
                    </div>

                    {/* 匹配原因 */}
                    {rec.matchedReasons.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-green-700 font-medium">✓ 匹配原因：</p>
                        <p className="text-xs text-gray-600 mt-1">
                          {rec.matchedReasons.slice(0, 3).join('，')}
                        </p>
                      </div>
                    )}

                    {/* 注意事项 */}
                    {rec.weaknesses.length > 0 && (
                      <div className="mt-2">
                        <p className="text-xs text-orange-700 font-medium">⚠ 注意事项：</p>
                        <p className="text-xs text-gray-600 mt-1">
                          {rec.weaknesses.slice(0, 2).join('，')}
                        </p>
                      </div>
                    )}

                    <div className="text-xs text-blue-600 mt-2">
                      匹配度：{rec.score}分
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
