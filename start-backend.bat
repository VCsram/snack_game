@echo off
REM 切换到 backend 目录
cd /d "%~dp0backend"
REM 显示安装依赖提示
echo 正在安装 Python 依赖...
REM 使用 pip 安装 requirements.txt 中的依赖包
pip install -r requirements.txt
REM 显示启动服务提示
echo 正在启动 Flask 后端服务（端口 5000）...
REM 启动 Flask 应用
python app.py
REM 若 Flask 异常退出，暂停窗口以便查看错误信息
pause
