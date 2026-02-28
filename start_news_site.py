#!/usr/bin/env python3
"""
晓波智能资讯站 - 启动脚本
更新 RSS 并启动本地服务器
"""

import subprocess
import sys
import os

def main():
    print("=" * 60)
    print("🚀 晓波智能资讯站")
    print("=" * 60)
    
    # 1. 更新 RSS 内容
    print("\n📡 更新 RSS 聚合内容...")
    result = subprocess.run([sys.executable, "run_news_site.py"], cwd=os.path.dirname(__file__) or '.')
    
    if result.returncode != 0:
        print("⚠️  RSS 更新失败，继续...")
    
    # 2. 启动服务器（使用 simple_server.py）
    print("\n🌐 启动本地服务器...")
    print("   访问: http://localhost:9000")
    print("   停止: Ctrl+C")
    print("=" * 60)
    
    subprocess.run([sys.executable, "simple_server.py"], cwd=os.path.dirname(__file__) or '.')

if __name__ == "__main__":
    main()
