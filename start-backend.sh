#!/bin/bash
# 切换到脚本所在目录下的 backend 文件夹
cd "$(dirname "$0")/backend"
# 显示安装依赖提示
echo "正在安装 Python 依赖..."
# 使用 pip3 安装 requirements.txt 中的依赖包
pip3 install -r requirements.txt
# 显示启动服务提示
echo "正在启动 Flask 后端服务（端口 5000）..."
# 启动 Flask 应用
python3 app.py
