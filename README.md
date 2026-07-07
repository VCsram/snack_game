# 贪吃蛇小游戏

# 🐍 贪吃蛇游戏: Neon Blitz

[![GitCode 项目地址](https://img.shields.io/badge/GitCode-项目主页-1e80ff?logo=git)](https://gitcode.com/VCVC_VC/snake-game)
[![Python 版本](https://img.shields.io/badge/Python-3.7+-blue?logo=python)](https://www.python.org/)
[![Flask 框架](https://img.shields.io/badge/Flask-后端-000000?logo=flask)](https://flask.palletsprojects.com/)
[![JavaScript](https://img.shields.io/badge/JavaScript-游戏逻辑-F7DF1E?logo=javascript)](https://developer.mozilla.org/zh-CN/docs/Web/JavaScript)

## 项目介绍

这是一个经典的贪吃蛇小游戏，采用前后端分离架构。前端使用原生 HTML/CSS/JavaScript 实现游戏画面与交互，后端使用 Python Flask 提供静态文件服务和分数排行榜 API。

**霓虹炫酷版**特色：640×640 大地图、6 种特殊食物、粒子爆炸、蛇身尾迹光效、连击加分、无敌穿墙等丰富玩法，搭配赛博朋克风格霓虹视觉特效。

## 技术栈

| 层级   | 技术                          |
|--------|-------------------------------|
| 后端   | Python 3、Flask、Flask-CORS   |
| 前端   | HTML5、CSS3、JavaScript（原生）|
| 画布   | Canvas API                    |
| 存储   | 内存存储（服务重启后清空）     |

## 目录结构

```
snake-game/
├── backend/
│   ├── app.py              # Flask 后端主程序
│   └── requirements.txt    # Python 依赖列表
├── frontend/
│   ├── index.html          # 游戏主页面
│   ├── style.css           # 页面样式
│   └── script.js           # 游戏核心逻辑
├── start-backend.bat       # Windows 启动脚本
├── start-backend.sh        # Mac/Linux 启动脚本
└── README.md               # 项目说明文档
```

## 启动步骤

### 前置要求

- Python 3.7 或以上版本
- pip 包管理器

### Windows

1. 双击运行 `start-backend.bat`
2. 等待依赖安装完成，看到 `Running on http://0.0.0.0:5000` 提示
3. 打开浏览器，访问 [http://localhost:5000](http://localhost:5000)

### Mac / Linux

1. 在终端中赋予脚本执行权限：
   ```bash
   chmod +x start-backend.sh
   ```
2. 运行启动脚本：
   ```bash
   ./start-backend.sh
   ```
3. 打开浏览器，访问 [http://localhost:5000](http://localhost:5000)

## API 说明

后端运行在 `http://localhost:5000`，提供以下接口：

### 保存分数

- **URL**：`POST /api/score`
- **请求体**：
  ```json
  {
    "score": 100,
    "player": "张三"
  }
  ```
- **响应**（201）：
  ```json
  {
    "message": "分数保存成功",
    "record": {
      "id": 1,
      "player": "张三",
      "score": 100,
      "create_time": 1710000000.0
    }
  }
  ```

### 获取历史前 10 名

- **URL**：`GET /api/scores`
- **响应**（200）：
  ```json
  {
    "scores": [
      {
        "id": 1,
        "player": "张三",
        "score": 100,
        "create_time": 1710000000.0
      }
    ]
  }
  ```

### 获取当前排名

- **URL**：`GET /api/rank?score=100`
- **参数**：`score`（整数，查询该分数对应的排名）
- **响应**（200）：
  ```json
  {
    "rank": 1,
    "score": 100
  }
  ```

## 游戏操作说明

1. 在「玩家名称」输入框中填写你的名字（默认为"玩家"）
2. 点击「开始游戏」按钮开始
3. 使用键盘 **方向键**（↑ ↓ ← →）控制蛇的移动方向
4. **快速双击同一方向键**可触发加速，持续 3 秒（移动速度 ×2）
5. 地图上同时存在 **6 种食物**，收集它们获得不同效果
6. **连续快速吃食物**可触发连击，获得额外分数倍率
7. 蛇撞到墙壁或自己的身体：游戏结束（无敌状态除外）
8. 游戏结束后弹窗显示得分和排名，点击「重新开始」可再次游戏

## 食物图鉴

| 食物 | 效果 |
|------|------|
| 🔴 能量果 | +10 分，蛇身 +1 |
| ⭐ 黄金果 | +30 分，蛇身 +2 |
| 💎 钻石 | +50 分，5 秒无敌穿墙（从对面穿出） |
| 🍄 蘑菇 | +25 分，蛇身 -1（最短 3 节） |
| ⚡ 闪电果 | +15 分，触发 3 秒加速 |
| 🌈 彩虹果 | +20 分，随机触发惊喜效果 |

> 特殊食物会在 12 秒后消失，请及时收集！

## 游戏规则

- 画布大小：640×640 像素，网格 32×32，每格 20 像素
- 蛇初始长度：3 节，位于画布中央，向右移动
- 移动速度：每 130 毫秒移动一格
- 不能掉头（例如正在向右移动时不能直接向左转）
- 连击系统：2 秒内连续吃食物可叠加连击，提升分数倍率（最高 3 倍）
- 分数数据存储在内存中，重启后端服务后排行榜清空
