# 导入操作系统模块，用于处理文件路径
import os
# 导入时间模块，用于记录分数创建时间
import time
# 导入 Flask 框架核心类
from flask import Flask, request, jsonify, send_from_directory
# 导入 CORS 扩展，允许跨域请求
from flask_cors import CORS

# 获取前端文件夹的绝对路径（backend 的上一级目录下的 frontend）
FRONTEND_DIR = os.path.join(os.path.dirname(__file__), '..', 'frontend')

# 创建 Flask 应用实例
app = Flask(__name__)
# 启用跨域资源共享，允许前端调用 API
CORS(app)

# 内存存储分数列表，重启后数据清空
scores_db = []
# 全局自增 ID 计数器，为每条记录分配唯一 ID
next_id = 1


# 根路由：返回前端主页面 index.html
@app.route('/')
def index():
    # 从前端目录发送 index.html 文件
    return send_from_directory(FRONTEND_DIR, 'index.html')


# 静态资源路由：提供 CSS 样式文件
@app.route('/style.css')
def serve_css():
    # 从前端目录发送 style.css 文件
    return send_from_directory(FRONTEND_DIR, 'style.css')


# 静态资源路由：提供 JavaScript 脚本文件
@app.route('/script.js')
def serve_js():
    # 从前端目录发送 script.js 文件
    return send_from_directory(FRONTEND_DIR, 'script.js')


# API：保存玩家分数
@app.route('/api/score', methods=['POST'])
def save_score():
    # 声明使用全局变量 next_id
    global next_id
    # 获取请求体中的 JSON 数据
    data = request.get_json()
    # 若请求体为空，返回 400 错误
    if not data:
        # 返回错误信息和状态码
        return jsonify({'error': '请求体不能为空'}), 400
    # 从数据中提取分数，默认为 0
    score = data.get('score', 0)
    # 从数据中提取玩家名称，默认为"匿名玩家"
    player = data.get('player', '匿名玩家')
    # 构建分数记录字典
    record = {
        # 记录唯一 ID
        'id': next_id,
        # 玩家名称
        'player': player,
        # 游戏得分
        'score': score,
        # 记录创建时间戳
        'create_time': time.time()
    }
    # ID 计数器自增，为下一条记录准备
    next_id += 1
    # 将记录追加到内存数据库
    scores_db.append(record)
    # 返回成功信息和保存的记录
    return jsonify({'message': '分数保存成功', 'record': record}), 201


# API：获取历史前 10 名最高分
@app.route('/api/scores', methods=['GET'])
def get_scores():
    # 按分数从高到低排序所有记录
    sorted_scores = sorted(scores_db, key=lambda x: x['score'], reverse=True)
    # 取前 10 条记录
    top_10 = sorted_scores[:10]
    # 返回前 10 名分数列表
    return jsonify({'scores': top_10})


# API：获取指定分数的当前排名
@app.route('/api/rank', methods=['GET'])
def get_rank():
    # 从查询参数中获取分数，默认为 0
    score = request.args.get('score', 0, type=int)
    # 按分数从高到低排序所有记录
    sorted_scores = sorted(scores_db, key=lambda x: x['score'], reverse=True)
    # 初始化排名为最后一名之后（即未上榜）
    rank = len(sorted_scores) + 1
    # 遍历排序后的记录，查找分数对应的排名
    for i, record in enumerate(sorted_scores):
        # 若当前记录分数小于等于查询分数，则排名为 i+1
        if record['score'] <= score:
            # 设置排名（第几名）
            rank = i + 1
            # 找到排名后跳出循环
            break
    # 若所有记录分数都低于查询分数，则排名为 1
    if sorted_scores and score > sorted_scores[0]['score']:
        # 分数超过最高分，排名第 1
        rank = 1
    # 返回排名和分数信息
    return jsonify({'rank': rank, 'score': score})


# 程序入口：直接运行此文件时启动服务器
if __name__ == '__main__':
    # 在 5000 端口启动 Flask 开发服务器
    app.run(host='0.0.0.0', port=5000, debug=True)
