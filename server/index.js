require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { extractNeedWithLLM } = require('./deepseek');

const app = express();
const PORT = process.env.PORT || 3001;

// 中间件
app.use(cors());
app.use(express.json());

/**
 * POST /api/extract-need
 * 用户需求槽位抽取接口
 */
app.post('/api/extract-need', async (req, res) => {
  try {
    const { userInput, previousNeed } = req.body;

    if (!userInput) {
      return res.status(400).json({ error: 'userInput is required' });
    }

    // 调用 DeepSeek API
    const extractedNeed = await extractNeedWithLLM(userInput, previousNeed || {});

    res.json({
      success: true,
      data: extractedNeed,
    });
  } catch (error) {
    console.error('Extract need error:', error);
    res.status(500).json({
      success: false,
      error: error.message,
      fallback: true, // 提示前端使用 fallback
    });
  }
});

// 健康检查接口
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log(`API endpoint: http://localhost:${PORT}/api/extract-need`);
});
