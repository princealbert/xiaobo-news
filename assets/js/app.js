/**
 * 晓波智能资讯站 - 核心应用逻辑
 * 使用原生JavaScript实现SPA架构
 */

// 应用主类
class App {
  constructor() {
    this.state = {
      currentPage: 'home',
      currentArticle: null,
      currentCategory: null,
      articles: [],
      categories: [],
      loading: false,
      error: null
    };
    
    this.api = new ApiClient();
    this.router = new Router();
  }
  
  // 初始化应用
  async initialize() {
    console.log('Initializing Xiaobo Intelligence News App...');
    
    try {
      // 初始化路由
      this.router.init();
      
      // 加载初始数据
      await this.loadInitialData();
      
      // 渲染初始页面
      this.render();
      
      // 监听路由变化
      window.addEventListener('routeChanged', (e) => {
        this.handleRouteChange(e.detail);
      });
      
      console.log('App initialized successfully');
    } catch (error) {
      console.error('Failed to initialize app:', error);
      this.setState({ error: '应用初始化失败' });
    }
  }
  
  // 加载初始数据
  async loadInitialData() {
    this.setState({ loading: true });
    
    try {
      // 并行加载分类和首页文章
      const [categories, articles] = await Promise.all([
        this.api.getCategories(),
        this.api.getArticles({ page: 1, limit: 9 })
      ]);
      
      this.setState({
        categories,
        articles: articles.articles || [],
        loading: false
      });
      
      console.log('Initial data loaded successfully');
    } catch (error) {
      console.error('Failed to load initial data:', error);
      this.setState({ 
        error: '加载数据失败', 
        loading: false,
        categories: [], // 使用默认分类
        articles: []
      });
    }
  }
  
  // 处理路由变化
  handleRouteChange(route) {
    console.log('Route changed:', route);
    
    switch (route.type) {
      case 'home':
        this.goToHome();
        break;
      case 'article':
        this.goToArticle(route.params.id);
        break;
      case 'category':
        this.goToCategory(route.params.name);
        break;
      case 'about':
        this.goToAbout();
        break;
      default:
        this.goToHome();
    }
  }
  
  // 导航到首页
  async goToHome() {
    this.setState({ currentPage: 'home', currentArticle: null, currentCategory: null });
    await this.loadInitialData(); // 重新加载首页数据
    this.render();
  }
  
  // 导航到文章页
  async goToArticle(articleId) {
    this.setState({ loading: true, error: null });
    
    try {
      const article = await this.api.getArticle(articleId);
      this.setState({ 
        currentPage: 'article', 
        currentArticle: article,
        loading: false 
      });
      this.render();
    } catch (error) {
      console.error('Failed to load article:', error);
      this.setState({ 
        error: '加载文章失败', 
        loading: false 
      });
      this.render();
    }
  }
  
  // 导航到分类页
  async goToCategory(categoryName) {
    this.setState({ loading: true, error: null });
    
    try {
      const articles = await this.api.getArticlesByCategory(categoryName, { page: 1, limit: 9 });
      this.setState({ 
        currentPage: 'category', 
        currentCategory: { name: categoryName },
        articles: articles.articles || [],
        loading: false 
      });
      this.render();
    } catch (error) {
      console.error('Failed to load category:', error);
      this.setState({ 
        error: `加载分类"${categoryName}"失败`, 
        loading: false 
      });
      this.render();
    }
  }
  
  // 导航到关于页
  goToAbout() {
    this.setState({ currentPage: 'about', currentArticle: null, currentCategory: null });
    this.render();
  }
  
  // 更新状态
  setState(newState) {
    this.state = { ...this.state, ...newState };
    this.notifyStateChange();
  }
  
  // 通知状态变化
  notifyStateChange() {
    // 触发状态变化事件
    window.dispatchEvent(new CustomEvent('stateChanged', {
      detail: this.state
    }));
  }
  
  // 渲染应用
  render() {
    const headerContainer = document.getElementById('header-container');
    const mainContainer = document.getElementById('main-container');
    const footerContainer = document.getElementById('footer-container');
    
    if (headerContainer) {
      headerContainer.innerHTML = HeaderComponent(this.state);
    }
    
    if (mainContainer) {
      switch (this.state.currentPage) {
        case 'article':
          mainContainer.innerHTML = ArticleDetailComponent(this.state);
          break;
        case 'category':
          mainContainer.innerHTML = CategoryPageComponent(this.state);
          break;
        case 'about':
          mainContainer.innerHTML = AboutPageComponent(this.state);
          break;
        default:
          mainContainer.innerHTML = HomePageComponent(this.state);
      }
    }
    
    if (footerContainer) {
      footerContainer.innerHTML = FooterComponent(this.state);
    }
    
    // 执行页面特定的初始化
    this.initPageScripts();
  }
  
  // 初始化页面脚本
  initPageScripts() {
    // 为导航链接添加事件监听器
    const navLinks = document.querySelectorAll('.nav-link, .category-link, .article-card, .related-item');
    navLinks.forEach(link => {
      if (!link.dataset.initialized) {
        link.addEventListener('click', (e) => {
          e.preventDefault();
          
          // 获取目标路由
          const routeType = link.dataset.route;
          const routeParams = link.dataset.params ? JSON.parse(link.dataset.params) : {};
          
          if (routeType) {
            this.router.navigateTo(routeType, routeParams);
          }
        });
        
        link.dataset.initialized = 'true';
      }
    });
    
    // 初始化搜索功能
    const searchForms = document.querySelectorAll('.search-form');
    searchForms.forEach(form => {
      if (!form.dataset.initialized) {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const searchInput = form.querySelector('input[name="q"]');
          if (searchInput && searchInput.value.trim()) {
            this.router.navigateTo('search', { q: searchInput.value.trim() });
          }
        });
        
        form.dataset.initialized = 'true';
      }
    });
    
    // 初始化分类筛选
    const categoryFilters = document.querySelectorAll('.filter-select[data-filter="category"]');
    categoryFilters.forEach(select => {
      if (!select.dataset.initialized) {
        select.addEventListener('change', (e) => {
          const category = e.target.value;
          if (category && category !== 'all') {
            this.router.navigateTo('category', { name: category });
          } else {
            this.router.navigateTo('home');
          }
        });
        
        select.dataset.initialized = 'true';
      }
    });
    
    // 初始化加载更多按钮
    const loadMoreBtn = document.getElementById('load-more-btn');
    if (loadMoreBtn && !loadMoreBtn.dataset.initialized) {
      loadMoreBtn.addEventListener('click', () => {
        this.loadMoreArticles();
      });
      loadMoreBtn.dataset.initialized = 'true';
    }
  }
  
  // 加载更多文章
  async loadMoreArticles() {
    // 此方法将在HomePageComponent中实现具体的加载逻辑
    console.log('Loading more articles...');
  }
}

// API客户端类
class ApiClient {
  constructor(baseURL = '/api') {
    this.baseURL = baseURL;
  }
  
  // 构建查询参数字符串
  buildQueryString(params) {
    const filteredParams = Object.fromEntries(
      Object.entries(params).filter(([_, value]) => value !== null && value !== undefined)
    );
    
    const searchParams = new URLSearchParams(filteredParams);
    return searchParams.toString();
  }
  
  // 处理API响应
  async handleResponse(response) {
    if (!response.ok) {
      throw new Error(`API请求失败: ${response.status} ${response.statusText}`);
    }
    
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    } else {
      return await response.text();
    }
  }
  
  // 获取文章列表
  async getArticles({ page = 1, limit = 10, category = null, search = null } = {}) {
    try {
      const params = { page, limit, category, search };
      const queryString = this.buildQueryString(params);
      const url = `${this.baseURL}/news?${queryString}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      return await this.handleResponse(response);
    } catch (error) {
      console.error('获取文章列表失败:', error);
      // 返回模拟数据作为fallback
      return {
        articles: [
          {
            id: 1,
            title: "人工智能技术迎来新突破",
            summary: "最新的AI技术在多个领域取得重要进展...",
            category: "AI科技",
            author: "技术分析师",
            publish_date: "2026-02-01T10:00:00Z",
            image_url: "/assets/images/article-placeholder.jpg",
            view_count: 1250
          }
        ],
        pagination: { current_page: 1, total_pages: 1, total_items: 1, has_next: false }
      };
    }
  }
  
  // 获取单篇文章
  async getArticle(articleId) {
    try {
      const url = `${this.baseURL}/article?id=${articleId}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      return await this.handleResponse(response);
    } catch (error) {
      console.error(`获取文章(${articleId})失败:`, error);
      // 返回模拟数据作为fallback
      return {
        id: articleId,
        title: "示例文章标题",
        content: "<p>这是示例文章内容...</p>",
        summary: "这是文章摘要...",
        category: "AI科技",
        author: "系统",
        publish_date: "2026-02-01T10:00:00Z",
        image_url: "/assets/images/article-placeholder.jpg",
        view_count: 0
      };
    }
  }
  
  // 获取热门文章
  async getPopularArticles(limit = 5) {
    try {
      const url = `${this.baseURL}/popular?limit=${limit}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      return await this.handleResponse(response);
    } catch (error) {
      console.error('获取热门文章失败:', error);
      return [];
    }
  }
  
  // 获取分类列表
  async getCategories() {
    try {
      const url = `${this.baseURL}/categories`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      return await this.handleResponse(response);
    } catch (error) {
      console.error('获取分类列表失败:', error);
      // 返回默认分类作为备用
      return [
        { id: 'ai-tech', name: 'AI科技', description: '人工智能、机器学习、深度学习' },
        { id: 'robotics', name: '机器人', description: '机器人技术、自动化、智能制造' },
        { id: 'fintech', name: '金融科技', description: '金融创新、区块链、数字货币' },
        { id: 'startups', name: '创业投资', description: '创业故事、投资动态、市场分析' },
        { id: 'local-news', name: '天津资讯', description: '天津市本地科技企业、政策动态' }
      ];
    }
  }
  
  // 搜索文章
  async searchArticles(query, { page = 1, limit = 10 } = {}) {
    try {
      const params = { q: query, page, limit };
      const queryString = this.buildQueryString(params);
      const url = `${this.baseURL}/search?${queryString}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      return await this.handleResponse(response);
    } catch (error) {
      console.error(`搜索文章("${query}")失败:`, error);
      return { articles: [], pagination: { current_page: 1, total_pages: 0, total_items: 0, has_next: false } };
    }
  }
  
  // 获取分类下的文章
  async getArticlesByCategory(category, { page = 1, limit = 10 } = {}) {
    try {
      const params = { page, limit };
      const queryString = this.buildQueryString(params);
      const url = `${this.baseURL}/category/${encodeURIComponent(category)}?${queryString}`;
      
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      return await this.handleResponse(response);
    } catch (error) {
      console.error(`获取分类("${category}")文章失败:`, error);
      return { articles: [], pagination: { current_page: 1, total_pages: 0, total_items: 0, has_next: false } };
    }
  }
}

// 路由器类
class Router {
  constructor() {
    this.routes = {
      '/': { type: 'home' },
      '/article/:id': { type: 'article' },
      '/category/:name': { type: 'category' },
      '/about': { type: 'about' },
      '/search': { type: 'search' }
    };
  }
  
  init() {
    // 监听浏览器前进后退事件
    window.addEventListener('popstate', (e) => {
      this.handleRoute(window.location.pathname);
    });
    
    // 初始化当前路由
    this.handleRoute(window.location.pathname);
  }
  
  navigateTo(type, params = {}) {
    let path = '';
    
    switch (type) {
      case 'home':
        path = '/';
        break;
      case 'article':
        path = `/article/${params.id}`;
        break;
      case 'category':
        path = `/category/${params.name}`;
        break;
      case 'about':
        path = '/about';
        break;
      case 'search':
        path = `/search?q=${encodeURIComponent(params.q)}`;
        break;
      default:
        path = '/';
    }
    
    // 更新浏览器历史记录
    history.pushState({}, '', path);
    
    // 触发路由变化事件
    window.dispatchEvent(new CustomEvent('routeChanged', {
      detail: { type, params }
    }));
  }
  
  handleRoute(pathname) {
    // 简单的路由匹配
    if (pathname.startsWith('/article/')) {
      const id = pathname.split('/')[2];
      if (id) {
        window.dispatchEvent(new CustomEvent('routeChanged', {
          detail: { type: 'article', params: { id: parseInt(id) } }
        }));
        return;
      }
    } else if (pathname.startsWith('/category/')) {
      const name = pathname.split('/')[2];
      if (name) {
        window.dispatchEvent(new CustomEvent('routeChanged', {
          detail: { type: 'category', params: { name } }
        }));
        return;
      }
    } else if (pathname === '/about') {
      window.dispatchEvent(new CustomEvent('routeChanged', {
        detail: { type: 'about', params: {} }
      }));
      return;
    } else if (pathname.startsWith('/search')) {
      const urlParams = new URLSearchParams(window.location.search);
      const q = urlParams.get('q');
      if (q) {
        window.dispatchEvent(new CustomEvent('routeChanged', {
          detail: { type: 'search', params: { q } }
        }));
        return;
      }
    }
    
    // 默认首页
    window.dispatchEvent(new CustomEvent('routeChanged', {
      detail: { type: 'home', params: {} }
    }));
  }
}

// 创建全局实例
const AppInstance = new App();
window.App = AppInstance;