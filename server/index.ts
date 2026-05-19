import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { extractNeedWithLLM } from './api/extractNeed';
import { generateReasonWithLLM } from './api/generateReason';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;
const DEEPSEEK_API_KEY = process.env.DEEPSEEK_API_KEY;

app.use(cors());
app.use(express.json());

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok' });
});

// 需求抽取接口
app.post('/api/extract-need', async (req, res) => {
  try {
    const { userInput, previousNeed } = req.body;

    if (!userInput) {
      return res.status(400).json({ error: '缺少 userInput 参数' });
    }

    if (!DEEPSEEK_API_KEY) {
      return res.status(500).json({
        error: 'DEEPSEEK_API_KEY 未配置',
        useFallback: true
      });
    }

    const extractedNeed = await extractNeedWithLLM(
      userInput,
      previousNeed,
      DEEPSEEK_API_KEY
    );

    res.json({ success: true, data: extractedNeed });
  } catch (error: any) {
    console.error('DeepSeek API 调用失败:', error);
    res.status(500).json({
      error: error.message,
      useFallback: true
    });
  }
});

// 推荐理由生成接口
app.post('/api/generate-reason', async (req, res) => {
  try {
    const { result, need } = req.body;

    if (!result || !need) {
      return res.status(400).json({ error: '缺少 result 或 need 参数' });
    }

    if (!DEEPSEEK_API_KEY) {
      return res.status(500).json({
        error: 'DEEPSEEK_API_KEY 未配置',
        useFallback: true
      });
    }

    const reason = await generateReasonWithLLM(
      result,
      need,
      DEEPSEEK_API_KEY
    );

    res.json({ success: true, reason });
  } catch (error: any) {
    console.error('DeepSeek 推荐理由生成失败:', error);
    res.status(500).json({
      error: error.message,
      useFallback: true
    });
  }
});

app.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
  console.log(`DeepSeek API Key: ${DEEPSEEK_API_KEY ? '已配置' : '未配置'}`);
});
