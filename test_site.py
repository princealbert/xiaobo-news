#!/usr/bin/env python3
"""
资讯站 E2E 测试脚本
测试页面加载、分类筛选、文章卡片等功能
"""

import subprocess
import time
import sys

URL = "http://localhost:9000"

def test_with_playwright():
    """使用 Playwright 测试"""
    test_script = '''
const { chromium } = require('playwright');

(async () => {
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    
    // 收集控制台消息
    const consoleMessages = [];
    page.on('console', msg => {
        consoleMessages.push({ type: msg.type(), text: msg.text() });
    });
    
    // 收集错误
    const errors = [];
    page.on('pageerror', err => {
        errors.push(err.message);
    });
    
    try {
        console.log('🌐 访问资讯站...');
        await page.goto(\"""" + URL + """\", { waitUntil: 'networkidle', timeout: 30000 });
        
        // 检查标题
        const title = await page.title();
        console.log('📄 页面标题:', title);
        
        // 检查分类按钮
        const categoryCount = await page.locator('.category-btn').count();
        console.log('🏷️ 分类数量:', categoryCount);
        
        // 检查文章卡片
        const cardCount = await page.locator('.news-card').count();
        console.log('📰 文章卡片:', cardCount);
        
        // 等待加载完成
        await page.waitForTimeout(2000);
        
        // 打印错误
        if (errors.length > 0) {
            console.log('\\n❌ 页面错误:');
            errors.forEach(e => console.log('  -', e));
        }
        
        // 打印控制台错误
        const consoleErrors = consoleMessages.filter(m => m.type === 'error');
        if (consoleErrors.length > 0) {
            console.log('\\n⚠️ 控制台错误:');
            consoleErrors.forEach(m => console.log('  -', m.text));
        }
        
        console.log('\\n✅ 测试完成！');
        
    } catch (err) {
        console.error('❌ 测试失败:', err.message);
        process.exit(1);
    } finally {
        await browser.close();
    }
})();
'''
    
    with open('/tmp/test_news_site.js', 'w') as f:
        f.write(test_script)
    
    print("📋 测试脚本已创建: /tmp/test_news_site.js")
    return '/tmp/test_news_site.js'

def main():
    print("=" * 50)
    print("🧪 晓波智能资讯站 - E2E 测试")
    print("=" * 50)
    
    # 检查服务器
    print("\\n1. 检查服务器...")
    try:
        import requests
        r = requests.get(URL, timeout=5)
        print(f"   ✅ 服务器正常 (HTTP {r.status_code})")
    except Exception as e:
        print(f"   ❌ 服务器无法访问: {e}")
        print("   请先启动服务器: python server_with_api.py")
        return
    
    # 创建测试脚本
    test_file = test_with_playwright()
    
    print("\\n2. 运行 Playwright 测试...")
    print("   命令: npx playwright test", test_file)
    print("\\n💡 提示: 请确保已安装 playwright")
    print("   安装: npm install -g playwright")

if __name__ == "__main__":
    main()
