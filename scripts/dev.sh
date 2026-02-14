#!/bin/bash

# 微信聊天记录生成器 - 开发环境启动脚本

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"

cd "$PROJECT_DIR" || exit 1

# 确保日志目录存在
mkdir -p "$PROJECT_DIR/logs"

# 启动开发服务器
echo "启动开发服务器..."
npm run dev
