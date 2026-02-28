#!/usr/bin/env python3
"""
阿里云百炼 AI 摘要生成器
支持通义千问等模型
"""

import os
# 加载 .env 文件
from dotenv import load_dotenv
load_dotenv()

import json
import requests
from typing import Optional

# 阿里云百炼配置
DASHSCOPE_API_KEY = os.environ.get("DASHSCOPE_API_KEY", "")
DASHSCOPE_ENDPOINT = "https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation"

# 默认模型
DEFAULT_MODEL = "qwen-turbo"


class BailianSummarizer:
    """阿里云百炼 AI 摘要生成器"""
    
    def __init__(self, api_key: str = None, model: str = DEFAULT_MODEL):
        self.api_key = api_key or DASHSCOPE_API_KEY
        self.model = model
        self.enabled = bool(self.api_key)
        
        if self.enabled:
            print(f"✅ 阿里云百炼已启用 (模型: {self.model})")
        else:
            print("⚠️ 阿里云百炼未配置 (未设置 DASHSCOPE_API_KEY)")
    
    def summarize(self, title: str, content: str, max_length: int = 200) -> str:
        """
        生成文章摘要
        
        Args:
            title: 文章标题
            content: 文章内容
            max_length: 最大摘要长度
        
        Returns:
            AI 生成的摘要
        """
        if not self.enabled:
            return content[:max_length] + "..." if len(content) > max_length else content
        
        try:
            # 构建提示词
            prompt = f"""
请为以下文章生成一段简洁的中文摘要（不超过{max_length}字）：

标题：{title}

内容：{content[:2000]}...

请直接输出摘要，不需要任何额外说明。
"""
            
            # 调用阿里云百炼 API
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json"
            }
            
            payload = {
                "model": self.model,
                "input": {
                    "messages": [
                        {
                            "role": "user",
                            "content": prompt
                        }
                    ]
                },
                "parameters": {
                    "max_tokens": max_length * 2,
                    "temperature": 0.7
                }
            }
            
            response = requests.post(
                DASHSCOPE_ENDPOINT,
                headers=headers,
                json=payload,
                timeout=30
            )
            
            if response.status_code == 200:
                result = response.json()
                if "output" in result and "text" in result["output"]:
                    summary = result["output"]["text"].strip()
                    return summary[:max_length] + "..." if len(summary) > max_length else summary
            
            print(f"❌ API 调用失败: {response.status_code}")
            return content[:max_length] + "..." if len(content) > max_length else content
            
        except Exception as e:
            print(f"❌ 摘要生成错误: {e}")
            return content[:max_length] + "..." if len(content) > max_length else content
    
    def batch_summarize(self, articles: list) -> list:
        """
        批量生成摘要
        
        Args:
            articles: 文章列表，每篇包含 title 和 content
        
        Returns:
            更新后的文章列表
        """
        for i, article in enumerate(articles):
            if self.enabled:
                print(f"   生成摘要 [{i+1}/{len(articles)}]...")
            
            article["summary"] = self.summarize(
                article.get("title", ""),
                article.get("content", "") or article.get("summary", ""),
                max_length=200
            )
            article["is_ai_summary"] = self.enabled
        
        return articles


# ============ 测试 ============
if __name__ == "__main__":
    print("🧪 测试阿里云百炼摘要生成")
    print("=" * 60)
    
    summarizer = BailianSummarizer()
    
    if summarizer.enabled:
        test_article = {
            "title": "AI 技术最新突破",
            "content": """
            人工智能领域近日传来重大消息，多家科技公司宣布在大型语言模型方面取得突破性进展。
            新的模型在推理能力、数学计算和代码生成方面都有显著提升。
            专家预测，这将加速 AI 在各行各业的应用落地。
            """
        }
        
        summary = summarizer.summarize(test_article["title"], test_article["content"])
        print(f"\n原文摘要: {test_article['content'][:100]}...")
        print(f"\nAI 生成摘要: {summary}")
    else:
        print("\n请设置环境变量: export DASHSCOPE_API_KEY=your_api_key")
