#!/usr/bin/env python3
"""
晓波智能资讯站 - 静态服务器 + API 支持 + Markdown渲染
"""

import http.server
import socketserver
import sqlite3
import json
import os
import markdown

PORT = 9000
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
DIRECTORY = SCRIPT_DIR
DB_PATH = os.path.join(SCRIPT_DIR, 'xiaobo_intelligent_news.db')


def format_date(date_str):
    """格式化日期显示"""
    if not date_str:
        return ""
    from datetime import datetime
    try:
        # 尝试多种日期格式
        formats = [
            "%Y-%m-%d %H:%M:%S.%f",
            "%Y-%m-%d %H:%M:%S",
            "%a, %d %b %Y %H:%M:%S %Z",
            "%a, %d %b %Y %H:%M:%S %z",
            "%d %b %Y %H:%M:%S %z",
        ]
        for fmt in formats:
            try:
                dt = datetime.strptime(str(date_str).replace(" +0000", " +0000").replace(" GMT", " +0000"), fmt.replace(" %Z", " %z"))
                return dt.strftime("%Y年%m月%d日 %H:%M")
            except:
                continue
        return str(date_str)[:16]
    except:
        return str(date_str)[:16]


def generate_article_html(article):
    """生成文章详情页HTML - 带Markdown解析和配图"""
    title = article[1] or "无标题"
    content = article[2] or ""
    category = article[4] or ""
    author = article[5] or ""
    publish_date = format_date(article[6])
    cover_image = article[7] or ""
    
    # 解析Markdown
    md = markdown.Markdown(extensions=['fenced_code', 'tables', 'toc'])
    content_html = md.convert(content)
    
    # 封面图
    cover_html = ""
    if cover_image:
        cover_html = '<img src="' + cover_image + '" class="w-full h-64 md:h-96 object-cover" />'
    
    html = '''<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>''' + title + ''' - 晓波智能资讯站</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <script>
        tailwind.config = {
            theme: {
                extend: {
                    colors: { primary: '#6366f1', primaryDark: '#4f46e5' }
                }
            }
        }
    </script>
    <style>
        .gradient-bg { background: linear-gradient(135deg, #6366f1 0%, #8b5cf6 50%, #a855f7 100%); }
        .prose h1 { font-size: 2rem; font-weight: bold; margin: 1.5rem 0 1rem; color: #1f2937; }
        .prose h2 { font-size: 1.5rem; font-weight: bold; margin: 1.25rem 0 0.75rem; color: #374151; border-left: 4px solid #6366f1; padding-left: 1rem; }
        .prose h3 { font-size: 1.25rem; font-weight: 600; margin: 1rem 0 0.5rem; color: #4b5563; }
        .prose p { margin: 0.75rem 0; line-height: 1.8; color: #4b5563; }
        .prose a { color: #6366f1; text-decoration: underline; }
        .prose ul, .prose ol { margin: 0.75rem 0; padding-left: 1.5rem; }
        .prose li { margin: 0.25rem 0; line-height: 1.6; }
        .prose blockquote { border-left: 4px solid #6366f1; padding-left: 1rem; margin: 1rem 0; background: #f3f4f6; padding: 1rem; }
        .prose code { background: #f3f4f6; padding: 0.2rem 0.4rem; border-radius: 0.25rem; font-family: monospace; font-size: 0.9em; }
        .prose pre { background: #1f2937; color: #e5e7eb; padding: 1rem; border-radius: 0.5rem; overflow-x: auto; margin: 1rem 0; }
        .prose pre code { background: none; padding: 0; }
        .prose img { max-width: 100%; height: auto; border-radius: 0.5rem; margin: 1rem 0; }
        .prose table { width: 100%; border-collapse: collapse; margin: 1rem 0; }
        .prose th, .prose td { border: 1px solid #e5e7eb; padding: 0.5rem 1rem; text-align: left; }
        .prose th { background: #f3f4f6; font-weight: 600; }
        .prose hr { border: none; border-top: 2px solid #e5e7eb; margin: 2rem 0; }
        .prose img[src*="covers"] { width: 100%; max-height: 400px; object-fit: cover; margin: 1.5rem 0; }
        .prose img[src*="illustrations"] { display: block; margin: 2rem auto; max-width: 80%; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1); }
    </style>
</head>
<body class="bg-gray-50 min-h-screen">
    <header class="gradient-bg shadow-lg">
        <div class="container mx-auto px-4 py-4">
            <div class="flex items-center justify-between">
                <a href="/" class="flex items-center space-x-3">
                    <div class="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
                        <i class="fas fa-robot text-white text-xl"></i>
                    </div>
                    <h1 class="text-white text-xl font-bold">晓波智能资讯站</h1>
                </a>
                <a href="/" class="text-white/90 hover:text-white flex items-center gap-2">
                    <i class="fas fa-arrow-left"></i> 返回首页
                </a>
            </div>
        </div>
    </header>
    
    <main class="container mx-auto px-4 py-8 max-w-4xl">
        <article class="bg-white rounded-xl shadow-lg overflow-hidden">
            ''' + cover_html + '''
            <div class="p-8">
                <div class="flex items-center gap-4 mb-4 flex-wrap">
                    <span class="px-3 py-1 text-sm font-medium text-primary bg-primary/10 rounded-full">''' + category + '''</span>
                    <span class="text-gray-500 text-sm"><i class="far fa-clock mr-1"></i>''' + publish_date + '''</span>
                    <span class="text-gray-500 text-sm"><i class="far fa-user mr-1"></i>''' + author + '''</span>
                </div>
                <h1 class="text-3xl font-bold text-gray-800 mb-6">''' + title + '''</h1>
                <div class="prose max-w-none">
                    ''' + content_html + '''
                </div>
            </div>
        </article>
    </main>
    
    <footer class="bg-gray-800 text-gray-400 py-6 mt-12">
        <div class="container mx-auto px-4 text-center">
            <p>© 2026 晓波智能资讯站 - AI 驱动的科技资讯平台</p>
        </div>
    </footer>
</body>
</html>'''
    return html


class APIHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=DIRECTORY, **kwargs)
    
    def do_GET(self):
        if self.path.startswith('/articles/'):
            self.handle_article()
        elif self.path.startswith('/api'):
            self.handle_api()
        else:
            super().do_GET()
    
    def handle_article(self):
        slug = self.path.split('/')[-1]
        
        try:
            conn = sqlite3.connect(DB_PATH)
            cursor = conn.cursor()
            cursor.execute('SELECT id, title, content, summary, category, author, publish_date, image_url FROM articles WHERE link=?', 
                          ('/articles/' + slug,))
            article = cursor.fetchone()
            conn.close()
            
            if not article:
                self.send_error(404, 'Article not found')
                return
            
            html = generate_article_html(article)
            
            self.send_response(200)
            self.send_header('Content-type', 'text/html; charset=utf-8')
            self.end_headers()
            self.wfile.write(html.encode('utf-8'))
            
        except Exception as e:
            print("文章渲染错误: " + str(e), flush=True)
            self.send_error(500, str(e))
    
    def handle_api(self):
        self.send_response(200)
        self.send_header('Content-type', 'application/json')
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        
        path = self.path.split('?')[0]
        
        if path == '/api/news':
            self.api_news()
        elif path == '/api/categories':
            self.api_categories()
        elif path == '/api/subcategories':
            self.api_subcategories()
        elif path == '/api/popular':
            self.api_popular()
        else:
            self.send_json({"error": "Unknown API: " + path})
    
    def api_news(self):
        try:
            conn = sqlite3.connect(DB_PATH)
            cursor = conn.cursor()
            
            import urllib.parse
            params = urllib.parse.parse_qs(urllib.parse.urlparse(self.path).query)
            page = int(params.get('page', [1])[0])
            limit = int(params.get('limit', [12])[0])
            category = params.get('category', [None])[0]
            sub_category = params.get('sub_category', [None])[0]
            
            query = 'SELECT id, title, link, summary, category, sub_category, author, publish_date, image_url FROM articles'
            params_list = []
            conditions = []
            
            if category and category != 'all':
                conditions.append('category = ?')
                params_list.append(category)
            
            if sub_category:
                conditions.append('sub_category = ?')
                params_list.append(sub_category)
            
            if conditions:
                query += ' WHERE ' + ' AND '.join(conditions)
            
            query += ' ORDER BY publish_date DESC LIMIT ? OFFSET ?'
            params_list.extend([limit, (page - 1) * limit])
            
            cursor.execute(query, params_list)
            rows = cursor.fetchall()
            
            # Count query
            count_conditions = []
            count_params = []
            if category and category != 'all':
                count_conditions.append('category = ?')
                count_params.append(category)
            if sub_category:
                count_conditions.append('sub_category = ?')
                count_params.append(sub_category)
            
            count_query = 'SELECT COUNT(*) FROM articles'
            if count_conditions:
                count_query += ' WHERE ' + ' AND '.join(count_conditions)
            
            cursor.execute(count_query, count_params)
            
            total = cursor.fetchone()[0]
            conn.close()
            
            def format_row(r):
                author = r[5] or ""
                if not author and r[4]:
                    author = r[4]  # 使用分类作为来源
                
                # 如果link为空，用标题生成搜索链接
                link = r[2] if r[2] else f"https://www.baidu.com/s?wd={r[1]}"
                
                return {
                    "id": r[0], "title": r[1], "link": link, "summary": r[3],
                    "category": r[4], "sub_category": r[5] or "", 
                    "author": author if author else "未知来源",
                    "publish_date": format_date(r[6]), "image_url": r[7]
                }
            
            articles = [format_row(r) for r in rows]
            
            self.send_json({"success": True, "data": articles, "pagination": {"page": page, "limit": limit, "total": total}})
        except Exception as e:
            self.send_json({"success": False, "error": str(e)})
    
    def api_categories(self):
        try:
            conn = sqlite3.connect(DB_PATH)
            cursor = conn.cursor()
            cursor.execute('SELECT category, COUNT(*) as count FROM articles GROUP BY category ORDER BY count DESC')
            rows = cursor.fetchall()
            conn.close()
            self.send_json({"success": True, "data": [{"name": r[0], "count": r[1]} for r in rows]})
        except Exception as e:
            self.send_json({"success": False, "error": str(e)})
    
    def api_subcategories(self):
        """获取细分类别"""
        try:
            conn = sqlite3.connect(DB_PATH)
            cursor = conn.cursor()
            cursor.execute('''SELECT sub_category, COUNT(*) as count 
                           FROM articles 
                           WHERE sub_category IS NOT NULL AND sub_category != ''
                           GROUP BY sub_category 
                           ORDER BY count DESC''')
            rows = cursor.fetchall()
            conn.close()
            self.send_json({"success": True, "data": [{"name": r[0], "count": r[1]} for r in rows]})
        except Exception as e:
            self.send_json({"success": False, "error": str(e)})
    
    def api_popular(self):
        try:
            conn = sqlite3.connect(DB_PATH)
            cursor = conn.cursor()
            cursor.execute('SELECT id, title, link, summary, category, author, publish_date, image_url, level2, ai_tags FROM articles ORDER BY view_count DESC LIMIT 5')
            rows = cursor.fetchall()
            conn.close()
            
            def format_row(r):
                author = r[5] or ""
                if not author and r[4]:
                    author = r[4]
                return {
                    "id": r[0], "title": r[1], "link": r[2], "summary": r[3],
                    "category": r[4], "author": author if author else "未知来源",
                    "publish_date": format_date(r[6]), "image_url": r[7],
                    "level2": r[8] or "", "tags": r[9] or ""
                }
            
            self.send_json({"success": True, "data": [format_row(r) for r in rows]})
        except Exception as e:
            self.send_json({"success": False, "error": str(e)})
    
    def send_json(self, data):
        self.wfile.write(json.dumps(data, ensure_ascii=False).encode('utf-8'))
    
    def log_message(self, format, *args):
        pass


class ReusableTCPServer(socketserver.TCPServer):
    allow_reuse_address = True
    allow_reuse_port = True

    def server_bind(self):
        import socket
        self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
        try:
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEPORT, 1)
        except:
            pass
        socketserver.TCPServer.server_bind(self)


def start_server():
    with ReusableTCPServer(("", PORT), APIHandler) as httpd:
        print("晓波智能资讯站运行在 http://localhost:" + str(PORT))
        print("✅ Markdown渲染 | 文章详情页 | API支持", flush=True)
        httpd.serve_forever()


if __name__ == "__main__":
    start_server()
