/**
 * 晓波智能资讯站 - 专业JavaScript交互脚本
 * 实现现代化的用户交互体验
 */

// 应用状态管理
const AppState = {
    currentPage: 1,
    isLoading: false,
    currentFilter: 'all',
    searchQuery: '',
    hasNextPage: true,
    itemsPerPage: 9,
    articlesData: [],
    popularArticles: [],
    categories: [
        { id: 'ai-tech', name: 'AI科技', icon: 'fa-brain' },
        { id: 'robotics', name: '机器人', icon: 'fa-robot' },
        { id: 'fintech', name: '金融科技', icon: 'fa-chart-line' },
        { id: 'startups', name: '创业投资', icon: 'fa-lightbulb' },
        { id: 'local-news', name: '天津资讯', icon: 'fa-city' }
    ]
};

// DOM元素缓存
const domElements = {
    navToggle: null,
    navMenu: null,
    globalSearch: null,
    searchBtn: null,
    articlesContainer: null,
    loadMoreBtn: null,
    filterButtons: null,
    backToTopBtn: null,
    newsletterForm: null,
    newsletterEmail: null,
    subscribeBtn: null,
    skeletonLoader: null
};

// API服务
const ApiService = {
    /**
     * 获取文章列表
     * @param {number} page - 页码
     * @param {number} limit - 每页数量
     * @param {string} category - 分类筛选
     * @param {string} search - 搜索关键词
     * @returns {Promise<Object>} 文章列表响应
     */
    async getArticles(page = 1, limit = 9, category = null, search = null) {
        try {
            let apiUrl = `/api/news?page=${page}&limit=${limit}`;
            if (category && category !== 'all') {
                apiUrl += `&category=${encodeURIComponent(category)}`;
            }
            if (search && search.trim()) {
                apiUrl += `&search=${encodeURIComponent(search.trim())}`;
            }
            
            const response = await fetch(apiUrl);
            
            if (!response.ok) {
                throw new Error(`API请求失败: ${response.status} ${response.statusText}`);
            }
            
            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.message || 'API返回错误');
            }
            
            return data;
        } catch (error) {
            console.error('获取文章失败:', error);
            throw error;
        }
    },

    /**
     * 获取热门文章
     * @param {number} limit - 数量限制
     * @returns {Promise<Array>} 热门文章列表
     */
    async getPopularArticles(limit = 5) {
        try {
            const response = await fetch(`/api/popular?limit=${limit}`);
            
            if (!response.ok) {
                throw new Error(`热门文章API请求失败: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (!Array.isArray(data)) {
                throw new Error('热门文章API返回格式错误');
            }
            
            return data;
        } catch (error) {
            console.error('获取热门文章失败:', error);
            return [];
        }
    },

    /**
     * 获取分类列表
     * @returns {Promise<Array>} 分类列表
     */
    async getCategories() {
        try {
            const response = await fetch('/api/categories');
            
            if (!response.ok) {
                throw new Error(`分类API请求失败: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (!Array.isArray(data)) {
                throw new Error('分类API返回格式错误');
            }
            
            return data;
        } catch (error) {
            console.error('获取分类失败:', error);
            return [];
        }
    }
};

// UI组件
const UIComponents = {
    /**
     * 创建文章卡片
     * @param {Object} article - 文章对象
     * @returns {HTMLElement} 文章卡片DOM元素
     */
    createArticleCard(article) {
        const card = document.createElement('article');
        card.className = 'article-card';
        card.setAttribute('data-article-id', article.id);
        
        // 格式化日期
        const formattedDate = this.formatDate(article.publish_date);
        
        card.innerHTML = `
            <img src="${article.image_url || 'assets/images/placeholder.jpg'}" 
                 alt="${article.title}" 
                 class="article-image"
                 onerror="this.src='assets/images/placeholder.jpg'; this.alt='图片加载失败';">
            <div class="article-content">
                <span class="article-category">${article.category || '未分类'}</span>
                <h3 class="article-title">${article.title}</h3>
                <div class="article-meta">
                    <span class="author">${article.author || '晓波智能'}</span>
                    <span class="date">${formattedDate}</span>
                </div>
                <p class="article-excerpt">${this.truncateText(article.summary || article.content || '', 120)}</p>
                <div class="article-actions">
                    <div class="article-stats">
                        <span><i class="fas fa-eye"></i> ${article.view_count || 0}</span>
                        <span><i class="fas fa-clock"></i> 5分钟阅读</span>
                    </div>
                    <a href="/article/${article.id}" class="btn btn-small btn-outline">
                        <i class="fas fa-book-open"></i> 阅读全文
                    </a>
                </div>
            </div>
        `;
        
        // 添加点击事件
        card.addEventListener('click', (e) => {
            if (!e.target.closest('a, button')) {
                window.location.href = `/article/${article.id}`;
            }
        });
        
        return card;
    },

    /**
     * 创建分类卡片
     * @param {Object} category - 分类对象
     * @returns {HTMLElement} 分类卡片DOM元素
     */
    createCategoryCard(category) {
        const card = document.createElement('div');
        card.className = 'category-card';
        card.setAttribute('data-category', category.id);
        
        card.innerHTML = `
            <div class="category-icon">
                <i class="fas ${category.icon}"></i>
            </div>
            <h3>${category.name}</h3>
            <p>${category.description || `深入了解${category.name}领域的最新动态和发展趋势`}</p>
            <a href="/category/${category.id}" class="category-link">
                探索更多 <i class="fas fa-arrow-right"></i>
            </a>
        `;
        
        return card;
    },

    /**
     * 显示加载状态
     */
    showLoading() {
        AppState.isLoading = true;
        if (domElements.loadMoreBtn) {
            const btnText = domElements.loadMoreBtn.querySelector('.btn-text');
            const btnLoading = domElements.loadMoreBtn.querySelector('.btn-loading');
            if (btnText) btnText.style.display = 'none';
            if (btnLoading) btnLoading.style.display = 'inline';
        }
    },

    /**
     * 隐藏加载状态
     */
    hideLoading() {
        AppState.isLoading = false;
        if (domElements.loadMoreBtn) {
            const btnText = domElements.loadMoreBtn.querySelector('.btn-text');
            const btnLoading = domElements.loadMoreBtn.querySelector('.btn-loading');
            if (btnText) btnText.style.display = 'inline';
            if (btnLoading) btnLoading.style.display = 'none';
        }
    },

    /**
     * 显示骨架屏
     */
    showSkeleton() {
        if (domElements.articlesContainer && !domElements.skeletonLoader) {
            const skeleton = document.createElement('div');
            skeleton.className = 'skeleton-loader';
            skeleton.innerHTML = Array.from({length: 6}, () => `
                <div class="skeleton-card">
                    <div class="skeleton-image"></div>
                    <div class="skeleton-content">
                        <div class="skeleton-title"></div>
                        <div class="skeleton-meta"></div>
                        <div class="skeleton-excerpt"></div>
                        <div class="skeleton-button"></div>
                    </div>
                </div>
            `).join('');
            
            domElements.articlesContainer.innerHTML = '';
            domElements.articlesContainer.appendChild(skeleton);
            domElements.skeletonLoader = skeleton;
        }
    },

    /**
     * 隐藏骨架屏
     */
    hideSkeleton() {
        if (domElements.skeletonLoader) {
            domElements.skeletonLoader.remove();
            domElements.skeletonLoader = null;
        }
    },

    /**
     * 显示错误消息
     * @param {string} message - 错误消息
     */
    showError(message) {
        const errorDiv = document.createElement('div');
        errorDiv.className = 'alert alert-error';
        errorDiv.innerHTML = `
            <div style="
                background: #fee2e2;
                color: #dc2626;
                padding: var(--spacing-md);
                border-radius: var(--radius-md);
                margin: var(--spacing-md) 0;
                border-left: 4px solid #dc2626;
                display: flex;
                align-items: center;
                gap: var(--spacing-sm);
            ">
                <i class="fas fa-exclamation-circle"></i>
                <span>${message}</span>
            </div>
        `;
        
        if (domElements.articlesContainer) {
            domElements.articlesContainer.insertBefore(errorDiv, domElements.articlesContainer.firstChild);
            
            // 5秒后自动移除
            setTimeout(() => {
                errorDiv.remove();
            }, 5000);
        }
    },

    /**
     * 格式化日期
     * @param {string} dateString - 日期字符串
     * @returns {string} 格式化后的日期
     */
    formatDate(dateString) {
        try {
            const date = new Date(dateString);
            const now = new Date();
            const diffTime = Math.abs(now - date);
            const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
            
            if (diffDays === 1) {
                return '昨天';
            } else if (diffDays < 7) {
                return `${diffDays}天前`;
            } else {
                return date.toLocaleDateString('zh-CN', {
                    year: 'numeric',
                    month: '2-digit',
                    day: '2-digit'
                });
            }
        } catch (e) {
            return dateString || '未知日期';
        }
    },

    /**
     * 截断文本
     * @param {string} text - 原始文本
     * @param {number} maxLength - 最大长度
     * @returns {string} 截断后的文本
     */
    truncateText(text, maxLength) {
        if (!text) return '';
        
        text = String(text);
        if (text.length <= maxLength) {
            return text;
        }
        
        return text.substring(0, maxLength) + '...';
    }
};

// 搜索功能
const SearchService = {
    searchTimeout: null,

    /**
     * 初始化搜索功能
     */
    init() {
        if (domElements.globalSearch) {
            domElements.globalSearch.addEventListener('input', (e) => {
                this.handleSearchInput(e.target.value);
            });
        }

        if (domElements.searchBtn) {
            domElements.searchBtn.addEventListener('click', () => {
                const query = domElements.globalSearch?.value.trim();
                if (query) {
                    this.performSearch(query);
                }
            });
        }

        // 支持回车键搜索
        if (domElements.globalSearch) {
            domElements.globalSearch.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    const query = e.target.value.trim();
                    if (query) {
                        this.performSearch(query);
                    }
                }
            });
        }
    },

    /**
     * 处理搜索输入（防抖）
     * @param {string} query - 搜索关键词
     */
    handleSearchInput(query) {
        clearTimeout(this.searchTimeout);
        this.searchTimeout = setTimeout(() => {
            if (query.trim()) {
                this.performSearch(query.trim());
            } else {
                // 如果清空搜索框，恢复之前的筛选
                this.clearSearch();
            }
        }, 500);
    },

    /**
     * 执行搜索
     * @param {string} query - 搜索关键词
     */
    async performSearch(query) {
        try {
            AppState.searchQuery = query;
            AppState.currentPage = 1;
            AppState.hasNextPage = true;
            
            UIComponents.showSkeleton();
            UIComponents.hideLoading();
            
            const result = await ApiService.getArticles(1, AppState.itemsPerPage, null, query);
            this.displaySearchResults(result);
        } catch (error) {
            console.error('搜索失败:', error);
            UIComponents.showError('搜索失败，请稍后重试');
            UIComponents.hideSkeleton();
        }
    },

    /**
     * 显示搜索结果
     * @param {Object} result - 搜索结果
     */
    displaySearchResults(result) {
        UIComponents.hideSkeleton();
        
        if (!domElements.articlesContainer) return;
        
        const articles = result.articles || [];
        AppState.hasNextPage = result.pagination?.has_next || false;
        
        if (articles.length === 0) {
            domElements.articlesContainer.innerHTML = `
                <div style="
                    grid-column: 1 / -1;
                    text-align: center;
                    padding: var(--spacing-2xl);
                    color: var(--neutral-medium);
                ">
                    <i class="fas fa-search fa-3x mb-4" style="opacity: 0.3;"></i>
                    <h3>未找到相关文章</h3>
                    <p>尝试使用其他关键词搜索</p>
                </div>
            `;
            return;
        }
        
        domElements.articlesContainer.innerHTML = '';
        articles.forEach(article => {
            const card = UIComponents.createArticleCard(article);
            domElements.articlesContainer.appendChild(card);
        });
        
        // 更新加载更多按钮状态
        this.updateLoadMoreButton();
    },

    /**
     * 清空搜索
     */
    clearSearch() {
        AppState.searchQuery = '';
        this.loadFilteredArticles();
    },

    /**
     * 更新加载更多按钮状态
     */
    updateLoadMoreButton() {
        if (domElements.loadMoreBtn) {
            domElements.loadMoreBtn.style.display = AppState.hasNextPage ? 'block' : 'none';
        }
    }
};

// 导航功能
const NavigationService = {
    /**
     * 初始化导航功能
     */
    init() {
        if (domElements.navToggle) {
            domElements.navToggle.addEventListener('click', () => {
                this.toggleMobileMenu();
            });
        }

        // 点击外部关闭移动端菜单
        document.addEventListener('click', (e) => {
            if (domElements.navMenu && !domElements.navMenu.contains(e.target) && !domElements.navToggle.contains(e.target)) {
                this.closeMobileMenu();
            }
        });
    },

    /**
     * 切换移动端菜单
     */
    toggleMobileMenu() {
        if (domElements.navMenu) {
            domElements.navMenu.classList.toggle('active');
            domElements.navToggle.classList.toggle('active');
        }
    },

    /**
     * 关闭移动端菜单
     */
    closeMobileMenu() {
        if (domElements.navMenu) {
            domElements.navMenu.classList.remove('active');
            domElements.navToggle.classList.remove('active');
        }
    }
};

// 订阅功能
const SubscriptionService = {
    /**
     * 初始化订阅功能
     */
    init() {
        if (domElements.subscribeBtn) {
            domElements.subscribeBtn.addEventListener('click', (e) => {
                e.preventDefault();
                this.handleSubscription();
            });
        }

        if (domElements.newsletterForm) {
            domElements.newsletterForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleSubscription();
            });
        }
    },

    /**
     * 处理订阅请求
     */
    async handleSubscription() {
        const email = domElements.newsletterEmail?.value.trim();
        
        if (!email) {
            this.showNotification('请输入邮箱地址', 'error');
            return;
        }

        if (!this.validateEmail(email)) {
            this.showNotification('请输入有效的邮箱地址', 'error');
            return;
        }

        try {
            domElements.subscribeBtn.disabled = true;
            domElements.subscribeBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> 提交中...';

            // 模拟API调用
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            this.showNotification('订阅成功！请查收确认邮件', 'success');
            domElements.newsletterEmail.value = '';
        } catch (error) {
            this.showNotification('订阅失败，请稍后重试', 'error');
        } finally {
            domElements.subscribeBtn.disabled = false;
            domElements.subscribeBtn.innerHTML = '立即订阅';
        }
    },

    /**
     * 验证邮箱格式
     * @param {string} email - 邮箱地址
     * @returns {boolean} 是否有效
     */
    validateEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    },

    /**
     * 显示通知
     * @param {string} message - 消息内容
     * @param {string} type - 类型 (success/error)
     */
    showNotification(message, type) {
        const notification = document.createElement('div');
        notification.className = `notification notification-${type}`;
        notification.innerHTML = `
            <div style="
                position: fixed;
                top: 20px;
                right: 20px;
                background: ${type === 'success' ? '#d1fae5' : '#fee2e2'};
                color: ${type === 'success' ? '#065f46' : '#dc2626'};
                padding: var(--spacing-md);
                border-radius: var(--radius-md);
                box-shadow: var(--shadow-lg);
                z-index: 10000;
                border-left: 4px solid ${type === 'success' ? '#10b981' : '#dc2626'};
                display: flex;
                align-items: center;
                gap: var(--spacing-sm);
                min-width: 300px;
                max-width: 500px;
                animation: slideInRight 0.3s ease-out;
            ">
                <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
                <span>${message}</span>
                <button onclick="this.parentElement.parentElement.remove()" style="
                    background: none;
                    border: none;
                    color: inherit;
                    font-size: var(--font-size-lg);
                    cursor: pointer;
                    margin-left: auto;
                ">&times;</button>
            </div>
        `;

        document.body.appendChild(notification);

        // 5秒后自动移除
        setTimeout(() => {
            if (notification.parentElement) {
                notification.remove();
            }
        }, 5000);
    }
};

// 主应用
const App = {
    /**
     * 初始化应用
     */
    async init() {
        this.cacheDOMElements();
        this.bindEvents();
        await this.loadData();
        this.initServices();
        
        console.log('晓波智能资讯站已初始化');
    },

    /**
     * 缓存DOM元素
     */
    cacheDOMElements() {
        domElements.navToggle = document.getElementById('nav-toggle');
        domElements.navMenu = document.getElementById('nav-menu');
        domElements.globalSearch = document.getElementById('global-search');
        domElements.searchBtn = document.getElementById('search-btn');
        domElements.articlesContainer = document.getElementById('articles-container');
        domElements.loadMoreBtn = document.getElementById('load-more-btn');
        domElements.backToTopBtn = document.getElementById('back-to-top');
        domElements.newsletterEmail = document.getElementById('newsletter-email');
        domElements.subscribeBtn = document.getElementById('subscribe-btn');
        domElements.newsletterForm = document.querySelector('.newsletter-form');
        domElements.filterButtons = document.querySelectorAll('.filter-btn');
    },

    /**
     * 绑定事件
     */
    bindEvents() {
        // 加载更多按钮
        if (domElements.loadMoreBtn) {
            domElements.loadMoreBtn.addEventListener('click', () => {
                this.loadMoreArticles();
            });
        }

        // 分类筛选按钮
        if (domElements.filterButtons) {
            domElements.filterButtons.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    const filter = e.currentTarget.dataset.filter;
                    this.setFilter(filter);
                });
            });
        }

        // 返回顶部按钮
        if (domElements.backToTopBtn) {
            domElements.backToTopBtn.addEventListener('click', () => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
            });

            // 监听滚动事件
            window.addEventListener('scroll', () => {
                this.toggleBackToTopButton();
            });
        }

        // 分类卡片点击事件
        document.querySelectorAll('.category-card').forEach(card => {
            card.addEventListener('click', (e) => {
                if (!e.target.closest('a')) {
                    const category = card.dataset.category;
                    window.location.href = `/category/${category}`;
                }
            });
        });
    },

    /**
     * 初始化服务
     */
    initServices() {
        SearchService.init();
        NavigationService.init();
        SubscriptionService.init();
    },

    /**
     * 加载初始数据
     */
    async loadData() {
        try {
            UIComponents.showSkeleton();
            
            // 并行加载数据
            const [articlesData, popularData] = await Promise.all([
                ApiService.getArticles(1, AppState.itemsPerPage),
                ApiService.getPopularArticles()
            ]);
            
            AppState.articlesData = articlesData;
            AppState.popularArticles = popularData;
            AppState.hasNextPage = articlesData.pagination?.has_next || false;
            
            this.displayArticles(articlesData.articles);
            this.updateLoadMoreButton();
            UIComponents.hideSkeleton();
        } catch (error) {
            console.error('加载数据失败:', error);
            UIComponents.showError('加载文章失败，请刷新页面重试');
            UIComponents.hideSkeleton();
        }
    },

    /**
     * 显示文章列表
     * @param {Array} articles - 文章数组
     */
    displayArticles(articles) {
        if (!domElements.articlesContainer) return;
        
        domElements.articlesContainer.innerHTML = '';
        articles.forEach(article => {
            const card = UIComponents.createArticleCard(article);
            domElements.articlesContainer.appendChild(card);
        });
    },

    /**
     * 设置筛选条件
     * @param {string} filter - 筛选条件
     */
    setFilter(filter) {
        AppState.currentFilter = filter;
        AppState.currentPage = 1;
        AppState.searchQuery = '';
        
        // 更新按钮状态
        if (domElements.filterButtons) {
            domElements.filterButtons.forEach(btn => {
                btn.classList.toggle('active', btn.dataset.filter === filter);
            });
        }
        
        // 清空搜索框
        if (domElements.globalSearch) {
            domElements.globalSearch.value = '';
        }
        
        this.loadFilteredArticles();
    },

    /**
     * 加载筛选后的文章
     */
    async loadFilteredArticles() {
        try {
            UIComponents.showLoading();
            UIComponents.showSkeleton();
            
            const result = await ApiService.getArticles(
                1, 
                AppState.itemsPerPage, 
                AppState.currentFilter === 'all' ? null : AppState.currentFilter,
                null
            );
            
            AppState.articlesData = result;
            AppState.hasNextPage = result.pagination?.has_next || false;
            
            this.displayArticles(result.articles);
            this.updateLoadMoreButton();
            UIComponents.hideSkeleton();
            UIComponents.hideLoading();
        } catch (error) {
            console.error('加载筛选文章失败:', error);
            UIComponents.showError('加载文章失败，请稍后重试');
            UIComponents.hideSkeleton();
            UIComponents.hideLoading();
        }
    },

    /**
     * 加载更多文章
     */
    async loadMoreArticles() {
        if (AppState.isLoading || !AppState.hasNextPage) return;
        
        try {
            UIComponents.showLoading();
            
            const nextPage = AppState.currentPage + 1;
            const result = await ApiService.getArticles(
                nextPage,
                AppState.itemsPerPage,
                AppState.currentFilter === 'all' ? null : AppState.currentFilter,
                AppState.searchQuery || null
            );
            
            const articles = result.articles || [];
            AppState.hasNextPage = result.pagination?.has_next || false;
            AppState.currentPage = nextPage;
            
            if (articles.length > 0) {
                articles.forEach(article => {
                    const card = UIComponents.createArticleCard(article);
                    domElements.articlesContainer.appendChild(card);
                });
            }
            
            this.updateLoadMoreButton();
            UIComponents.hideLoading();
        } catch (error) {
            console.error('加载更多文章失败:', error);
            UIComponents.showError('加载更多文章失败，请稍后重试');
            UIComponents.hideLoading();
        }
    },

    /**
     * 更新加载更多按钮状态
     */
    updateLoadMoreButton() {
        if (domElements.loadMoreBtn) {
            domElements.loadMoreBtn.style.display = AppState.hasNextPage ? 'block' : 'none';
        }
    },

    /**
     * 切换返回顶部按钮显示状态
     */
    toggleBackToTopButton() {
        if (domElements.backToTopBtn) {
            const isVisible = window.scrollY > 300;
            domElements.backToTopBtn.classList.toggle('visible', isVisible);
        }
    }
};

// 页面加载完成后初始化应用
document.addEventListener('DOMContentLoaded', () => {
    App.init();
});

// 页面可见性变化时的处理
document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        // 页面重新变为可见时，可以执行一些更新操作
        console.log('页面重新可见');
    }
});

// 窗口大小改变时的处理
window.addEventListener('resize', () => {
    // 响应式相关的处理
    NavigationService.closeMobileMenu();
});

// 导出全局方法供HTML使用
window.App = App;
window.SearchService = SearchService;
window.NavigationService = NavigationService;