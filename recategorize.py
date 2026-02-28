#!/usr/bin/env python3
"""
快速文章分类器 - 基于关键词的规则分类
"""

import sqlite3
import re

# 细粒度分类规则
CATEGORY_RULES = {
    # AI相关
    'AI大模型': ['大模型', 'GPT', 'Claude', 'Llama', '文心', '通义', 'Kimi', 'Moonshot', 'AGI', 'LLM', 'Transformer', '模型训练', '模型评测', 'AI模型'],
    'AI应用': ['AI应用', 'ChatGPT', 'AIGC', 'AI生成', 'AI写作', 'AI绘画', 'AI编程', 'Copilot', 'Cursor', 'AI Agent', 'AI智能体'],
    '具身智能': ['机器人', '人形机器人', '自动驾驶', '无人驾驶', '智能驾驶', 'Tesla', 'FSD', 'Waymo', '具身智能', '机器狗', '机械臂'],
    '芯片算力': ['芯片', 'GPU', '英伟达', 'NVIDIA', 'AMD', '英特尔', 'Intel', '高通', '算力', 'H100', 'A100', 'AI芯片', '半导体'],
    
    # 金融相关
    '股市': ['股市', 'A股', '上证', '深证', '创业板', '科创板', '股价', '涨停', '跌停', 'IPO', '上市', '港股', '美股'],
    '投资': ['投资', '基金', '私募', '公募', '理财', '资产', '收益', '回报', '定投'],
    '宏观经济': ['GDP', 'CPI', 'PPI', '降息', '加息', '货币政策', '财政政策', '经济增速', 'PMI', '进出口', '贸易战'],
    '公司财报': ['财报', '营收', '净利润', '业绩', '季报', '年报', '利润', '收入增长'],
    
    # 行业相关
    '医药健康': ['医药', '药物', '疫苗', '中药', '医疗器械', '医院', '医保', '创新药', '生物医药', '健康管理'],
    '新能源': ['新能源', '光伏', '锂电池', '电动汽车', '比亚迪', '特斯拉', '宁德时代', '储能', '氢能', '风电'],
    '消费': ['消费', '电商', '零售', '餐饮', '食品', '饮料', '美妆', '服装', '双十一', '618'],
    '房产': ['房地产', '房产', '房价', '楼市', '万科', '碧桂园', '土地', '房贷', '限购'],
    '科技产业': ['科技', '互联网', '软件', '硬件', '数码', '手机', '电脑', 'Apple', '华为', '小米', 'OPPO', 'vivo'],
    '游戏': ['游戏', '电竞', 'Steam', 'Epic', '原神', '王者荣耀', '腾讯游戏', '网易'],
    '教育': ['教育', '培训', '学习', '学校', '考研', '高考', '在线教育', '猿辅导', '好未来'],
    
    # 创业商业
    '创业': ['创业', '融资', 'VC', 'PE', '天使投资', '估值', '独角兽', '初创', '创始人'],
    '商业战略': ['商业模式', '战略', '转型', '裁员', '组织调整', '收购', '并购', '退出'],
    '产品发布': ['发布', '新品', '发布', '上市', '众筹', '众测'],
    
    # 国际关系
    '国际': ['美国', '中国', '欧洲', '日本', '韩国', '中美', '国际关系', '外交', 'G20', 'WTO'],
    '政策': ['政策', '监管', '法规', '商务部', '工信部', '证监会', '反垄断', '数据安全', '隐私'],
}

def categorize_article(title, summary='', content=''):
    """根据关键词对文章进行分类"""
    text = (title + ' ' + summary + ' ' + content).lower()
    
    for category, keywords in CATEGORY_RULES.items():
        for keyword in keywords:
            if keyword.lower() in text:
                return category
    
    return '其他'

def main():
    db_path = '/Users/albert/documents/茉莉空间/xiaobo_intelligent_news_site/xiaobo_intelligent_news.db'
    conn = sqlite3.connect(db_path)
    cursor = conn.cursor()
    
    # 获取所有需要分类的文章
    cursor.execute("SELECT id, title, summary FROM articles WHERE sub_category IS NULL OR sub_category = ''")
    articles = cursor.fetchall()
    
    print(f"开始分类 {len(articles)} 篇文章...")
    
    for i, (article_id, title, summary) in enumerate(articles):
        category = categorize_article(title, summary or '')
        cursor.execute("UPDATE articles SET sub_category = ? WHERE id = ?", (category, article_id))
        
        if (i + 1) % 100 == 0:
            print(f"已处理 {i+1}/{len(articles)}")
    
    conn.commit()
    
    # 统计分类结果
    cursor.execute("SELECT sub_category, COUNT(*) FROM articles GROUP BY sub_category ORDER BY COUNT(*) DESC")
    results = cursor.fetchall()
    
    print("\n分类统计:")
    for cat, count in results:
        print(f"  {cat}: {count}")
    
    conn.close()
    print("\n分类完成!")

if __name__ == '__main__':
    main()
