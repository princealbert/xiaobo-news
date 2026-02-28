#!/usr/bin/env python3
"""
晓波智能资讯站 - 完整功能版
集成了 RSS 聚合、AI 摘要、动态前端展示
"""

import os
# 加载 .env 文件
from dotenv import load_dotenv
load_dotenv()

import json
import sqlite3
import feedparser
import ssl
import urllib.request
import urllib.error
from datetime import datetime
from typing import List, Dict, Optional
from dataclasses import dataclass, field
import hashlib
import re

# 导入 AI 摘要模块
from ai_summarizer import BailianSummarizer
from ai_categorizer import AICategorizer

# ============ 配置 ============
# AI 摘要设置
AI_ENABLED = bool(os.environ.get("DASHSCOPE_API_KEY", ""))
AI_MODEL = os.environ.get("AI_MODEL", "qwen-turbo")
AI_MAX_LENGTH = int(os.environ.get("AI_SUMMARY_MAX_LENGTH", "200"))

# 初始化 AI 摘要和分类生成器
ai_summarizer = BailianSummarizer(model=AI_MODEL) if AI_ENABLED else None
ai_categorizer = AICategorizer(model=AI_MODEL) if AI_ENABLED else None

RSS_SOURCES = {
    # 中文源
    "AI科技": [
        "https://www.36kr.com/feed",
        "https://www.qbitai.com/feed",
    ],
    "消费电子": [
        "https://www.ifanr.com/feed",
    ],
    "科技产业": [
        "https://sspai.com/feed",
        "https://www.oschina.net/news/rss",
    ],
    "创业投资": [
        "https://juejin.cn/rss",
    ],
    
    # 英文源 - 使用更稳定的源
    "AI前沿": [
        "https://openai.com/blog/rss.xml",
        "https://www.technologyreview.com/feed/",
    ],
    "科技产业": [
        "https://techcrunch.com/feed/",
        "https://www.theverge.com/rss/index.xml",
        "https://www.wired.com/feed/rss",
    ],
    "创业投资": [
        "https://www.reddit.com/r/technology/.rss",
    ],
}

CATEGORIES = list(RSS_SOURCES.keys())

DATABASE_PATH = "/Users/albert/documents/茉莉空间/xiaobo_intelligent_news_site/xiaobo_intelligent_news.db"
HTML_TEMPLATE = "/Users/albert/documents/茉莉空间/xiaobo_intelligent_news_site/index_enhanced.html"

# ============ 数据模型 ============
@dataclass
class Article:
    id: Optional[int] = None
    title: str = ""
    link: str = ""
    summary: str = ""
    content: str = ""
    category: str = ""
    author: str = ""
    source: str = ""
    published_at: Optional[datetime] = None
    created_at: Optional[datetime] = None
    view_count: int = 0
    is_ai_summary: bool = False
    image_url: Optional[str] = None
    tags: str = ""  # 逗号分隔的标签
    level2: str = ""  # AI二级分类
    ai_tags: str = ""  # AI生成的实体标签

# ============ 辅助函数 ============
def get_entry_link(entry):
    """安全获取RSS entry的链接，处理feedparser的不同返回格式"""
    # 方式1: 直接的link字段
    link = entry.get('link', '')
    if link:
        return link
    
    # 方式2: links属性中的alternate
    if hasattr(entry, 'links') and entry.links:
        for l in entry.links:
            if hasattr(l, 'rel') and l.rel == 'alternate':
                if hasattr(l, 'href'):
                    return l.href
                if isinstance(l, str):
                    return l
            # 兼容旧版feedparser
            if isinstance(l, dict) and l.get('rel') == 'alternate':
                return l.get('href', '')
    
    # 方式3: 第一个非HTML类型的link
    if hasattr(entry, 'links') and entry.links:
        for l in entry.links:
            if hasattr(l, 'href'):
                href = l.href
                if href and not href.endswith('/'):
                    return href
            # 兼容旧版feedparser
            if isinstance(l, dict) and l.get('href'):
                href = l.get('href')
                if href and not href.endswith('/'):
                    return href
    
    return ''

# ============ 数据库管理 ============
class DatabaseManager:
    def __init__(self, db_path: str):
        self.db_path = db_path
        self.init_db()
    
    def init_db(self):
        """初始化数据库表"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        # 检查表是否存在
        cursor.execute("SELECT name FROM sqlite_master WHERE type='table' AND name='articles'")
        if not cursor.fetchone():
            # 创建新表
            cursor.execute('''
                CREATE TABLE articles (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    content TEXT NOT NULL,
                    summary TEXT,
                    category TEXT,
                    author TEXT,
                    publish_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                    image_url TEXT,
                    view_count INTEGER DEFAULT 0,
                    tags TEXT,
                    link TEXT
                )
            ''')
            
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS categories (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT UNIQUE,
                    article_count INTEGER DEFAULT 0,
                    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            ''')
            
            # 创建索引
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_articles_category ON articles(category)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_articles_publish_date ON articles(publish_date DESC)')
            cursor.execute('CREATE INDEX IF NOT EXISTS idx_articles_view_count ON articles(view_count DESC)')
        
        conn.commit()
        conn.close()
    
    def save_article(self, article: Article) -> bool:
        """保存文章（去重）"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        try:
            # 检查是否存在（基于标题去重，因为link可能为空）
            cursor.execute('SELECT id FROM articles WHERE title = ?', (article.title,))
            if cursor.fetchone():
                # 更新已有文章的link和summary
                cursor.execute('''
                    UPDATE articles SET link=?, summary=?, content=?, category=?, 
                    author=?, publish_date=?, image_url=?, tags=?, level2=?, ai_tags=?
                    WHERE title=?
                ''', (
                    article.link, article.summary, article.content,
                    article.category, article.author, article.published_at,
                    article.image_url, article.tags, article.level2, article.ai_tags,
                    article.title
                ))
                conn.commit()
                conn.close()
                return False  # 已存在但已更新
            
            cursor.execute('''
                INSERT INTO articles (title, link, summary, content, category, author, 
                                     publish_date, image_url, tags, level2, ai_tags)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                article.title, article.link, article.summary, article.content,
                article.category, article.author, article.published_at,
                article.image_url, article.tags, article.level2, article.ai_tags
            ))
            
            conn.commit()
            return True
        except sqlite3.IntegrityError:
            return False
        finally:
            conn.close()
    
    def get_articles(self, page: int = 1, limit: int = 10, 
                     category: str = None, search: str = None) -> List[Dict]:
        """获取文章列表"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        query = 'SELECT id, title, link, summary, content, category, author, publish_date, image_url, view_count FROM articles'
        params = []
        
        conditions = []
        if category:
            conditions.append('category = ?')
            params.append(category)
        
        if search:
            conditions.append('(title LIKE ? OR summary LIKE ?)')
            params.extend([f'%{search}%', f'%{search}%'])
        
        if conditions:
            query += ' WHERE ' + ' AND '.join(conditions)
        
        query += ' ORDER BY publish_date DESC LIMIT ? OFFSET ?'
        params.extend([limit, (page - 1) * limit])
        
        cursor.execute(query, params)
        rows = cursor.fetchall()
        
        articles = []
        for row in rows:
            summary = row[3] or ''
            articles.append({
                'id': row[0],
                'title': row[1],
                'link': row[2],
                'summary': summary[:200] + '...' if len(summary) > 200 else summary,
                'content': row[4],
                'category': row[5],
                'source': row[6],
                'published_at': row[7],
                'image_url': row[8],
                'view_count': row[9]
            })
        
        conn.close()
        return articles
    
    def get_popular(self, limit: int = 5) -> List[Dict]:
        """获取热门文章"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT id, title, link, summary, content, category, author, publish_date, image_url, view_count 
            FROM articles ORDER BY view_count DESC LIMIT ?
        ''', (limit,))
        
        rows = cursor.fetchall()
        conn.close()
        
        return [{'id': r[0], 'title': r[1], 'link': r[2], 'summary': r[3], 
                'content': r[4], 'category': r[5], 'source': r[6], 
                'published_at': r[7], 'image_url': r[8], 'view_count': r[9]} for r in rows]
    
    def get_categories(self) -> List[Dict]:
        """获取分类列表"""
        conn = sqlite3.connect(self.db_path)
        cursor = conn.cursor()
        
        cursor.execute('''
            SELECT category, COUNT(*) as count FROM articles GROUP BY category
        ''')
        
        rows = cursor.fetchall()
        conn.close()
        
        return [{'name': r[0] or '未分类', 'count': r[1]} for r in rows if r[0]]

# ============ RSS 聚合 ============
class RSSAggregator:
    def __init__(self, sources: Dict[str, List[str]]):
        self.sources = sources
    
    def fetch_feed(self, url: str) -> Optional[feedparser.FeedParserDict]:
        """获取 RSS 源"""
        try:
            # 处理 SSL 上下文
            if hasattr(ssl, '_create_unverified_context'):
                ssl_context = ssl._create_unverified_context()
            else:
                ssl_context = ssl.create_default_context()
                ssl_context.check_hostname = False
                ssl_context.verify_mode = ssl.CERT_NONE
            
            # 添加 User-Agent
            headers = {
                'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36'
            }
            
            req = urllib.request.Request(url, headers=headers)
            
            with urllib.request.urlopen(req, timeout=15, context=ssl_context) as response:
                data = response.read()
                return feedparser.parse(data)
                
        except Exception as e:
            print(f"   ⚠️  获取失败: {url}")
            print(f"      错误: {str(e)[:100]}")
            return None
    
    def aggregate(self, db: DatabaseManager) -> int:
        """聚合所有 RSS 源（应用智能筛选）"""
        total_new = 0
        total_checked = 0
        total_filtered = 0
        
        for category, urls in self.sources.items():
            print(f"\n📰 聚合 {category}...")
            
            for url in urls:
                feed = self.fetch_feed(url)
                if feed:
                    source_name = feed.get('title', url)[:30]
                    print(f"   📡 {source_name}")
                    
                    new_count = 0
                    filtered_count = 0
                    
                    for entry in feed.entries[:10]:  # 每个源取最新 10 篇，增加备选
                        total_checked += 1
                        
                        title = entry.get('title', '').strip()
                        summary = entry.get('summary', '')[:500]
                        
                        # 应用智能筛选
                        should_include, final_category, credibility, reason = \
                            news_filter.should_include(title, summary, url)
                        
                        if not should_include:
                            filtered_count += 1
                            continue
                        
                        # 保存文章（使用筛选后的分类）
                        # 提取作者信息
                        author = entry.get('author', '')
                        if not author and hasattr(entry, 'authors') and entry.authors:
                            author = entry.authors[0].get('name', '')
                        
                        # 清理作者字段（移除URL）
                        if author and ('http://' in author or 'https://' in author):
                            author = ''
                        
                        # 解析日期 - 优先使用 published, 然后 updated
                        published = entry.get('published', '') or entry.get('updated', '')
                        if not published and hasattr(entry, 'published_parsed') and entry.published_parsed:
                            import time
                            published = time.strftime('%a, %d %b %Y %H:%M:%S %z', entry.published_parsed)
                        
                        # TODO: 阿里云欠费，AI分类方案暂停
                        # ai_category = ai_categorizer.categorize(title, summary) if ai_categorizer else {}
                        
                        article = Article(
                            title=title,
                            link=get_entry_link(entry),
                            summary=summary,
                            content=self._extract_content(entry),
                            category=final_category,  # 使用RSS源的分类
                            author=author,
                            source=source_name,
                            published_at=self._parse_date(published),
                            image_url=self._extract_image(entry)
                        )
                        
                        # 暂时不使用AI分类
                        article.level2 = ""
                        article.ai_tags = ""
                        
                        if db.save_article(article):
                            new_count += 1
                            total_new += 1
                    
                    total_filtered += filtered_count
                    print(f"      ✅ 新增 {new_count} 篇 (筛选过滤 {filtered_count} 篇)")
        
        print(f"\n📊 筛选统计：检查 {total_checked} 篇，过滤 {total_filtered} 篇，新增 {total_new} 篇")
        return total_new
    
    def _extract_content(self, entry) -> str:
        """提取文章内容"""
        if hasattr(entry, 'content'):
            return entry.content[0].value if entry.content else ''
        return entry.get('summary', '')
    
    def _extract_image(self, entry) -> Optional[str]:
        """提取封面图 - 增强版（支持爬取文章页面 OpenGraph/Twitter Card 图片）"""
        import ssl
        import urllib.request
        import re
        import time
        from urllib.error import URLError, HTTPError
        
        # 1. 从 media_content 提取
        if hasattr(entry, 'media_content'):
            for media in entry.media_content:
                if isinstance(media, dict) and media.get('type', '').startswith('image'):
                    url = media.get('url')
                    if url and not str(url).endswith('.svg'):
                        return url
        
        # 2. 从 links 提取
        if hasattr(entry, 'links'):
            for link in entry.links:
                if isinstance(link, dict) and link.get('type', '').startswith('image'):
                    url = link.get('href')
                    if url and not str(url).endswith('.svg'):
                        return url
        
        # 3. 从 media_thumbnail 提取
        if hasattr(entry, 'media_thumbnail'):
            for thumb in entry.media_thumbnail:
                if isinstance(thumb, dict) and thumb.get('url'):
                    return thumb.get('url')
        
        # 4. 从 summary/description 的 HTML 中提取
        for field in ['summary', 'description', 'content']:
            text = entry.get(field, '')
            if text:
                text = str(text)
                srcset_match = re.search(r'srcset=["\']([^"\']+)["\']', text)
                if srcset_match:
                    first_url = srcset_match.group(1).split(',')[0].split()[0]
                    if first_url and not str(first_url).endswith('.svg'):
                        return first_url
                
                img_match = re.search(r'<img[^>]+src=["\']([^"\']+)["\']', text)
                if img_match:
                    url = img_match.group(1)
                    if url and not str(url).endswith('.svg'):
                        return url
        
        # 5. 爬取文章页面获取 OpenGraph/Twitter Card 图片
        article_link = get_entry_link(entry)
        if not article_link:
            return None
        
        # 定义支持自动爬图的热门RSS源域名列表
        # 包含英文权威媒体、中文主流科技财经媒体
        SOURCES_WITH_SCRAPING = [
            # 英文权威technology媒体
            'review.com',      # MIT Technology Review
            'theguardian.com',           # The Guardian
            'techcrunch.com',            # TechCrunch
            'theverge.com',              # The Verge
            'wired.com',                 # Wired
            'reuters.com',              # Reuters
            'bloomberg.com',            # Bloomberg
            'wsj.com',                  # Wall Street Journal
            'ft.com',                   # Financial Times
            'nytimes.com',              # New York Times
            'bbc.com',                  # BBC
            'thenextweb.com',           # The Next Web
            'engadget.com',             # Engadget
            'cnet.com',                 # CNET
            'techradar.com',            # TechRadar
            'ars technica',             # Ars Technica
            'mit.edu',                  # MIT News
            'stanford.edu',             # Stanford News
            'harvard.edu',              # Harvard News
            'nature.com',               # Nature
            'science.org',              # Science
            'ieee.org',                 # IEEE Spectrum
            
            # 中文主流科技财经媒体
            '36kr.com',                 # 36氪
            'ifanr.com',                # 爱范儿
            'jiqizhixin.com',          # 机器之心
            'infoq.cn',                 # InfoQ
            'yicai.com',                # 第一财经
            'caixin.com',               # 财新
            'sina.com.cn',              # 新浪财经
            'sina.cn',                  # 新浪
            '163.com',                  # 网易
            'qq.com',                   # 腾讯
            'sohu.com',                 # 搜狐
            'ifeng.com',               # 凤凰网
            'huxiu.com',                # 虎嗅
            'geekpark.net',             # 极客公园
            'pingwest.com',             # 品玩
            'leiphone.com',             # 雷锋网
            'tmtpost.com',              # 钛媒体
            'cyzone.cn',               # 创业邦
            'krspace.cn',              # 36氪创投
        ]
        
        # 检查是否在支持爬图的域名列表中
        link_lower = article_link.lower()
        if not any(domain in link_lower for domain in SOURCES_WITH_SCRAPING):
            return None
        
        # 爬取文章页面获取 OpenGraph/Twitter Card 图片
        ssl_ctx = ssl._create_unverified_context()
        
        # 反爬虫处理：设置多种 User-Agent 轮换
        user_agents = [
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.2 Safari/605.1.15',
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
            'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Gecko/20100101 Firefox/121.0',
        ]
        
        headers = {
            'User-Agent': user_agents[0],
            'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
            'Accept-Language': 'en-US,en;q=0.5',
            'Accept-Encoding': 'gzip, deflate',
            'Connection': 'keep-alive',
            'Upgrade-Insecure-Requests': '1',
        }
        
        try:
            req = urllib.request.Request(article_link, headers=headers)
            
            # 设置超时（连接超时5秒，读取超时15秒）
            with urllib.request.urlopen(req, timeout=15, context=ssl_ctx) as resp:
                html = resp.read().decode('utf-8', errors='ignore')
            
            # 解析 OpenGraph og:image 标签（多种可能的格式）
            og_patterns = [
                # 标准格式: <meta property="og:image" content="URL">
                r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']',
                # 变体格式: <meta property="og:image" content="URL">
                r'<meta[^>]+property=["\']og:image["\'][^>]+content=["\']([^"\']+)["\']',
                # 另一种格式: <meta content="URL" property="og:image">
                r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+property=["\']og:image["\']',
            ]
            
            for pattern in og_patterns:
                og_match = re.search(pattern, html, re.IGNORECASE)
                if og_match:
                    image_url = og_match.group(1).strip()
                    if image_url and not str(image_url).endswith('.svg'):
                        print(f"      🖼️  [爬图] 从 og:image 获取: {image_url[:60]}...")
                        return image_url
            
            # 解析 Twitter Card twitter:image 标签
            tw_patterns = [
                r'<meta[^>]+name=["\']twitter:image["\'][^>]+content=["\']([^"\']+)["\']',
                r'<meta[^>]+name=["\']twitter:image["\'][^>]+content=["\']([^"\']+)["\']',
                r'<meta[^>]+content=["\']([^"\']+)["\'][^>]+name=["\']twitter:image["\']',
            ]
            
            for pattern in tw_patterns:
                tw_match = re.search(pattern, html, re.IGNORECASE)
                if tw_match:
                    image_url = tw_match.group(1).strip()
                    if image_url and not str(image_url).endswith('.svg'):
                        print(f"      🖼️  [爬图] 从 twitter:image 获取: {image_url[:60]}...")
                        return image_url
            
            print(f"      ⚠️  [爬图] 未找到 og:image 或 twitter:image 标签")
            return None
            
        except HTTPError as e:
            print(f"      ❌ [爬图] HTTP错误: {e.code} {e.reason}")
            return None
        except URLError as e:
            print(f"      ❌ [爬图] URL错误: {e.reason}")
            return None
        except ssl.SSLError as e:
            print(f"      ❌ [爬图] SSL错误: {str(e)[:50]}")
            return None
        except TimeoutError:
            print(f"      ❌ [爬图] 请求超时")
            return None
        except Exception as e:
            print(f"      ❌ [爬图] 未知错误: {str(e)[:50]}")
            return None
    
    def _parse_date(self, date_str: str) -> Optional[datetime]:
        """解析日期"""
        if not date_str:
            return None
        
        date_formats = [
            '%Y-%m-%dT%H:%M:%SZ',
            '%Y-%m-%dT%H:%M:%S%z',
            '%a, %d %b %Y %H:%M:%S %z',
            '%Y-%m-%d %H:%M:%S',
        ]
        
        for fmt in date_formats:
            try:
                return datetime.strptime(date_str, fmt)
            except ValueError:
                continue
        
        for fmt in date_formats:
            try:
                return datetime.strptime(date_str, fmt)
            except ValueError:
                continue
        
        return None

# ============ 智能筛选规则 ============
# 使用代码实现，高效省钱

class NewsFilter:
    """新闻智能筛选器"""
    
    # 天津地域关键词
    TIANJIN_KEYWORDS = [
        r'天津', r'津门', r'津城', r'天津市',
        r'和平区', r'河东区', r'河西区', r'南开区', r'河北区', r'红桥区',
        r'东丽区', r'西青区', r'津南区', r'北辰区', r'武清区', r'宝坻区',
        r'滨海新区', r'蓟州区', r'宁河区', r'静海区',
        r'天开园', r'于家堡', r'泰达', r'空港', r'海河教育园',
    ]
    
    # 全国AI/科技关键词
    AI_TECH_KEYWORDS = [
        r'人工智能', r'大模型', r'LLM', r'AGI',
        r'算力', r'GPU', r'NPU', r'TPU', r'AI芯片',
        r'机器学习', r'深度学习', r'神经网络',
        r'ChatGPT', r'GPT', r'Claude', r'文心一言', r'通义千问',
        r'智能客服', r'AI绘画', r'AIGC', r'生成式AI', r'生成式人工智能',
        r'自动驾驶', r'无人驾驶', r'智能驾驶',
        r'智慧城市', r'数字经济', r'数字化转型',
        r'OpenAI', r'Anthropic', r'Mistral',
    ]
    
    # 金融/银行业关键词
    FINANCE_KEYWORDS = [
        r'银行', r'信贷', r'贷款', r'助贷', r'风控',
        r'理财', r'投资', r'基金', r'保险', r'证券',
        r'央行', r'银保监会', r'金融局', r'小微企业贷',
        r'普惠金融', r'绿色金融', r'供应链金融',
        r'数字人民币', r'跨境支付', r'支付结算',
    ]
    
    # 政策关键词
    POLICY_KEYWORDS = [
        r'政策', r'补贴', r'减免', r'退税', r'优惠',
        r'扶持', r'专项资金', r'申报指南', r'实施时间',
        r'试点', r'规划', r'指导意见', r'管理办法',
        r'营商环境', r'创业', r'双创', r'创新创业',
        r'企业服务', r'中小企业', r'小微企业',
    ]
    
    # 重大事件关键词
    MAJOR_EVENT_KEYWORDS = [
        r'中美', r'中欧', r'中俄', r'国际关系', r'外交',
        r'谈判', r'峰会', r'元首', r'联合国',
        r'全球经济', r'金融危机', r'通胀', r'加息', r'降息',
        r'科技突破', r'技术革命', r'芯片封锁', r'供应链',
    ]
    
    # 来源可信度分级
    SOURCE_CREDIBILITY = {
        # 政府官网 - 最高可信
        'gov.cn': 10, 'tianjin.gov.cn': 10, 'tj.gov.cn': 10,
        'ndrc.gov.cn': 10, 'mof.gov.cn': 10,
        'ccdi.gov.cn': 10, 'csrc.gov.cn': 9, 'cbirc.gov.cn': 9, 'safe.gov.cn': 9,
        
        # 权威财经媒体 - 高可信
        'yicai.com': 8, 'caixin.com': 8, 'stcn.com': 8,
        'finance.sina': 7, 'sina.com.cn': 7, 'eastmoney': 7, 'juchao': 7,
        'cnstock': 6, 'stock.qq': 6,
        
        # 银行官网
        'icbc.com.cn': 6, 'ccb.com': 6, 'abc.com.cn': 6,
        'boc.cn': 6, 'bankcomm.com': 6, 'cmbchina.com': 6, 'cib.com.cn': 6,
        'pingan.com': 6, 'psbc.com': 6, 'cmbc.com': 6, 'hxb.com.cn': 6,
        'bankofbeijing.com.cn': 6, 'bjbank.com': 6, 'tjbank.com': 6,
        
        # 国际权威媒体
        'bloomberg.com': 7, 'reuters.com': 7, 'wsj.com': 7, 'ft.com': 6,
        
        # 科技媒体
        '36kr.com': 6, 'ifanr.com': 6, 'jiqizhixin.com': 6, 'infoq.cn': 6,
        'geekpark.net': 5, 'techcrunch.com': 5, 'theverge.com': 5,
        'wired.com': 5, 'arstechnica.com': 5,
        
        # 学术/研究机构
        'mit.edu': 7, 'stanford.edu': 7, 'harvard.edu': 7,
        'nature.com': 7, 'science.org': 7, 'ieee.org': 6, 'acm.org': 6,
    }
    
    def __init__(self):
        import re
        self.re = re
        self.tianjin_pattern = self._compile_pattern(self.TIANJIN_KEYWORDS)
        self.ai_tech_pattern = self._compile_pattern(self.AI_TECH_KEYWORDS)
        self.finance_pattern = self._compile_pattern(self.FINANCE_KEYWORDS)
        self.policy_pattern = self._compile_pattern(self.POLICY_KEYWORDS)
        self.major_pattern = self._compile_pattern(self.MAJOR_EVENT_KEYWORDS)
    
    def _compile_pattern(self, keywords: list):
        if not keywords:
            return None
        return self.re.compile('|'.join(keywords), self.re.IGNORECASE)
    
    def should_include(self, title: str, summary: str, url: str) -> tuple:
        """判断是否收录文章
        返回: (是否收录, 分类, 可信度分数, 收录原因)
        """
        text = f"{title} {summary}".lower()
        url_lower = url.lower()
        
        # 来源可信度
        credibility = 3
        for domain, score in self.SOURCE_CREDIBILITY.items():
            if domain in url_lower:
                credibility = score
                break
        
        # 匹配关键词
        has_tianjin = self.tianjin_pattern and bool(self.tianjin_pattern.search(text))
        has_ai_tech = self.ai_tech_pattern and bool(self.ai_tech_pattern.search(text))
        has_finance = self.finance_pattern and bool(self.finance_pattern.search(text))
        has_policy = self.policy_pattern and bool(self.policy_pattern.search(text))
        has_major = self.major_pattern and bool(self.major_pattern.search(text))
        
        # 收录判断
        # 1. 天津 + 任何主题 -> 收录
        if has_tianjin:
            if has_major:
                return (True, "今日重大事件", credibility, "天津+重大事件")
            if has_finance:
                return (True, "智能金融速递", credibility, "天津+金融")
            if has_policy:
                return (True, "津城宏观政策", credibility, "天津+政策")
            if has_ai_tech:
                return (True, "营商趋势洞察", credibility, "天津+AI科技")
            return (True, "津城宏观政策", credibility, "天津本地新闻")
        
        # 2. 全国重大事件（高可信源）-> 收录
        if has_major and credibility >= 6:
            return (True, "今日重大事件", credibility, "全国重大事件")
        
        # 3. 全国AI科技（中可信源）-> 收录
        if has_ai_tech and credibility >= 3:
            return (True, "AI科技", credibility, "全国AI科技")
        
        # 4. 全国金融（中可信源）-> 收录
        if has_finance and credibility >= 3:
            return (True, "智能金融速递", credibility, "全国金融")
        
        # 5. 全国重大事件 + 金融/科技（中高可信）-> 收录
        if has_major and (has_finance or has_ai_tech) and credibility >= 3:
            return (True, "今日重大事件", credibility, "重大事件")
        
        # 6. 其他科技新闻（中可信源）-> 收录
        if credibility >= 3:
            return (True, "科技产业", credibility, "一般科技新闻")
        
        return (False, None, credibility, "不符合收录条件")

# 全局筛选器
news_filter = NewsFilter()

# ============ AI 摘要生成器 ============
class AISummarizer:
    """AI 摘要生成器（使用外部 API）"""
    
    def __init__(self, api_key: str = None):
        self.api_key = api_key
        self.enabled = bool(api_key)
    
    def summarize(self, article: Article) -> str:
        """生成 AI 摘要"""
        if not self.enabled:
            return article.summary
        
        # TODO: 调用实际的 AI API 生成摘要
        # 目前返回原始摘要
        return article.summary
    
    def batch_summarize(self, articles: List[Article]) -> List[Article]:
        """批量生成摘要"""
        for article in articles:
            if not article.is_ai_summary:
                article.summary = self.summarize(article)
                article.is_ai_summary = True
        return articles

# ============ 前端生成器 ============
class FrontendGenerator:
    def __init__(self, template_path: str, output_path: str):
        self.template_path = template_path
        self.output_path = output_path
    
    def generate_index(self, db: DatabaseManager):
        """生成静态首页"""
        # 获取数据
        articles = db.get_articles(page=1, limit=12)
        categories = db.get_categories()
        popular = db.get_popular(5)
        
        # 生成 HTML
        html = self._render_html(articles, categories, popular)
        
        # 写入文件
        with open(self.output_path, 'w', encoding='utf-8') as f:
            f.write(html)
        
        print(f"\n✅ 首页已更新: {self.output_path}")
        print(f"   文章: {len(articles)} 篇")
        print(f"   分类: {len(categories)} 个")
    
    def _render_html(self, articles: List[Dict], categories: List[Dict], 
                     popular: List[Dict]) -> str:
        """渲染 HTML"""
        
        # 文章卡片 HTML
        cards_html = ''
        for article in articles:
            cards_html += f'''
            <article class="news-card" onclick="window.open('{article['link']}', '_blank')">
                <div class="card-body">
                    <span class="category-badge">{article['category']}</span>
                    <h3 class="card-title">{article['title']}</h3>
                    <p class="card-summary">{article['summary']}</p>
                    <div class="card-meta">
                        <span class="source">{article['source']}</span>
                        <span class="date">{article['published_at'][:10] if article['published_at'] else ''}</span>
                    </div>
                </div>
            </article>
            '''
        
        # 分类列表 HTML
        categories_html = ''.join([
            f'<button class="category-btn" data-category="{c["name"]}">{c["name"]} ({c["count"]})</button>'
            for c in categories
        ])
        
        # 热门文章 HTML
        popular_html = ''.join([
            f'<li onclick="window.open(\'{p["link"]}\', \'_blank\')">{p["title"][:50]}...</li>'
            for p in popular
        ])
        
        # 完整 HTML 模板
        html = f'''<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>晓波智能资讯站 - AI 驱动的前沿科技资讯平台</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.0/font/bootstrap-icons.css" rel="stylesheet">
    <style>
        :root {{ --primary-color: #4361ee; --secondary-color: #3f37c9; }}
        body {{ background: #f8f9fa; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }}
        .navbar {{ background: linear-gradient(135deg, var(--primary-color), var(--secondary-color)); }}
        .search-box {{ background: white; border-radius: 50px; padding: 8px 20px; box-shadow: 0 2px 15px rgba(0,0,0,0.1); }}
        .news-card {{ background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.08); transition: transform 0.3s, box-shadow 0.3s; cursor: pointer; margin-bottom: 20px; }}
        .news-card:hover {{ transform: translateY(-5px); box-shadow: 0 8px 25px rgba(0,0,0,0.15); }}
        .category-badge {{ background: var(--primary-color); color: white; padding: 4px 12px; border-radius: 20px; font-size: 12px; display: inline-block; margin-bottom: 10px; }}
        .card-title {{ font-size: 16px; font-weight: 600; color: #333; line-height: 1.5; margin-bottom: 10px; }}
        .card-summary {{ font-size: 14px; color: #666; line-height: 1.6; }}
        .card-meta {{ font-size: 12px; color: #999; margin-top: 10px; display: flex; justify-content: space-between; }}
        .category-btn {{ background: white; border: 1px solid #dee2e6; padding: 8px 16px; border-radius: 20px; margin: 5px; cursor: pointer; transition: all 0.3s; }}
        .category-btn:hover, .category-btn.active {{ background: var(--primary-color); color: white; border-color: var(--primary-color); }}
        .popular-list li {{ padding: 10px 0; border-bottom: 1px solid #eee; cursor: pointer; transition: color 0.3s; }}
        .popular-list li:hover {{ color: var(--primary-color); }}
        .loading-spinner {{ display: none; text-align: center; padding: 20px; }}
    </style>
</head>
<body>
    <nav class="navbar navbar-expand-lg navbar-dark mb-4">
        <div class="container">
            <a class="navbar-brand" href="/">🤖 晓波智能资讯站</a>
            <div class="search-box d-flex align-items-center">
                <i class="bi bi-search text-muted me-2"></i>
                <input type="text" id="searchInput" placeholder="搜索资讯..." style="border: none; outline: none; width: 200px;">
            </div>
        </div>
    </nav>

    <div class="container">
        <div class="row">
            <div class="col-md-9">
                <div class="mb-4">
                    <button class="category-btn active" data-category="all">全部</button>
                    {categories_html}
                </div>
                <div id="newsGrid" class="row">
                    {cards_html}
                </div>
                <div class="loading-spinner" id="loading">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">加载中...</span>
                    </div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="card">
                    <div class="card-header bg-primary text-white">
                        <i class="bi bi-fire"></i> 热门资讯
                    </div>
                    <ul class="list-group list-group-flush popular-list">
                        {popular_html}
                    </ul>
                </div>
            </div>
        </div>
    </div>

    <script>
        let currentPage = 1;
        let currentCategory = 'all';
        let isLoading = false;

        // 分类筛选
        document.querySelectorAll('.category-btn').forEach(btn => {{
            btn.addEventListener('click', () => {{
                document.querySelectorAll('.category-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                currentCategory = btn.dataset.category;
                loadNews(true);
            }});
        }});

        // 搜索（防抖）
        let searchTimeout;
        document.getElementById('searchInput').addEventListener('input', (e) => {{
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => loadNews(true), 300);
        }});

        // 加载更多
        window.addEventListener('scroll', () => {{
            if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 500 && !isLoading) {{
                loadNews(false);
            }}
        }});

        function loadNews(reset = false) {{
            if (reset) currentPage = 1;
            isLoading = true;
            document.getElementById('loading').style.display = 'block';

            fetch(`/api/news?page=${{currentPage}}&limit=12&category=${{currentCategory}}&search=${{document.getElementById('searchInput').value}}`)
                .then(r => r.json())
                .then(data => {{
                    if (reset) document.getElementById('newsGrid').innerHTML = '';
                    data.articles.forEach(article => {{
                        const card = document.createElement('article');
                        card.className = 'news-card';
                        card.onclick = () => window.open(article.link, '_blank');
                        card.innerHTML = `
                            <div class="card-body">
                                <span class="category-badge">${{article.category}}</span>
                                <h3 class="card-title">${{article.title}}</h3>
                                <p class="card-summary">${{article.summary}}</p>
                                <div class="card-meta">
                                    <span class="source">${{article.source}}</span>
                                    <span class="date">${{article.published_at ? article.published_at.substring(0, 10) : ''}}</span>
                                </div>
                            </div>
                        `;
                        document.getElementById('newsGrid').appendChild(card);
                    }});
                    currentPage++;
                }})
                .finally(() => {{
                    isLoading = false;
                    document.getElementById('loading').style.display = 'none';
                }});
        }}

        // 初始加载
        loadNews(true);
    </script>
</body>
</html>
'''
        return html

# ============ 主程序 ============
def main():
    """主函数 - 运行完整的资讯站更新流程"""
    
    print("=" * 60)
    print("🚀 晓波智能资讯站 - 启动更新")
    print("=" * 60)
    print(f"⏰ 时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    # 初始化组件
    db = DatabaseManager(DATABASE_PATH)
    aggregator = RSSAggregator(RSS_SOURCES)
    
    # 1. RSS 聚合
    print("\n📡 开始 RSS 聚合...")
    new_count = aggregator.aggregate(db)
    print(f"\n✅ 聚合完成，新增 {new_count} 篇文章")
    
    # 2. AI 摘要生成
    if ai_summarizer and ai_summarizer.enabled:
        print("\n🤖 生成 AI 摘要...")
        articles = db.get_articles(page=1, limit=20)
        if articles:
            updated_articles = ai_summarizer.batch_summarize(articles)
            print(f"   ✅ 已为 {len(updated_articles)} 篇文章生成 AI 摘要")
    else:
        print("\n🤖 AI 摘要: 未配置 (跳过)")
    
    # 统计信息
    print("\n📊 统计信息:")
    categories = db.get_categories()
    for c in categories:
        print(f"   • {c['name']}: {c['count']} 篇")
    
    print("\n" + "=" * 60)
    print("✅ 资讯站更新完成！")
    print("=" * 60)


if __name__ == "__main__":
    main()
