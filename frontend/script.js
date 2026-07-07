// 后端 API 基础地址
const API_BASE = 'http://localhost:5000';

// 画布宽度（像素），扩大地图
const CANVAS_SIZE = 640;
// 网格列数（格子数量）
const GRID_COLS = 32;
// 网格行数（格子数量）
const GRID_ROWS = 32;
// 每个格子的边长（像素）
const CELL_SIZE = CANVAS_SIZE / GRID_COLS;
// 游戏循环间隔时间（毫秒），正常速度
const GAME_SPEED = 130;
// 加速模式下的游戏循环间隔（毫秒）
const BOOST_SPEED = 65;
// 双击方向键判定时间窗口（毫秒）
const DOUBLE_TAP_THRESHOLD = 300;
// 加速持续时间（毫秒）
const BOOST_DURATION = 3000;
// 地图上同时存在的最大食物数量
const MAX_FOODS = 6;
// 特殊食物存在时间（毫秒），超时消失
const FOOD_LIFETIME = 12000;
// 连击判定时间窗口（毫秒）
const COMBO_WINDOW = 2000;

// 游戏状态枚举：等待开始
const STATE_WAITING = 'waiting';
// 游戏状态枚举：进行中
const STATE_PLAYING = 'playing';
// 游戏状态枚举：已结束
const STATE_OVER = 'over';

// 食物类型配置表，定义颜色、分数、效果和出现概率
const FOOD_TYPES = {
    // 普通能量果：基础食物
    normal: { color: '#ff3366', glow: '#ff6699', score: 10, grow: 1, prob: 0.40, name: '能量果', shape: 'circle' },
    // 黄金果：高分长大
    golden: { color: '#ffd700', glow: '#fff176', score: 30, grow: 2, prob: 0.18, name: '黄金果', shape: 'star' },
    // 钻石：高分 + 无敌穿越
    diamond: { color: '#00e5ff', glow: '#84ffff', score: 50, grow: 1, prob: 0.10, name: '钻石', shape: 'diamond', effect: 'invincible' },
    // 蘑菇：加分但缩短蛇身
    mushroom: { color: '#ea80fc', glow: '#e040fb', score: 25, grow: -1, prob: 0.14, name: '蘑菇', shape: 'mushroom' },
    // 闪电果：触发加速
    lightning: { color: '#ffea00', glow: '#ffff8d', score: 15, grow: 1, prob: 0.10, name: '闪电果', shape: 'bolt', effect: 'boost' },
    // 彩虹果：随机惊喜效果
    rainbow: { color: '#ff6ec7', glow: '#f48fb1', score: 20, grow: 1, prob: 0.08, name: '彩虹果', shape: 'rainbow', effect: 'random' }
};

// 获取画布 DOM 元素
const canvas = document.getElementById('game-canvas');
// 获取画布 2D 绘制上下文
const ctx = canvas.getContext('2d');
// 获取当前分数显示元素
const currentScoreEl = document.getElementById('current-score');
// 获取最高分显示元素
const highScoreEl = document.getElementById('high-score');
// 获取玩家名称输入框元素
const playerNameEl = document.getElementById('player-name');
// 获取开始游戏按钮元素
const startBtn = document.getElementById('start-btn');
// 获取游戏结束弹窗元素
const gameOverModal = document.getElementById('game-over-modal');
// 获取最终得分文字元素
const finalScoreText = document.getElementById('final-score-text');
// 获取排名文字元素
const rankText = document.getElementById('rank-text');
// 获取重新开始按钮元素
const restartBtn = document.getElementById('restart-btn');
// 获取速度状态显示元素
const speedStatusEl = document.getElementById('speed-status');
// 获取连击数显示元素
const comboStatusEl = document.getElementById('combo-status');
// 获取增益状态显示元素
const buffStatusEl = document.getElementById('buff-status');

// 当前游戏状态
let gameState = STATE_WAITING;
// 当前游戏得分
let score = 0;
// 历史最高分
let highScore = 0;
// 游戏逻辑循环定时器 ID
let gameLoop = null;
// 动画渲染帧 ID
let animFrameId = null;
// 当前游戏循环间隔
let currentGameSpeed = GAME_SPEED;
// 是否处于加速状态
let isBoosting = false;
// 加速结束定时器 ID
let boostTimer = null;
// 上一次方向键按下记录
let lastKeyTap = { key: null, time: 0 };
// 全局动画时间戳，用于光效脉动
let animTime = 0;

// 蛇身数组
let snake = [];
// 蛇当前移动方向
let direction = { x: 1, y: 0 };
// 蛇下一步移动方向
let nextDirection = { x: 1, y: 0 };
// 地图上所有食物数组
let foods = [];
// 粒子特效数组
let particles = [];
// 飘字特效数组（得分提示）
let floatingTexts = [];
// 蛇移动尾迹数组
let snakeTrail = [];

// 增益状态对象
let buffs = {
    // 无敌模式截止时间戳
    invincibleUntil: 0,
    // 分数倍率
    scoreMultiplier: 1,
    // 当前连击数
    combo: 0,
    // 上次吃食物时间戳
    lastEatTime: 0
};

// 页面加载完成后初始化
document.addEventListener('DOMContentLoaded', () => {
    // 从后端获取历史最高分
    fetchHighScore();
    // 启动动画渲染循环
    startRenderLoop();
    // 绑定开始按钮点击事件
    startBtn.addEventListener('click', startGame);
    // 绑定重新开始按钮点击事件
    restartBtn.addEventListener('click', restartGame);
    // 绑定键盘方向键事件
    document.addEventListener('keydown', handleKeydown);
});

// 从后端获取历史最高分
async function fetchHighScore() {
    // 尝试请求后端分数列表 API
    try {
        // 发送 GET 请求
        const response = await fetch(`${API_BASE}/api/scores`);
        // 解析 JSON 响应
        const data = await response.json();
        // 若有分数记录则取最高分
        if (data.scores && data.scores.length > 0) {
            // 更新最高分变量
            highScore = data.scores[0].score;
            // 更新页面显示
            highScoreEl.textContent = highScore;
        }
    } catch (error) {
        // 后端未启动时静默处理
        console.warn('获取最高分失败，请确认后端已启动：', error);
    }
}

// 启动 requestAnimationFrame 渲染循环
function startRenderLoop() {
    // 定义每帧渲染函数
    function frame(timestamp) {
        // 记录动画时间用于脉动效果
        animTime = timestamp;
        // 更新粒子位置与生命值
        updateParticles();
        // 更新飘字位置与透明度
        updateFloatingTexts();
        // 绘制完整画面
        draw();
        // 请求下一帧
        animFrameId = requestAnimationFrame(frame);
    }
    // 启动第一帧
    animFrameId = requestAnimationFrame(frame);
}

// 初始化蛇的位置和状态
function initSnake() {
    // 计算网格中心列坐标
    const centerX = Math.floor(GRID_COLS / 2);
    // 计算网格中心行坐标
    const centerY = Math.floor(GRID_ROWS / 2);
    // 蛇初始长度 3，位于地图中央
    snake = [
        { x: centerX, y: centerY },
        { x: centerX - 1, y: centerY },
        { x: centerX - 2, y: centerY }
    ];
    // 初始方向向右
    direction = { x: 1, y: 0 };
    // 下一步方向向右
    nextDirection = { x: 1, y: 0 };
    // 清空蛇尾迹
    snakeTrail = [];
}

// 获取所有被占用的格子坐标集合
function getOccupiedCells() {
    // 收集蛇身占用的格子
    const occupied = snake.map(s => `${s.x},${s.y}`);
    // 收集已有食物占用的格子
    foods.forEach(f => occupied.push(`${f.x},${f.y}`));
    // 返回占用列表
    return occupied;
}

// 按概率随机选取食物类型
function pickFoodType() {
    // 计算总概率权重
    const total = Object.values(FOOD_TYPES).reduce((s, t) => s + t.prob, 0);
    // 生成随机数
    let rand = Math.random() * total;
    // 遍历各类型按权重选取
    for (const [key, cfg] of Object.entries(FOOD_TYPES)) {
        // 减去当前类型权重
        rand -= cfg.prob;
        // 随机数落在此类型区间内则返回
        if (rand <= 0) return key;
    }
    // 兜底返回普通食物
    return 'normal';
}

// 在空位生成一个食物
function spawnOneFood() {
    // 获取已占用格子
    const occupied = getOccupiedCells();
    // 尝试最多 200 次找空位
    for (let i = 0; i < 200; i++) {
        // 随机列坐标
        const x = Math.floor(Math.random() * GRID_COLS);
        // 随机行坐标
        const y = Math.floor(Math.random() * GRID_ROWS);
        // 若该格子未被占用
        if (!occupied.includes(`${x},${y}`)) {
            // 随机选取食物类型
            const type = pickFoodType();
            // 将新食物加入数组
            foods.push({ x, y, type, bornAt: Date.now() });
            // 生成成功返回
            return;
        }
    }
}

// 补充食物至最大数量，并清理过期特殊食物
function maintainFoods() {
    // 过滤掉过期的特殊食物（普通食物不过期）
    foods = foods.filter(f => f.type === 'normal' || Date.now() - f.bornAt < FOOD_LIFETIME);
    // 循环补充食物直到达到上限
    while (foods.length < MAX_FOODS) spawnOneFood();
}

// 重置所有增益状态
function resetBuffs() {
    // 无敌截止时间归零
    buffs.invincibleUntil = 0;
    // 分数倍率恢复 1 倍
    buffs.scoreMultiplier = 1;
    // 连击数归零
    buffs.combo = 0;
    // 上次吃食物时间归零
    buffs.lastEatTime = 0;
    // 更新增益状态显示
    updateBuffStatus();
}

// 更新速度状态显示
function updateSpeedStatus() {
    // 若元素存在则更新
    if (speedStatusEl) {
        // 显示加速或常速文字
        speedStatusEl.textContent = isBoosting ? '⚡加速中' : '常速';
        // 切换加速高亮样式
        speedStatusEl.classList.toggle('boosting', isBoosting);
    }
}

// 更新连击状态显示
function updateComboStatus() {
    // 若元素存在则更新
    if (comboStatusEl) {
        // 有连击时显示连击数，否则显示"无"
        comboStatusEl.textContent = buffs.combo > 1 ? `×${buffs.combo}` : '—';
        // 连击大于 1 时添加高亮样式
        comboStatusEl.classList.toggle('combo-active', buffs.combo > 1);
    }
}

// 更新增益状态显示
function updateBuffStatus() {
    // 若元素不存在则跳过
    if (!buffStatusEl) return;
    // 收集当前激活的增益标签
    const tags = [];
    // 若处于无敌状态
    if (Date.now() < buffs.invincibleUntil) tags.push('🛡无敌');
    // 若分数倍率大于 1
    if (buffs.scoreMultiplier > 1) tags.push(`✨${buffs.scoreMultiplier}x分`);
    // 显示增益标签或"无"
    buffStatusEl.textContent = tags.length ? tags.join(' ') : '—';
    // 有增益时添加高亮样式
    buffStatusEl.classList.toggle('buff-active', tags.length > 0);
}

// 动态调整游戏循环速度
function setGameLoopSpeed(speed) {
    // 记录当前速度
    currentGameSpeed = speed;
    // 游戏进行中才重建定时器
    if (gameState === STATE_PLAYING && gameLoop) {
        // 清除旧定时器
        clearInterval(gameLoop);
        // 以新速度启动
        gameLoop = setInterval(gameTick, currentGameSpeed);
    }
}

// 关闭加速
function deactivateBoost() {
    // 标记非加速
    isBoosting = false;
    // 恢复常速
    setGameLoopSpeed(GAME_SPEED);
    // 更新速度显示
    updateSpeedStatus();
    // 清除加速定时器
    if (boostTimer) { clearTimeout(boostTimer); boostTimer = null; }
}

// 激活加速
function activateBoost() {
    // 已在加速中则延长持续时间
    if (isBoosting) {
        // 重置加速结束定时器
        clearTimeout(boostTimer);
        // 延长 3 秒
        boostTimer = setTimeout(deactivateBoost, BOOST_DURATION);
        // 直接返回
        return;
    }
    // 标记加速中
    isBoosting = true;
    // 切换为加速间隔
    setGameLoopSpeed(BOOST_SPEED);
    // 更新速度显示
    updateSpeedStatus();
    // 设置加速结束定时器
    boostTimer = setTimeout(deactivateBoost, BOOST_DURATION);
    // 在蛇头位置生成黄色闪电粒子
    spawnParticles(snake[0].x, snake[0].y, '#ffea00', 20);
}

// 生成粒子爆炸特效
function spawnParticles(gx, gy, color, count) {
    // 计算格子中心像素坐标
    const cx = gx * CELL_SIZE + CELL_SIZE / 2;
    // 计算格子中心像素坐标
    const cy = gy * CELL_SIZE + CELL_SIZE / 2;
    // 循环创建多个粒子
    for (let i = 0; i < count; i++) {
        // 随机扩散角度
        const angle = Math.random() * Math.PI * 2;
        // 随机扩散速度
        const speed = Math.random() * 4 + 2;
        // 将粒子加入数组
        particles.push({
            x: cx, y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            life: 1,
            decay: Math.random() * 0.03 + 0.02,
            color,
            size: Math.random() * 4 + 2
        });
    }
}

// 生成飘字得分提示
function spawnFloatingText(gx, gy, text, color) {
    // 添加飘字对象
    floatingTexts.push({
        x: gx * CELL_SIZE + CELL_SIZE / 2,
        y: gy * CELL_SIZE,
        text,
        color,
        life: 1,
        vy: -1.5
    });
}

// 更新粒子状态（每帧调用）
function updateParticles() {
    // 遍历并更新每个粒子
    particles = particles.filter(p => {
        // 移动粒子位置
        p.x += p.vx;
        // 移动粒子位置
        p.y += p.vy;
        // 衰减速度
        p.vx *= 0.96;
        // 衰减速度
        p.vy *= 0.96;
        // 减少生命值
        p.life -= p.decay;
        // 保留仍存活的粒子
        return p.life > 0;
    });
}

// 更新飘字状态（每帧调用）
function updateFloatingTexts() {
    // 遍历并更新每个飘字
    floatingTexts = floatingTexts.filter(t => {
        // 向上飘动
        t.y += t.vy;
        // 减少透明度
        t.life -= 0.02;
        // 保留仍可见的飘字
        return t.life > 0;
    });
}

// 判断是否处于无敌状态
function isInvincible() {
    // 比较当前时间与无敌截止时间
    return Date.now() < buffs.invincibleUntil;
}

// 激活无敌模式
function activateInvincible(duration = 4000) {
    // 设置无敌截止时间
    buffs.invincibleUntil = Date.now() + duration;
    // 更新增益显示
    updateBuffStatus();
    // 生成蓝色护盾粒子
    spawnParticles(snake[0].x, snake[0].y, '#00e5ff', 30);
}

// 处理吃到食物的逻辑
function eatFood(food, index) {
    // 获取食物类型配置
    const cfg = FOOD_TYPES[food.type];
    // 判断是否在连击时间窗口内
    const now = Date.now();
    // 若在连击窗口内则连击数加 1，否则重置为 1
    buffs.combo = (now - buffs.lastEatTime < COMBO_WINDOW) ? buffs.combo + 1 : 1;
    // 记录本次吃食物时间
    buffs.lastEatTime = now;
    // 连击大于 1 时提升分数倍率（最高 3 倍）
    buffs.scoreMultiplier = Math.min(3, 1 + Math.floor(buffs.combo / 3) * 0.5);
    // 计算实际得分（基础分 × 倍率 × 连击加成）
    const earned = Math.round(cfg.score * buffs.scoreMultiplier * (1 + (buffs.combo - 1) * 0.1));
    // 累加得分
    score += earned;
    // 更新分数显示
    currentScoreEl.textContent = score;
    // 更新最高分
    if (score > highScore) { highScore = score; highScoreEl.textContent = highScore; }
    // 生成得分飘字
    spawnFloatingText(food.x, food.y, `+${earned}`, cfg.color);
    // 生成对应颜色的粒子爆炸
    spawnParticles(food.x, food.y, cfg.glow, 25);
    // 根据 grow 值调整蛇身长度
    if (cfg.grow > 0) {
        // 正向增长：在尾部添加若干节
        for (let g = 1; g < cfg.grow; g++) {
            // 复制最后一节坐标作为新尾节
            snake.push({ ...snake[snake.length - 1] });
        }
    } else if (cfg.grow < 0 && snake.length > 3) {
        // 负向增长：缩短蛇身（最少保留 3 节）
        for (let g = 0; g < Math.abs(cfg.grow) && snake.length > 3; g++) snake.pop();
    }
    // 处理食物特殊效果
    if (cfg.effect === 'invincible') activateInvincible(5000);
    // 闪电果触发加速
    if (cfg.effect === 'boost') activateBoost();
    // 彩虹果随机触发一种效果
    if (cfg.effect === 'random') {
        // 随机效果列表
        const effects = ['invincible', 'boost', 'score'];
        // 随机选取一种
        const pick = effects[Math.floor(Math.random() * effects.length)];
        // 无敌效果
        if (pick === 'invincible') activateInvincible(3000);
        // 加速效果
        if (pick === 'boost') activateBoost();
        // 额外加分效果
        if (pick === 'score') { score += 30; currentScoreEl.textContent = score; spawnFloatingText(food.x, food.y, '+30 惊喜!', '#ff6ec7'); }
    }
    // 从食物数组中移除被吃食物
    foods.splice(index, 1);
    // 补充新食物
    maintainFoods();
    // 更新连击和增益显示
    updateComboStatus();
    updateBuffStatus();
}

// 开始游戏
function startGame() {
    // 已在游戏中则忽略
    if (gameState === STATE_PLAYING) return;
    // 重置加速
    deactivateBoost();
    // 重置双击记录
    lastKeyTap = { key: null, time: 0 };
    // 重置增益
    resetBuffs();
    // 清空特效
    particles = [];
    floatingTexts = [];
    foods = [];
    // 重置得分
    score = 0;
    currentScoreEl.textContent = score;
    // 初始化蛇
    initSnake();
    // 生成初始食物
    maintainFoods();
    // 设置游戏状态
    gameState = STATE_PLAYING;
    // 隐藏结束弹窗
    gameOverModal.classList.add('hidden');
    // 禁用开始按钮和名称输入
    startBtn.disabled = true;
    playerNameEl.disabled = true;
    // 清除旧逻辑循环
    if (gameLoop) clearInterval(gameLoop);
    // 恢复常速
    currentGameSpeed = GAME_SPEED;
    updateSpeedStatus();
    updateComboStatus();
    // 启动游戏逻辑循环
    gameLoop = setInterval(gameTick, currentGameSpeed);
}

// 重新开始游戏
function restartGame() {
    // 隐藏弹窗
    gameOverModal.classList.add('hidden');
    // 重置状态
    gameState = STATE_WAITING;
    // 启用按钮
    startBtn.disabled = false;
    playerNameEl.disabled = false;
    // 开始新局
    startGame();
}

// 游戏逻辑每帧
function gameTick() {
    // 非游戏中则跳过
    if (gameState !== STATE_PLAYING) return;
    // 应用方向缓冲
    direction = { ...nextDirection };
    // 获取蛇头
    const head = snake[0];
    // 计算新蛇头坐标
    let newX = head.x + direction.x;
    let newY = head.y + direction.y;
    // 无敌模式下穿墙（从对面出现）
    if (isInvincible()) {
        // 左墙穿出右墙
        if (newX < 0) newX = GRID_COLS - 1;
        // 右墙穿出左墙
        if (newX >= GRID_COLS) newX = 0;
        // 上墙穿出下墙
        if (newY < 0) newY = GRID_ROWS - 1;
        // 下墙穿出上墙
        if (newY >= GRID_ROWS) newY = 0;
    } else {
        // 非无敌撞墙则游戏结束
        if (newX < 0 || newX >= GRID_COLS || newY < 0 || newY >= GRID_ROWS) { endGame(); return; }
    }
    // 非无敌撞自身则游戏结束
    if (!isInvincible() && snake.some(s => s.x === newX && s.y === newY)) { endGame(); return; }
    // 插入新蛇头
    snake.unshift({ x: newX, y: newY });
    // 记录尾迹（蛇头位置）
    snakeTrail.unshift({ x: newX, y: newY, life: 1 });
    // 尾迹最多保留 12 个点
    if (snakeTrail.length > 12) snakeTrail.pop();
    // 衰减尾迹生命值
    snakeTrail.forEach(t => t.life *= 0.85);
    // 检测是否吃到食物
    const foodIndex = foods.findIndex(f => f.x === newX && f.y === newY);
    // 吃到食物
    if (foodIndex !== -1) {
        // 处理吃食物逻辑
        eatFood(foods[foodIndex], foodIndex);
    } else {
        // 没吃到则移除蛇尾
        snake.pop();
    }
    // 更新增益显示（无敌倒计时）
    updateBuffStatus();
}

// 绘制动态霓虹背景
function drawBackground() {
    // 创建径向渐变作为底光
    const grad = ctx.createRadialGradient(
        CANVAS_SIZE / 2, CANVAS_SIZE / 2, 0,
        CANVAS_SIZE / 2, CANVAS_SIZE / 2, CANVAS_SIZE * 0.7
    );
    // 中心微亮
    grad.addColorStop(0, '#0d1b2a');
    // 边缘更暗
    grad.addColorStop(1, '#050510');
    // 填充背景
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    // 绘制脉动霓虹网格
    const pulse = 0.15 + Math.sin(animTime * 0.003) * 0.1;
    // 设置网格线颜色（半透明青色）
    ctx.strokeStyle = `rgba(0, 229, 255, ${pulse})`;
    // 网格线宽度
    ctx.lineWidth = 0.5;
    // 绘制竖线
    for (let i = 0; i <= GRID_COLS; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL_SIZE, 0);
        ctx.lineTo(i * CELL_SIZE, CANVAS_SIZE);
        ctx.stroke();
    }
    // 绘制横线
    for (let j = 0; j <= GRID_ROWS; j++) {
        ctx.beginPath();
        ctx.moveTo(0, j * CELL_SIZE);
        ctx.lineTo(CANVAS_SIZE, j * CELL_SIZE);
        ctx.stroke();
    }
}

// 绘制蛇身尾迹光效
function drawTrail() {
    // 遍历尾迹点
    snakeTrail.forEach(t => {
        // 跳过生命值过低的点
        if (t.life < 0.1) return;
        // 设置尾迹发光颜色
        ctx.fillStyle = `rgba(102, 255, 102, ${t.life * 0.3})`;
        // 绘制尾迹光斑
        ctx.beginPath();
        ctx.arc(t.x * CELL_SIZE + CELL_SIZE / 2, t.y * CELL_SIZE + CELL_SIZE / 2, CELL_SIZE * 0.6 * t.life, 0, Math.PI * 2);
        ctx.fill();
    });
}

// 绘制食物（带光晕脉动）
function drawFoods() {
    // 遍历所有食物
    foods.forEach(f => {
        // 获取食物配置
        const cfg = FOOD_TYPES[f.type];
        // 计算脉动相位
        const pulse = 0.7 + Math.sin(animTime * 0.005 + f.x) * 0.3;
        // 计算像素坐标
        const px = f.x * CELL_SIZE;
        const py = f.y * CELL_SIZE;
        const cx = px + CELL_SIZE / 2;
        const cy = py + CELL_SIZE / 2;
        // 绘制外圈光晕
        ctx.shadowBlur = 15 * pulse;
        ctx.shadowColor = cfg.glow;
        // 绘制食物本体
        ctx.fillStyle = cfg.color;
        // 根据形状类型绘制不同图形
        if (cfg.shape === 'circle') {
            // 圆形能量果
            ctx.beginPath();
            ctx.arc(cx, cy, CELL_SIZE * 0.35 * pulse, 0, Math.PI * 2);
            ctx.fill();
        } else if (cfg.shape === 'star') {
            // 星形黄金果
            drawStar(cx, cy, 5, CELL_SIZE * 0.38 * pulse, CELL_SIZE * 0.18 * pulse);
            ctx.fill();
        } else if (cfg.shape === 'diamond') {
            // 菱形钻石
            ctx.beginPath();
            ctx.moveTo(cx, cy - CELL_SIZE * 0.4 * pulse);
            ctx.lineTo(cx + CELL_SIZE * 0.3 * pulse, cy);
            ctx.lineTo(cx, cy + CELL_SIZE * 0.4 * pulse);
            ctx.lineTo(cx - CELL_SIZE * 0.3 * pulse, cy);
            ctx.closePath();
            ctx.fill();
        } else if (cfg.shape === 'mushroom') {
            // 蘑菇形（圆帽 + 柱）
            ctx.beginPath();
            ctx.arc(cx, cy - 2, CELL_SIZE * 0.3 * pulse, Math.PI, 0);
            ctx.fill();
            ctx.fillRect(cx - CELL_SIZE * 0.12, cy - 2, CELL_SIZE * 0.24, CELL_SIZE * 0.25);
        } else if (cfg.shape === 'bolt') {
            // 闪电形
            ctx.beginPath();
            ctx.moveTo(cx + 2, cy - CELL_SIZE * 0.35);
            ctx.lineTo(cx - 4, cy + 2);
            ctx.lineTo(cx + 1, cy + 2);
            ctx.lineTo(cx - 2, cy + CELL_SIZE * 0.35);
            ctx.lineTo(cx + 5, cy - 2);
            ctx.lineTo(cx, cy - 2);
            ctx.closePath();
            ctx.fill();
        } else if (cfg.shape === 'rainbow') {
            // 彩虹色圆（色相随时间旋转）
            const hue = (animTime * 0.2 + f.x * 30) % 360;
            ctx.fillStyle = `hsl(${hue}, 100%, 65%)`;
            ctx.shadowColor = `hsl(${hue}, 100%, 75%)`;
            ctx.beginPath();
            ctx.arc(cx, cy, CELL_SIZE * 0.35 * pulse, 0, Math.PI * 2);
            ctx.fill();
        }
        // 关闭阴影以免影响后续绘制
        ctx.shadowBlur = 0;
        // 特殊食物显示剩余时间进度环
        if (f.type !== 'normal') {
            // 计算剩余时间比例
            const remain = 1 - (Date.now() - f.bornAt) / FOOD_LIFETIME;
            // 若仍有剩余时间
            if (remain > 0) {
                // 绘制倒计时弧线
                ctx.strokeStyle = `rgba(255,255,255,${remain * 0.6})`;
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(cx, cy, CELL_SIZE * 0.45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remain);
                ctx.stroke();
            }
        }
    });
}

// 绘制星形路径
function drawStar(cx, cy, spikes, outerR, innerR) {
    // 起始角度
    let rot = Math.PI / 2 * 3;
    // 每个尖角的角度步进
    const step = Math.PI / spikes;
    // 移动到第一个点
    ctx.beginPath();
    ctx.moveTo(cx, cy - outerR);
    // 循环绘制星形各顶点
    for (let i = 0; i < spikes; i++) {
        // 外顶点
        ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
        rot += step;
        // 内顶点
        ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
        rot += step;
    }
    // 闭合路径
    ctx.closePath();
}

// 绘制蛇身（霓虹发光体）
function drawSnake() {
    // 是否无敌（影响配色）
    const inv = isInvincible();
    // 遍历蛇身各节
    snake.forEach((seg, i) => {
        // 计算像素坐标
        const px = seg.x * CELL_SIZE + 1;
        const py = seg.y * CELL_SIZE + 1;
        const size = CELL_SIZE - 2;
        // 蛇头使用最亮色，尾部渐暗
        const brightness = 1 - (i / snake.length) * 0.4;
        // 无敌时色相随时间旋转（彩虹蛇）
        if (inv) {
            const hue = (animTime * 0.3 + i * 20) % 360;
            ctx.fillStyle = `hsl(${hue}, 100%, ${50 + brightness * 20}%)`;
            ctx.shadowBlur = 12;
            ctx.shadowColor = `hsl(${hue}, 100%, 70%)`;
        } else if (i === 0) {
            // 蛇头亮绿色发光
            ctx.fillStyle = '#66ff66';
            ctx.shadowBlur = 15;
            ctx.shadowColor = '#00ff88';
        } else {
            // 蛇身渐变绿色
            ctx.fillStyle = `rgba(76, 175, 80, ${brightness})`;
            ctx.shadowBlur = 6;
            ctx.shadowColor = '#4caf50';
        }
        // 绘制圆角蛇节
        roundRect(px, py, size, size, 4);
        ctx.fill();
        // 蛇头绘制眼睛
        if (i === 0) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#0a0a1a';
            // 根据方向计算眼睛偏移
            const eyeOffX = direction.x * 3;
            const eyeOffY = direction.y * 3;
            // 左眼
            ctx.beginPath();
            ctx.arc(px + size * 0.35 + eyeOffX, py + size * 0.35 + eyeOffY, 2.5, 0, Math.PI * 2);
            ctx.fill();
            // 右眼
            ctx.beginPath();
            ctx.arc(px + size * 0.65 + eyeOffX, py + size * 0.35 + eyeOffY, 2.5, 0, Math.PI * 2);
            ctx.fill();
        }
        // 重置阴影
        ctx.shadowBlur = 0;
    });
}

// 绘制圆角矩形路径
function roundRect(x, y, w, h, r) {
    // 开始新路径
    ctx.beginPath();
    // 绘制圆角矩形
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

// 绘制粒子特效
function drawParticles() {
    // 遍历所有粒子
    particles.forEach(p => {
        // 设置粒子颜色和透明度
        ctx.globalAlpha = p.life;
        ctx.fillStyle = p.color;
        // 设置粒子发光
        ctx.shadowBlur = 8;
        ctx.shadowColor = p.color;
        // 绘制粒子圆点
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * p.life, 0, Math.PI * 2);
        ctx.fill();
    });
    // 恢复不透明度和阴影
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
}

// 绘制飘字特效
function drawFloatingTexts() {
    // 遍历所有飘字
    floatingTexts.forEach(t => {
        // 设置透明度
        ctx.globalAlpha = t.life;
        // 设置颜色
        ctx.fillStyle = t.color;
        // 设置字体
        ctx.font = 'bold 14px Microsoft YaHei';
        // 居中对齐
        ctx.textAlign = 'center';
        // 设置发光
        ctx.shadowBlur = 6;
        ctx.shadowColor = t.color;
        // 绘制文字
        ctx.fillText(t.text, t.x, t.y);
    });
    // 恢复状态
    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;
}

// 绘制边框光效（加速或无敌时增强）
function drawBorderGlow() {
    // 加速或无敌时绘制边框光晕
    if (isBoosting || isInvincible()) {
        // 计算脉动强度
        const intensity = 0.4 + Math.sin(animTime * 0.008) * 0.3;
        // 设置光晕颜色
        ctx.strokeStyle = isInvincible()
            ? `rgba(0, 229, 255, ${intensity})`
            : `rgba(255, 234, 0, ${intensity})`;
        // 光晕线宽
        ctx.lineWidth = 4;
        // 绘制光晕边框
        ctx.strokeRect(2, 2, CANVAS_SIZE - 4, CANVAS_SIZE - 4);
    }
}

// 主绘制函数（每帧调用）
function draw() {
    // 绘制动态背景
    drawBackground();
    // 绘制蛇尾迹
    drawTrail();
    // 绘制食物
    drawFoods();
    // 绘制蛇身
    drawSnake();
    // 绘制粒子
    drawParticles();
    // 绘制飘字
    drawFloatingTexts();
    // 绘制边框光效
    drawBorderGlow();
    // 等待开始状态显示提示
    if (gameState === STATE_WAITING) {
        // 半透明遮罩
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        // 提示文字
        ctx.fillStyle = '#66ff66';
        ctx.font = '22px Microsoft YaHei';
        ctx.textAlign = 'center';
        ctx.shadowBlur = 10;
        ctx.shadowColor = '#66ff66';
        ctx.fillText('点击「开始游戏」按钮', CANVAS_SIZE / 2, CANVAS_SIZE / 2 - 10);
        ctx.font = '16px Microsoft YaHei';
        ctx.fillStyle = '#a8e6a3';
        ctx.shadowBlur = 0;
        ctx.fillText('收集多彩食物，触发炫酷特效！', CANVAS_SIZE / 2, CANVAS_SIZE / 2 + 20);
    }
}

// 检测双击加速
function checkDoubleTapBoost(key) {
    // 当前时间
    const now = Date.now();
    // 判断是否双击
    if (lastKeyTap.key === key && now - lastKeyTap.time < DOUBLE_TAP_THRESHOLD) activateBoost();
    // 更新记录
    lastKeyTap = { key, time: now };
}

// 处理键盘输入
function handleKeydown(event) {
    // 非游戏中忽略
    if (gameState !== STATE_PLAYING) return;
    // 方向键处理
    switch (event.key) {
        case 'ArrowUp':
            if (direction.y !== 1) nextDirection = { x: 0, y: -1 };
            checkDoubleTapBoost(event.key);
            event.preventDefault();
            break;
        case 'ArrowDown':
            if (direction.y !== -1) nextDirection = { x: 0, y: 1 };
            checkDoubleTapBoost(event.key);
            event.preventDefault();
            break;
        case 'ArrowLeft':
            if (direction.x !== 1) nextDirection = { x: -1, y: 0 };
            checkDoubleTapBoost(event.key);
            event.preventDefault();
            break;
        case 'ArrowRight':
            if (direction.x !== -1) nextDirection = { x: 1, y: 0 };
            checkDoubleTapBoost(event.key);
            event.preventDefault();
            break;
    }
}

// 游戏结束
function endGame() {
    // 设为结束状态
    gameState = STATE_OVER;
    // 关闭加速
    deactivateBoost();
    // 清除逻辑循环
    if (gameLoop) { clearInterval(gameLoop); gameLoop = null; }
    // 启用按钮
    startBtn.disabled = false;
    playerNameEl.disabled = false;
    // 生成大范围爆炸粒子庆祝/告别
    snake.forEach((s, i) => {
        setTimeout(() => spawnParticles(s.x, s.y, i === 0 ? '#66ff66' : '#4caf50', 15), i * 50);
    });
    // 更新弹窗得分
    finalScoreText.textContent = `得分：${score}`;
    // 显示弹窗
    gameOverModal.classList.remove('hidden');
    // 保存分数
    saveScoreAndShowRank();
}

// 保存分数并显示排名
async function saveScoreAndShowRank() {
    // 获取玩家名
    const player = playerNameEl.value.trim() || '玩家';
    // 请求后端
    try {
        await fetch(`${API_BASE}/api/score`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ score, player })
        });
        const rankResponse = await fetch(`${API_BASE}/api/rank?score=${score}`);
        const rankData = await rankResponse.json();
        rankText.textContent = `当前排名：第 ${rankData.rank} 名`;
        fetchHighScore();
    } catch (error) {
        rankText.textContent = '排名获取失败，请确认后端已启动';
        console.warn('保存分数失败：', error);
    }
}
