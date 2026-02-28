#!/usr/bin/env python3
"""
AI 智能分类器
用LLM对文章进行精准三级分类和标签生成
"""

import os
# 加载 .env 文件
from dotenv import load_dotenv
load_dotenv()

import json
import requests
from typing import Dict, List, Optional

# 阿里云百炼配置
DASHSCOPE_API_KEY = os.environ.get("DASHSCOPE_API_KEY", "")
DASHSCOPE_ENDPOINT = "https://dashscope.aliyuncs.com/api/v1/services/aigc/text-generation/generation"

# 默认模型
DEFAULT_MODEL = "qwen-turbo"

# 预定义分类体系
CATEGORY_SYSTEM = """
你是一个专业的新闻分类专家。请对文章进行精准的三级分类：

【一级分类】（选择最匹配的领域）
- AI科技：大模型、AI应用、机器人、智能硬件
- 金融财经：股市、投资、宏观经济、公司财报
- 政策政务：政府政策、法规监管、国际关系
- 创业商业：融资并购、商业模式、市场动态
- 消费生活：汽车、房产、消费电子、生活方式

【二级分类】（细分领域）
从以下选项中选择最匹配的：
- 大模型（GPT、Claude、Llama等）
- 具身智能（机器人、自动驾驶）
- AI应用（ChatGPT、Midjourney等）
- 芯片算力（英伟达、AMD、芯片短缺）
- 投融资（融资、IPO、投资趋势）
- 政策法规（反垄断、数据隐私、AI监管）
- 国际格局（中美关系、全球竞争）
- 商业战略（裁员、转型、组织变革）
- 产品发布（新品发布、价格调整）
- 市场分析（行业报告、趋势预测）

【实体标签】（提取关键实体）
提取文章中提到的：
- 公司/品牌：OpenAI、特斯拉、英伟达等
- 产品/技术：GPT-4、Transformer等
- 人物：CEO、科学家、政策制定者等
- 地点：美国、中国、欧盟等

【输出格式】
请用JSON格式输出：
{
    "level1": "一级分类",
    "level2": "二级分类（最多2个，用逗号分隔）",
    "tags": "实体标签（最多5个，用逗号分隔）",
    "keywords": "搜索关键词（最多3个，用于找不到原文时搜索）"
}

不要输出任何其他内容，直接输出JSON。
"""


class AICategorizer:
    """AI智能分类器"""
    
    def __init__(self, api_key: str = None, model: str = DEFAULT_MODEL):
        self.api_key = api_key or DASHSCOPE_API_KEY
        self.model = model
        self.enabled = bool(self.api_key)
        
        if self.enabled:
            print(f"✅ AI分类器已启用 (模型: {self.model})")
        else:
            print("⚠️ AI分类器未配置 (未设置 DASHSCOPE_API_KEY)")
    
    def categorize(self, title: str, content: str) -> Dict:
        """
        对文章进行分类
        
        Args:
            title: 文章标题
            content: 文章内容（摘要或正文）
        
        Returns:
            分类结果字典
        """
        if not self.enabled:
            return self._default_category(title)
        
        try:
            # 构建提示词
            prompt = f"""{CATEGORY_SYSTEM}

请分析以下文章：

标题：{title}

内容：{content[:1500]}...

请对文章进行分类："""
            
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
                            "role": "system",
                            "content": "你是一个专业的新闻分类专家，擅长精准分类和标签提取。"
                        },
                        {
                            "role": "user",
                            "content": prompt
                        }
                    ]
                },
                "parameters": {
                    "max_tokens": 500,
                    "temperature": 0.3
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
                    text = result["output"]["text"].strip()
                    # 尝试解析JSON
                    try:
                        # 清理可能的markdown格式
                        text = text.replace("```json", "").replace("```", "").strip()
                        return json.loads(text)
                    except json.JSONDecodeError:
                        print(f"⚠️ JSON解析失败，使用默认分类")
                        return self._parse_heuristic(text)
            
            print(f"❌ API 调用失败: {response.status_code}")
            return self._default_category(title)
            
        except Exception as e:
            print(f"❌ 分类错误: {e}")
            return self._default_category(title)
    
    def _default_category(self, title: str) -> Dict:
        """基于标题的默认分类"""
        title_lower = title.lower()
        
        # 关键词匹配
        if any(k in title_lower for k in ["gpt", "claude", "llm", "大模型", "模型"]):
            level2 = "大模型"
        elif any(k in title_lower for k in ["robot", "机器人", "自动驾驶", "具身智能"]):
            level2 = "具身智能"
        elif any(k in title_lower for k in ["nvidia", "amd", "芯片", "算力"]):
            level2 = "芯片算力"
        elif any(k in title_lower for k in ["融资", "ipo", "投资", "上市"]):
            level2 = "投融资"
        elif any(k in title_lower for k in ["政策", "监管", "反垄断", "隐私"]):
            level2 = "政策法规"
        elif any(k in title_lower for k in ["chatgpt", "midjourney", "ai应用"]):
            level2 = "AI应用"
        else:
            level2 = "市场分析"
        
        # 默认一级分类
        level1 = "AI科技"
        
        return {
            "level1": level1,
            "level2": level2,
            "tags": "",
            "keywords": ""
        }
    
    def _parse_heuristic(self, text: str) -> Dict:
        """启发式解析AI返回的文本"""
        # 简单的启发式解析
        result = {"level1": "AI科技", "level2": "市场分析", "tags": "", "keywords": ""}
        
        # 提取可能的关键词
        import re
        keywords = re.findall(r'[^\s,，、]{2,10}', text)
        if keywords:
            result["tags"] = ",".join(keywords[:3])
        
        return result
    
    def batch_categorize(self, articles: list) -> list:
        """
        批量分类文章
        
        Args:
            articles: 文章列表
        
        Returns:
            更新后的文章列表
        """
        for i, article in enumerate(articles):
            if self.enabled:
                print(f"   分类分析 [{i+1}/{len(articles)}]...")
            
            category = self.categorize(
                article.get("title", ""),
                article.get("content", "") or article.get("summary", "")
            )
            
            # 更新文章分类
            article["category"] = category.get("level1", "AI科技")
            article["level2"] = category.get("level2", "")
            article["tags"] = category.get("tags", "")
            article["search_keywords"] = category.get("keywords", "")
        
        return articles


# ============ 测试 ============
if __name__ == "__main__":
    print("🧪 测试AI智能分类器")
    print("=" * 60)
    
    categorizer = AICategorizer()
    
    if categorizer.enabled:
        test_articles = [
            {
                "title": "OpenAI发布GPT-5，性能提升5倍",
                "content": "OpenAI今日宣布推出新一代大语言模型GPT-5，在推理能力和数学计算方面有显著提升..."
            },
            {
                "title": "特斯拉机器人出租车即将量产",
                "content": "马斯克宣布特斯拉的自动驾驶出租车Robotaxi将于2026年投入量产..."
            },
            {
                "title": "英伟达发布新一代AI芯片",
                "content": "英伟达CEO黄仁勋在GTC大会上发布了新一代Blackwell架构GPU..."
            }
        ]
        
        for article in test_articles:
            result = categorizer.categorize(article["title"], article["content"])
            print(f"\n标题: {article['title']}")
            print(f"分类: {result}")
    else:
        print("\n请设置环境变量: export DASHSCOPE_API_KEY=your_api_key")
