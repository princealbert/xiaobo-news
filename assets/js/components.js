/**
 * 晓波智能资讯站 - 组件库
 * 包含所有UI组件的渲染函数
 */

// 格式化工具函数
const formatUtils = {
  formatDate: (dateString) => {
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('zh-CN', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      });
    } catch (e) {
      return dateString || '未知日期';
    }
  },
  
  truncateText: (text, maxLength) => {
    if (!text) return '';
    text = String(text);
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  },
  
  formatNumber: (num) => {
    if (typeof num !== 'number' || isNaN(num)) return '0';
    if (num >= 10000) return (num / 10000).toFixed(1) + '万';
    if (num >= 1000) return (num / 1000).toFixed(1) + '千';
    return num.toString();
  },
  
  calculateReadingTime: (content, wordsPerMinute = 200) => {
    if (!content) return 1;
    const text = content.replace(/<[^>]*>/g, ' ').trim();
    const wordCount = text.split(/\s+/).filter(Boolean).length;
    const minutes = Math.max(1, Math.ceil(wordCount / wordsPerMinute));
    return minutes;
  }
};

// 通用加载组件
const LoadingSpinner = () => `
  <div class="loading-spinner">
    <div class="spinner"></div>
    <p>加载中...</p>
  </div>
`;

// 通用错误组件
const ErrorMessage = ({ message, onRetry }) => `
  <div class="error-message">
    <i class="fas fa-exclamation-triangle"></i>
    <div>
      <p>${message}</p>
      ${onRetry ? '<button class="btn btn-primary" onclick="arguments[0].preventDefault(); window.App.loadInitialData();">重新加载</button>' : ''}
    </div>
  </div>
`;

// 头部组件
const HeaderComponent = (state) => `
  <header class="header">
    <div class="header-container">
      <div class="header-logo" onclick="window.App.router.navigateTo('home')">
        <img src="assets/images/logo.svg" alt="晓波智能" class="logo-img">
        <span class="logo-text">晓波智能</span>
      </div>
      
      <nav class="navigation">
        <ul class="nav-menu">
          <li class="nav-item">
            <button class="nav-link ${state.currentPage === 'home' ? 'active' : ''}" 
                    data-route="home">
              首页
            </button>
          </li>
          <li class="nav-item dropdown">
            <button class="nav-link">
              分类 <i class="fas fa-chevron-down"></i>
            </button>
            <ul class="dropdown-menu">
              ${state.categories.map(cat => `
                <li>
                  <button class="dropdown-item" 
                          data-route="category" 
                          data-params="${JSON.stringify({name: cat.name})}">
                    ${cat.name}
                  </button>
                </li>
              `).join('')}
            </ul>
          </li>
          <li class="nav-item">
            <button class="nav-link ${state.currentPage === 'about' ? 'active' : ''}"
                    data-route="about">
              关于我们
            </button>
          </li>
        </ul>
      </nav>
      
      <form class="search-form">
        <input type="text" name="q" placeholder="搜索资讯..." class="search-input">
        <button type="submit" class="search-button">
          <i class="fas fa-search"></i>
        </button>
      </form>
      
      <button class="menu-toggle">
        <span></span>
        <span></span>
        <span></span>
      </button>
    </div>
  </header>
`;

// 英雄区域组件
const HeroComponent = () => `
  <section class="hero">
    <div class="hero-container">
      <div class="hero-content">
        <h1 class="hero-title">AI驱动的智能资讯聚合平台</h1>
        <p class="hero-subtitle">
          聚焦前沿科技、金融、创业等领域，为您提供专业、及时的行业洞察
        </p>
        <div class="hero-stats">
          <div class="stat-item">
            <span class="stat-number">10,000+</span>
            <span class="stat-label">月活跃用户</span>
          </div>
          <div class="stat-item">
            <span class="stat-number">50,000+</span>
            <span class="stat-label">专业文章</span>
          </div>
          <div class="stat-item">
            <span class="stat-number">24/7</span>
            <span class="stat-label">实时更新</span>
          </div>
        </div>
        <div class="hero-actions">
          <button class="btn btn-primary" onclick="window.App.router.navigateTo('home')">立即探索</button>
          <button class="btn btn-secondary" onclick="window.App.router.navigateTo('about')">了解我们</button>
        </div>
      </div>
      <div class="hero-visual">
        <div class="data-flow">
          <div class="flow-node active">数据源</div>
          <div class="flow-arrow"><i class="fas fa-arrow-right"></i></div>
          <div class="flow-node">AI分析</div>
          <div class="flow-arrow"><i class="fas fa-arrow-right"></i></div>
          <div class="flow-node">智能聚合</div>
          <div class="flow-arrow"><i class="fas fa-arrow-right"></i></div>
          <div class="flow-node final">资讯输出</div>
        </div>
      </div>
    </div>
  </section>
`;

// 分类组件
const CategoriesComponent = (state) => {
  const categoryIcons = {
    'AI科技': 'fa-brain',
    '机器人': 'fa-robot',
    '金融科技': 'fa-chart-line',
    '创业投资': 'fa-lightbulb',
    '天津资讯': 'fa-city'
  };
  
  return `
    <section class="categories-section">
      <div class="container">
        <h2 class="section-title">热门分类</h2>
        <div class="categories-grid">
          ${(state.categories || []).map(category => `
            <div class="category-card" 
                 data-route="category" 
                 data-params="${JSON.stringify({name: category.name})}">
              <div class="category-icon">
                <i class="fas ${categoryIcons[category.name] || 'fa-newspaper'}"></i>
              </div>
              <h3>${category.name}</h3>
              <p>${category.description || `深入了解${category.name}领域的最新动态和发展趋势`}</p>
              <button class="category-link">
                探索更多 <i class="fas fa-arrow-right"></i>
              </button>
            </div>
          `).join('')}
        </div>
      </div>
    </section>
  `;
};

// 文章卡片组件
const ArticleCardComponent = (article) => `
  <article class="article-card"
           data-route="article" 
           data-params="${JSON.stringify({id: article.id})}">
    <img 
      src="${article.image_url || 'assets/images/placeholder.jpg'}" 
      alt="${article.title}"
      class="article-image"
      onerror="this.src='assets/images/placeholder.jpg'; this.alt='图片加载失败';">
    <div class="article-content">
      <span class="article-category">${article.category || '未分类'}</span>
      <h3 class="article-title">${article.title}</h3>
      <div class="article-meta">
        <span class="author">${article.author || '晓波智能'}</span>
        <span class="date">${formatUtils.formatDate(article.publish_date)}</span>
      </div>
      <p class="article-excerpt">${formatUtils.truncateText(article.summary || article.content || '', 120)}</p>
      <div class="article-actions">
        <div class="article-stats">
          <span><i class="fas fa-eye"></i> ${formatUtils.formatNumber(article.view_count || 0)}</span>
          <span><i class="fas fa-clock"></i> 5分钟阅读</span>
        </div>
        <button class="btn btn-small btn-outline">
          <i class="fas fa-book-open"></i> 阅读全文
        </button>
      </div>
    </div>
  </article>
`;

// 文章列表组件
const ArticlesComponent = (state) => {
  const { articles = [], loading, error } = state;
  
  if (error && state.currentPage === 'home') {
    return ErrorMessage({ message: error, onRetry: true });
  }
  
  return `
    <section class="articles-section">
      <div class="container">
        <div class="section-header">
          <h2 class="section-title">最新资讯</h2>
          <div class="section-controls">
            <div class="filter-group">
              <select class="filter-select" data-filter="category">
                <option value="all" ${!state.currentCategory ? 'selected' : ''}>全部</option>
                ${(state.categories || []).map(cat => `
                  <option value="${cat.name}" ${state.currentCategory?.name === cat.name ? 'selected' : ''}>${cat.name}</option>
                `).join('')}
              </select>
            </div>
            <form class="search-form">
              <input type="text" name="q" placeholder="搜索文章..." class="search-input">
              <button type="submit" class="search-btn">
                <i class="fas fa-search"></i>
              </button>
            </form>
          </div>
        </div>

        ${loading && state.currentPage === 'home' ? LoadingSpinner() : ''}

        <div class="articles-grid" id="articles-container">
          ${articles.map(article => ArticleCardComponent(article)).join('')}
        </div>

        ${articles.length === 0 && !loading ? `
          <div class="no-articles">
            <i class="fas fa-inbox"></i>
            <h3>没有找到文章</h3>
            <p>尝试使用其他关键词搜索或选择其他分类</p>
          </div>
        ` : ''}

        <div class="load-more-container" style="${articles.length > 0 ? 'display:block' : 'display:none'}">
          <button class="btn btn-outline" id="load-more-btn">
            加载更多资讯
          </button>
        </div>
      </div>
    </section>
  `;
};

// 首页组件
const HomePageComponent = (state) => `
  ${HeroComponent()}
  ${CategoriesComponent(state)}
  ${ArticlesComponent(state)}
`;

// 文章详情页组件
const ArticleDetailComponent = (state) => {
  const { currentArticle, loading, error } = state;
  
  if (loading) {
    return `
      <div class="article-detail-page">
        ${LoadingSpinner()}
      </div>
    `;
  }
  
  if (error) {
    return `
      <div class="article-detail-page">
        ${ErrorMessage({ message: error, onRetry: true })}
      </div>
    `;
  }
  
  if (!currentArticle) {
    return `
      <div class="article-detail-page">
        <div class="error-container">
          <i class="fas fa-file-alt"></i>
          <h2>文章未找到</h2>
          <p>您要查找的文章不存在或已被删除。</p>
          <button class="btn btn-primary" onclick="window.App.router.navigateTo('home')">返回首页</button>
        </div>
      </div>
    `;
  }
  
  const article = currentArticle;
  
  return `
    <div class="article-detail-page">
      <article class="article-content">
        <div class="article-header">
          <nav class="breadcrumb">
            <a href="#" onclick="event.preventDefault(); window.App.router.navigateTo('home')">首页</a>
            <span class="separator">/</span>
            <a href="#" onclick="event.preventDefault(); window.App.router.navigateTo('category', {name: '${article.category}'})">${article.category || '未分类'}</a>
            <span class="separator">/</span>
            <span class="current">${article.title}</span>
          </nav>
          
          <h1 class="article-title">${article.title}</h1>
          
          <div class="article-meta">
            <div class="meta-item">
              <i class="fas fa-user"></i>
              <span class="author">${article.author || '晓波智能'}</span>
            </div>
            <div class="meta-item">
              <i class="fas fa-calendar-alt"></i>
              <time class="publish-date">${formatUtils.formatDate(article.publish_date)}</time>
            </div>
            <div class="meta-item">
              <i class="fas fa-clock"></i>
              <span class="reading-time">${formatUtils.calculateReadingTime(article.content || '')}分钟阅读</span>
            </div>
            <div class="meta-item">
              <i class="fas fa-eye"></i>
              <span class="view-count">${formatUtils.formatNumber(article.view_count || 0)}次浏览</span>
            </div>
            <div class="meta-item">
              <i class="fas fa-tag"></i>
              <span class="category">${article.category}</span>
            </div>
          </div>
        </div>
        
        <div class="article-body">
          <div class="article-image">
            <img 
              src="${article.image_url || 'assets/images/article-placeholder.jpg'}" 
              alt="${article.title}"
              onerror="this.src='assets/images/article-placeholder.jpg';">
          </div>
          
          <div class="article-summary">
            ${article.summary || formatUtils.truncateText(article.content || '', 200) + '...'}
          </div>
          
          <div class="article-text">
            ${(article.content || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/\n/g, '<br>')}
          </div>
        </div>
      </article>
      
      <aside class="article-sidebar">
        <!-- 目录 -->
        <div class="widget toc-widget">
          <h3 class="widget-title">目录</h3>
          <div class="toc-content">
            <p>本文暂无目录</p>
          </div>
        </div>
        
        <!-- 相关文章 -->
        <div class="widget related-articles">
          <h3 class="widget-title">相关文章</h3>
          <div class="related-list">
            <div class="no-related">
              <p>暂无相关文章</p>
            </div>
          </div>
        </div>
        
        <!-- 分享按钮 -->
        <div class="widget share-widget">
          <h3 class="widget-title">分享文章</h3>
          <div class="share-buttons">
            <button class="share-btn wechat" title="分享到微信">
              <i class="fab fa-weixin"></i>
            </button>
            <button class="share-btn weibo" title="分享到微博">
              <i class="fab fa-weibo"></i>
            </button>
            <button class="share-btn qq" title="分享到QQ">
              <i class="fab fa-qq"></i>
            </button>
            <button class="share-btn linkedin" title="分享到LinkedIn">
              <i class="fab fa-linkedin"></i>
            </button>
          </div>
        </div>
        
        <!-- 订阅 -->
        <div class="widget newsletter-widget">
          <h3 class="widget-title">获取更多资讯</h3>
          <p>订阅我们的简报，每周为您精选最重要的行业资讯</p>
          <form class="newsletter-form">
            <input type="email" placeholder="输入您的邮箱地址" required>
            <button type="submit" class="btn btn-primary">订阅</button>
          </form>
        </div>
      </aside>
    </div>
  `;
};

// 分类页面组件
const CategoryPageComponent = (state) => {
  const { currentCategory, articles = [], loading, error } = state;
  
  if (!currentCategory) {
    return `
      <div class="category-page">
        <div class="error-container">
          <i class="fas fa-folder"></i>
          <h2>分类未指定</h2>
          <p>请选择一个分类查看相关内容。</p>
          <button class="btn btn-primary" onclick="window.App.router.navigateTo('home')">返回首页</button>
        </div>
      </div>
    `;
  }
  
  const getCategoryDescription = (categoryName) => {
    const descriptions = {
      'AI科技': '关注人工智能、机器学习、深度学习、自然语言处理等前沿技术的最新动态和发展趋势',
      '机器人': '探索机器人技术、自动化、智能制造、人机交互等领域的创新应用',
      '金融科技': '分析金融科技创新、区块链、数字货币、支付科技等行业动态',
      '创业投资': '报道创业故事、投资动态、市场分析、商业策略等创业投资资讯',
      '天津资讯': '聚焦天津市本地科技企业、政策动态、产业发展等地方资讯'
    };
    
    return descriptions[categoryName] || '关注该领域的最新资讯和深度分析';
  };

  const getCategoryIcon = (categoryName) => {
    const icons = {
      'AI科技': 'fa-brain',
      '机器人': 'fa-robot',
      '金融科技': 'fa-chart-line',
      '创业投资': 'fa-lightbulb',
      '天津资讯': 'fa-city'
    };
    
    return icons[categoryName] || 'fa-newspaper';
  };
  
  return `
    <div class="category-page">
      <header class="category-header">
        <div class="container">
          <nav class="breadcrumb">
            <a href="#" onclick="event.preventDefault(); window.App.router.navigateTo('home')">首页</a>
            <span class="separator">/</span>
            <span class="current">${currentCategory.name}</span>
          </nav>
          
          <div class="category-intro">
            <div class="category-icon-large">
              <i class="fas ${getCategoryIcon(currentCategory.name)}"></i>
            </div>
            <h1 class="category-title">${currentCategory.name}</h1>
            <p class="category-description">${getCategoryDescription(currentCategory.name)}</p>
            
            <div class="category-stats">
              <div class="stat-item">
                <span class="stat-number">${articles.length}</span>
                <span class="stat-label">文章数量</span>
              </div>
              <div class="stat-item">
                <span class="stat-number">24/7</span>
                <span class="stat-label">实时更新</span>
              </div>
              <div class="stat-item">
                <span class="stat-number">98%</span>
                <span class="stat-label">准确率</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main class="category-main">
        <div class="container">
          <div class="section-header">
            <h2 class="section-title">${currentCategory.name}资讯</h2>
            <div class="section-meta">
              <span class="results-count">共 <strong>${articles.length}</strong> 篇文章</span>
            </div>
          </div>
          
          ${error ? ErrorMessage({ message: error, onRetry: true }) : ''}
          
          ${loading ? LoadingSpinner() : ''}
          
          <div class="articles-grid" id="articles-container">
            ${articles.map(article => ArticleCardComponent(article)).join('')}
          </div>

          ${articles.length === 0 && !loading ? `
            <div class="no-articles">
              <i class="fas fa-inbox"></i>
              <h3>该分类下暂无文章</h3>
              <p>请稍后再来查看最新资讯</p>
            </div>
          ` : ''}

          <div class="load-more-container" style="${articles.length > 0 ? 'display:block' : 'display:none'}">
            <button class="btn btn-outline" id="load-more-btn">
              加载更多
            </button>
          </div>
        </div>
      </main>
    </div>
  `;
};

// 关于页面组件
const AboutPageComponent = (state) => `
  <div class="about-page">
    <section class="hero" style="background: linear-gradient(135deg, #6B7280 0%, #374151 100%);">
      <div class="hero-container" style="text-align: center; grid-template-columns: 1fr;">
        <div class="hero-content">
          <h1 class="hero-title">关于我们</h1>
          <p class="hero-subtitle">
            晓波智能是一个AI驱动的专业资讯聚合平台，专注于前沿科技、金融、创业等领域
          </p>
        </div>
      </div>
    </section>
    
    <div class="container" style="padding: var(--spacing-2xl) 0;">
      <div class="about-content">
        <h2>我们的使命</h2>
        <p>
          晓波智能致力于通过AI技术聚合和分析全球范围内的专业资讯，
          为用户提供及时、准确、深入的行业洞察。
        </p>
        
        <h2>我们的优势</h2>
        <div class="features-grid">
          <div class="feature-card">
            <i class="fas fa-brain"></i>
            <h3>AI驱动</h3>
            <p>利用先进的人工智能技术自动分析和聚合资讯</p>
          </div>
          <div class="feature-card">
            <i class="fas fa-bolt"></i>
            <h3>实时更新</h3>
            <p>24/7不间断监控和更新最新资讯</p>
          </div>
          <div class="feature-card">
            <i class="fas fa-filter"></i>
            <h3>精准分类</h3>
            <p>智能分类和标签系统，便于用户快速查找</p>
          </div>
          <div class="feature-card">
            <i class="fas fa-chart-line"></i>
            <h3>深度分析</h3>
            <p>提供深度分析和趋势预测</p>
          </div>
        </div>
      </div>
    </div>
  </div>
`;

// 订阅组件
const NewsletterComponent = () => `
  <section class="newsletter-section">
    <div class="container">
      <div class="newsletter-content">
        <div class="newsletter-text">
          <h3>订阅我们的资讯简报</h3>
          <p>每周精选最重要的行业资讯，直接发送到您的邮箱</p>
        </div>
        <form class="newsletter-form">
          <input type="email" name="email" placeholder="请输入您的邮箱地址" required>
          <button type="submit" class="btn btn-primary">立即订阅</button>
        </form>
      </div>
    </div>
  </section>
`;

// 页脚组件
const FooterComponent = (state) => `
  <footer class="footer">
    <div class="container">
      <div class="footer-grid">
        <div class="footer-column">
          <div class="footer-logo">
            <img src="assets/images/logo.svg" alt="晓波智能">
            <span>晓波智能</span>
          </div>
          <p>AI驱动的专业资讯聚合平台，为您的决策提供智慧支持。</p>
          <div class="social-links">
            <a href="#"><i class="fab fa-weibo"></i></a>
            <a href="#"><i class="fab fa-weixin"></i></a>
            <a href="#"><i class="fab fa-twitter"></i></a>
            <a href="#"><i class="fab fa-linkedin"></i></a>
          </div>
        </div>
        
        <div class="footer-column">
          <h4>快速链接</h4>
          <ul>
            <li><a href="#" onclick="event.preventDefault(); window.App.router.navigateTo('home')">首页</a></li>
            <li><a href="#" onclick="event.preventDefault(); window.App.router.navigateTo('about')">关于我们</a></li>
            <li><a href="#">联系我们</a></li>
            <li><a href="#">隐私政策</a></li>
            <li><a href="#">服务条款</a></li>
          </ul>
        </div>
        
        <div class="footer-column">
          <h4>热门分类</h4>
          <ul>
            ${(state.categories || []).slice(0, 5).map(cat => `
              <li>
                <a href="#" onclick="event.preventDefault(); window.App.router.navigateTo('category', {name: '${cat.name}'})">${cat.name}</a>
              </li>
            `).join('')}
          </ul>
        </div>
        
        <div class="footer-column">
          <h4>联系方式</h4>
          <ul class="contact-info">
            <li><i class="fas fa-envelope"></i> contact@xiaobointelligence.com</li>
            <li><i class="fas fa-phone"></i> +86 138-0000-0000</li>
            <li><i class="fas fa-map-marker-alt"></i> 天津市滨海新区</li>
          </ul>
        </div>
      </div>
      
      <div class="footer-bottom">
        <p>&copy; 2026 晓波智能. 保留所有权利. 津ICP备00000000号</p>
      </div>
    </div>
  </footer>
`;

// 将组件函数暴露到全局
window.Components = {
  HeaderComponent,
  HeroComponent,
  CategoriesComponent,
  ArticlesComponent,
  ArticleCardComponent,
  HomePageComponent,
  ArticleDetailComponent,
  CategoryPageComponent,
  AboutPageComponent,
  NewsletterComponent,
  FooterComponent,
  LoadingSpinner,
  ErrorMessage,
  formatUtils
};