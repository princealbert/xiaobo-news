#!/usr/bin/env python3
"""
资讯站 E2E 测试 - 使用 Selenium + webdriver-manager
自动匹配 Chrome 版本
"""

import sys

def test_site():
    print("=" * 50)
    print("🧪 晓波智能资讯站 - E2E 测试")
    print("=" * 50)
    
    try:
        from selenium import webdriver
        from selenium.webdriver.chrome.service import Service
        from selenium.webdriver.chrome.options import Options
        from selenium.webdriver.common.by import By
        from webdriver_manager.chrome import ChromeDriverManager
        
        print("\n1. 初始化浏览器...")
        options = Options()
        options.add_argument('--headless=new')
        options.add_argument('--no-sandbox')
        options.add_argument('--disable-dev-shm-usage')
        options.add_argument('--disable-gpu')
        
        # 自动安装匹配的驱动
        service = Service(ChromeDriverManager().install())
        driver = webdriver.Chrome(service=service, options=options)
        
        print("2. 访问资讯站...")
        driver.get("http://localhost:9000")
        driver.implicitly_wait(10)
        
        # 检查标题
        title = driver.title
        print(f"   📄 标题: {title}")
        
        # 检查分类按钮
        categories = driver.find_elements(By.CLASS_NAME, "category-btn")
        print(f"   🏷️ 分类数量: {len(categories)}")
        
        # 检查文章卡片
        cards = driver.find_elements(By.CLASS_NAME, "news-card")
        print(f"   📰 文章卡片: {len(cards)}")
        
        # 测试点击分类
        if len(categories) > 1:
            print("\n3. 测试分类切换...")
            categories[1].click()  # 点击第二个分类
            driver.implicitly_wait(5)
            
            # 等待加载
            import time
            time.sleep(2)
            
            # 点击"全部"按钮
            all_btn = driver.find_element(By.CSS_SELECTOR, ".category-btn[data-category='all']")
            all_btn.click()
            driver.implicitly_wait(5)
            time.sleep(1)
            
            print("   ✅ '全部'按钮可点击")
        
        # 获取控制台错误
        logs = driver.get_log('browser')
        errors = [log for log in logs if log.level == 'SEVERE']
        
        print("\n📊 测试结果:")
        print("=" * 50)
        
        if errors:
            print("\n❌ 控制台错误:")
            for e in errors[:5]:
                print(f"   - {e.message[:100]}")
        else:
            print("\n✅ 无控制台错误")
        
        print("\n🎉 测试完成!")
        
    except ImportError as e:
        print(f"\n❌ 缺少依赖: {e}")
        print("\n请安装:")
        print("   pip3 install selenium webdriver-manager")
    except Exception as e:
        print(f"\n❌ 测试失败: {e}")
        import traceback
        traceback.print_exc()
    finally:
        try:
            driver.quit()
        except:
            pass

if __name__ == "__main__":
    test_site()
