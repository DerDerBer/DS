# DeepSeek API 接入说明

## 配置步骤

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

复制 `.env.example` 为 `.env`：

```bash
cp .env.example .env
```

编辑 `.env` 文件，填入你的 DeepSeek API Key：

```env
DEEPSEEK_API_KEY=your_actual_api_key_here
PORT=3001
```

### 3. 启动项目

同时启动前端和后端：

```bash
npm run dev:all
```

或者分别启动：

```bash
# 终端1：启动后端服务器
npm run server

# 终端2：启动前端
npm run dev
```

### 4. 访问应用

打开浏览器访问：http://localhost:5173/

## 工作原理

1. **前端**：用户输入 → 调用 `/api/extract-need` 接口
2. **后端**：接收请求 → 调用 DeepSeek API → 返回结构化需求
3. **Fallback**：如果 API 调用失败，自动使用本地规则抽取

## 状态指示

- 右侧需求面板会显示当前使用的抽取方式
- 如果显示"本地规则"标签，说明正在使用 fallback 模式

## 注意事项

- 确保 `.env` 文件中的 API Key 正确
- 不要将 `.env` 文件提交到 Git
- DeepSeek API 需要网络连接
