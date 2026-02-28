/**
 * 晓波智能资讯站 - 增强版交互脚本
 * 实现现代化的用户交互体验
 */

// 应用状态管理
const AppState = {
    currentPage: 1,
    isLoading: false,
    currentCategory: null,
    searchQuery: null,
    hasNextPage: true,
    itemsPerPage: 10,
    sortType: 'latest',
    selectedFilters: {}
};

// DOM元素缓存
const domElements = {
    newsContainer: null,
    loadMoreBtn: null,
    popularArticlesList: null,
    searchInput: null,
    categoryFilter: null,
    loadingIndicator: null,
    errorContainer: null,
    sortFilter: null,
    progressBar: null
};

// 性能和用户体验增强
const UXEnhancements = {
    // 防抖函数
    debounce: (func, wait) => {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    },

    // 节流函数
    throttle: (func, limit) => {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    },

    // 平滑滚动
    smoothScroll: (element, offset = 0) => {
        const elementTop = element.getBoundingClientRect().top;
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const targetPosition = elementTop + scrollTop - offset;

        window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
        });
    },

    // 显示Toast通知
    showToast: (message, type = 'info', duration = 4000) => {
        const toastContainer = document.createElement('div');
        toastContainer.className = `toast-enhanced toast show bg-${type === 'error' ? 'danger' : type === 'success' ? 'success' : 'primary'} text-white`;
        toastContainer.setAttribute('role', 'alert');
        toastContainer.innerHTML = `
            <div class="toast-body">
                ${message}
            </div>
        `;

        // 添加到页面
        document.body.appendChild(toastContainer);

        // 自动移除
        setTimeout(() => {
            toastContainer.remove();
        }, duration);

        return toastContainer;
    },

    // 显示加载遮罩
    showLoadingOverlay: () => {
        const overlay = document.createElement('div');
        overlay.id = 'loading-overlay';
        overlay.innerHTML = `
            <div class="position-fixed top-0 start-0 w-100 h-100 d-flex align-items-center justify-content-center" 
                 style="background: rgba(255,255,255,0.9); z-index: 9999;">
                <div class="text-center">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">加载中...</span>
                    </div>
                    <p class="mt-3 mb-0 text-muted">正在加载内容...</p>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);
        return overlay;
    },

    // 隐藏加载遮罩
    hideLoadingOverlay: () => {
        const overlay = document.getElementById('loading-overlay');
        if (overlay) {
            overlay.remove();
        }
    }
};

// 初始化应用
document.addEventListener('DOMContentLoaded', function() {
    initializeDomElements();
    initializeEventListeners();
    initializeProgressBar();
    initializeIntersectionObserver();
    loadNews(AppState.currentPage);
    loadPopularArticles();
    initializeQuickActions();
    initializeKeyboardShortcuts();
});

// 初始化DOM元素引用
function initializeDomElements() {
    domElements.newsContainer = document.getElementById('newsContainer');
    domElements.loadMoreBtn = document.getElementById('loadMoreBtn');
    domElements.popularArticlesList = document.getElementById('popularArticlesList');
    domElements.searchInput = document.getElementById('searchInput');
    domElements.categoryFilter = document.getElementById('categoryFilter');
    domElements.loadingIndicator = document.getElementById('loadingIndicator');
    domElements.errorContainer = document.getElementById('errorContainer');
    domElements.sortFilter = document.getElementById('sortFilter');
    domElements.progressBar = document.getElementById('progressBar');
}

// 初始化事件监听器
function initializeEventListeners() {
    // 加载更多按钮
    if (domElements.loadMoreBtn) {
        domElements.loadMoreBtn.addEventListener('click', loadMoreArticles);
    }
    
    // 搜索功能（防抖）
    if (domElements.searchInput) {
        domElements.searchInput.addEventListener('input', UXEnhancements.debounce(function(e) {
            searchArticles(e.target.value);
        }, 500));
    }
    
    // 分类筛选
    if (domElements.categoryFilter) {
        domElements.categoryFilter.addEventListener('change', function(e) {
            filterByCategory(e.target.value);
        });
    }
    
    // 排序筛选
    if (domElements.sortFilter) {
        domElements.sortFilter.addEventListener('change', function(e) {
            handleSortChange(e.target.value);
        });
    }
    
    // 滚动事件（节流）
    window.addEventListener('scroll', UXEnhancements.throttle(updateProgressBar, 16));
    
    // 页面可见性变化处理
    document.addEventListener('visibilitychange', function() {
        if (document.visibilityState === 'visible') {
            // 页面回到前台时可能需要刷新某些数据
            console.log('页面回到前台');
        }
    });
}

// 初始化进度条
function initializeProgressBar() {
    if (domElements.progressBar) {
        domElements.progressBar.style.position = 'fixed';
        domElements.progressBar.style.top = '0';
        domElements.progressBar.style.left = '0';
        domElements.progressBar.style.height = '3px';
        domElements.progressBar.style.backgroundColor = '#0d6efd';
        domElements.progressBar.style.transition = 'width 0.1s ease';
        domElements.progressBar.style.zIndex = '9999';
        domElements.progressBar.style.display = 'none';
    }
}

// 更新页面滚动进度
function updateProgressBar() {
    if (!domElements.progressBar) return;
    
    const winScroll = document.body.scrollTop || document.documentElement.scrollTop;
    const height = document.documentElement.scrollHeight - document.documentElement.clientHeight;
    const scrolled = (height === 0) ? 0 : (winScroll / height) * 100;
    
    domElements.progressBar.style.width = scrolled + '%';
    domElements.progressBar.style.display = 'block';
    
    // 滚动到底部时隐藏进度条
    if (scrolled >= 99) {
        setTimeout(() => {
            domElements.progressBar.style.display = 'none';
        }, 500);
    }
}

// 初始化交叉观察器（用于懒加载）
function initializeIntersectionObserver() {
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const element = entry.target;
                    // 加载动画效果
                    element.classList.add('fade-in-up');
                    observer.unobserve(element);
                }
            });
        }, {
            threshold: 0.1,
            rootMargin: '50px'
        });

        // 观察所有新闻卡片
        document.querySelectorAll('.news-card').forEach(card => {
            observer.observe(card);
        });
    }
}

// 显示加载状态
function showLoading() {
    AppState.isLoading = true;
    if (domElements.loadMoreBtn) {
        domElements.loadMoreBtn.disabled = true;
        domElements.loadMoreBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> 加载中...';
    }
    
    if (domElements.loadingIndicator) {
        domElements.loadingIndicator.classList.remove('d-none');
        domElements.loadingIndicator.classList.add('loading-indicator-enhanced');
    }
    
    // 显示全局加载遮罩
    UXEnhancements.showLoadingOverlay();
}

// 隐藏加载状态
function hideLoading() {
    AppState.isLoading = false;
    if (domElements.loadMoreBtn) {
        domElements.loadMoreBtn.disabled = false;
        domElements.loadMoreBtn.innerHTML = '<i class="fas fa-sync-alt me-2"></i>加载更多资讯';
    }
    
    if (domElements.loadingIndicator) {
        domElements.loadingIndicator.classList.add('d-none');
    }
    
    // 隐藏全局加载遮罩
    UXEnhancements.hideLoadingOverlay();
}

// 显示错误信息
function showError(message) {
    console.error(message);
    
    UXEnhancements.showToast(`错误: ${message}`, 'error');
}

// 隐藏错误信息
function hideError() {
    // 错误信息会在Toast中自动消失
}

// 清空内容容器
function clearContainer(container) {
    if (container) {
        container.innerHTML = '';
    }
}

// 加载新闻文章
async function loadNews(page = 1, category = null, search = null, sort = null) {
    if (AppState.isLoading) return;
    
    showLoading();
    hideError();
    
    try {
        // 构建API URL
        let apiUrl = `/api/news?page=${page}&limit=${AppState.itemsPerPage}`;
        if (category) apiUrl += `&category=${encodeURIComponent(category)}`;
        if (search) apiUrl += `&search=${encodeURIComponent(search)}`;
        if (sort) apiUrl += `&sort=${encodeURIComponent(sort)}`;
        
        const response = await fetch(apiUrl);
        
        if (!response.ok) {
            throw new Error(`API请求失败: ${response.status} ${response.statusText}`);
        }
        
        const result = await response.json();
        
        if (result.error) {
            throw new Error(result.message || 'API返回错误');
        }
        
        const articles = result.articles || [];
        const pagination = result.pagination || {};
        
        // 更新应用状态
        AppState.hasNextPage = pagination.has_next || false;
        
        // 渲染文章列表
        if (page === 1) {
            // 第一页，清空容器
            clearContainer(domElements.newsContainer);
        }
        
        renderArticles(articles);
        
        // 更新加载更多按钮状态
        if (domElements.loadMoreBtn) {
            domElements.loadMoreBtn.style.display = AppState.hasNextPage ? 'block' : 'none';
        }
        
        // 更新当前页码
        AppState.currentPage = page;
        
        console.log(`成功加载第 ${page} 页，共 ${articles.length} 篇文章`);
    } catch (error) {
        console.error('加载新闻失败:', error);
        showError(`加载新闻失败: ${error.message}`);
    } finally {
        hideLoading();
    }
}

// 渲染文章列表
function renderArticles(articles) {
    if (!domElements.newsContainer) return;
    
    articles.forEach((article, index) => {
        const newsCard = createArticleCard(article, index);
        domElements.newsContainer.appendChild(newsCard);
        
        // 添加动画延迟
        setTimeout(() => {
            newsCard.classList.add('fade-in-up');
        }, index * 100);
    });
}

// 创建文章卡片元素
function createArticleCard(article, index) {
    const newsCard = document.createElement('div');
    newsCard.className = 'news-card news-card-enhanced hover-lift';
    newsCard.style.animationDelay = `${index * 0.1}s`;
    
    // 格式化日期
    const formattedDate = formatDate(article.publish_date);
    
    newsCard.innerHTML = `
        <div class="row g-0">
            <div class="col-md-4">
                <img src="${article.image_url || 'assets/images/placeholder.jpg'}" 
                     class="img-fluid object-fit-cover" 
                     alt="${article.title}" 
                     onerror="this.src='assets/images/placeholder.jpg'; this.alt='图片加载失败';"
                     style="height: 100%; width: 100%;">
            </div>
            <div class="col-md-8">
                <div class="card-body">
                    <span class="badge bg-primary mb-2">${article.category || '未分类'}</span>
                    <h3 class="card-title">${article.title}</h3>
                    <p class="card-text">${truncateText(article.summary || '暂无摘要', 150)}</p>
                    <div class="d-flex justify-content-between align-items-center">
                        <small class="text-muted">
                            <i class="fas fa-calendar-alt me-1"></i>${formattedDate} | 
                            <i class="fas fa-user me-1"></i>${article.author || '未知作者'}
                        </small>
                        <a href="article.html?id=${article.id}" class="btn btn-outline-primary-enhanced">
                            <i class="fas fa-book-open me-1"></i>阅读全文
                        </a>
                    </div>
                    <div class="mt-2">
                        <small class="text-muted">
                            <i class="fas fa-eye me-1"></i>浏览 ${article.view_count || 0} 次
                        </small>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    return newsCard;
}

// 加载更多文章
async function loadMoreArticles() {
    if (!AppState.hasNextPage || AppState.isLoading) return;
    
    await loadNews(AppState.currentPage + 1, AppState.currentCategory, AppState.searchQuery, AppState.sortType);
}

// 加载热门文章
async function loadPopularArticles() {
    try {
        const response = await fetch('/api/popular?limit=5');
        
        if (!response.ok) {
            throw new Error(`热门文章API请求失败: ${response.status}`);
        }
        
        const articles = await response.json();
        
        if (!Array.isArray(articles)) {
            throw new Error('热门文章API返回格式错误');
        }
        
        if (!domElements.popularArticlesList) return;
        
        clearContainer(domElements.popularArticlesList);
        
        articles.forEach((article, index) => {
            const listItem = createPopularArticleItem(article, index + 1);
            domElements.popularArticlesList.appendChild(listItem);
        });
        
    } catch (error) {
        console.error('加载热门文章失败:', error);
        // 不显示错误，因为这不是关键功能
    }
}

// 创建热门文章列表项
function createPopularArticleItem(article, rank) {
    const listItem = document.createElement('li');
    listItem.className = 'list-group-item border-0 px-0';
    
    listItem.innerHTML = `
        <a href="article.html?id=${article.id}" class="text-decoration-none d-flex align-items-center">
            <span class="badge bg-${rank <= 3 ? 'danger' : 'secondary'} me-3 d-flex align-items-center justify-content-center" 
                  style="min-width: 25px; height: 25px; flex-shrink: 0;">
                ${rank}
            </span>
            <span class="flex-grow-1">${truncateText(article.title, 30)}</span>
        </a>
        <small class="text-muted d-block mt-1 ms-4">${article.view_count || 0} 次浏览</small>
    `;
    
    return listItem;
}

// 搜索文章
async function searchArticles(query) {
    AppState.searchQuery = query.trim();
    AppState.currentCategory = null; // 重置分类筛选
    AppState.currentPage = 1; // 重置到第一页
    
    await loadNews(1, null, AppState.searchQuery, AppState.sortType);
}

// 按分类筛选
async function filterByCategory(category) {
    AppState.currentCategory = category || null;
    AppState.searchQuery = null; // 重置搜索
    AppState.currentPage = 1; // 重置到第一页
    
    await loadNews(1, AppState.currentCategory, null, AppState.sortType);
}

// 处理排序变化
async function handleSortChange(sortType) {
    AppState.sortType = sortType;
    AppState.currentPage = 1; // 重置到第一页
    
    await loadNews(1, AppState.currentCategory, AppState.searchQuery, sortType);
}

// 格式化日期
function formatDate(dateString) {
    try {
        const date = new Date(dateString);
        return date.toLocaleDateString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        });
    } catch (e) {
        console.warn('日期格式化失败:', dateString);
        return dateString || '未知日期';
    }
}

// 截断文本
function truncateText(text, maxLength) {
    if (!text) return '';
    
    text = String(text);
    if (text.length <= maxLength) {
        return text;
    }
    
    return text.substring(0, maxLength) + '...';
}

// 初始化快速操作
function initializeQuickActions() {
    // 添加快捷键提示
    const quickHelp = document.createElement('div');
    quickHelp.className = 'quick-help position-fixed bottom-0 end-0 m-3 p-2 bg-light border rounded d-none';
    quickHelp.innerHTML = `
        <small class="text-muted">
            <i class="fas fa-keyboard me-1"></i>快捷键: / 搜索, ↑↓ 导航
        </small>
    `;
    document.body.appendChild(quickHelp);
    
    // 显示快捷键提示
    setTimeout(() => {
        quickHelp.classList.remove('d-none');
        setTimeout(() => {
            quickHelp.classList.add('d-none');
        }, 3000);
    }, 1000);
}

// 初始化键盘快捷键
function initializeKeyboardShortcuts() {
    document.addEventListener('keydown', function(e) {
        // Ctrl/Cmd + K 或 / 键触发搜索
        if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
            e.preventDefault();
            if (domElements.searchInput) {
                domElements.searchInput.focus();
            }
        } else if (e.key === '/') {
            e.preventDefault();
            if (domElements.searchInput) {
                domElements.searchInput.focus();
            }
        }
    });
}

// 分享文章功能
function shareArticle(platform, articleUrl = window.location.href, articleTitle = document.title) {
    const shareData = {
        title: articleTitle,
        url: articleUrl
    };

    // 尝试使用 Web Share API
    if (navigator.share) {
        navigator.share(shareData)
            .then(() => console.log('分享成功'))
            .catch((error) => console.log('分享失败:', error));
    } else {
        // 降级方案：复制链接
        copyToClipboard(articleUrl);
        UXEnhancements.showToast('链接已复制到剪贴板', 'success');
    }
}

// 复制到剪贴板
function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
        navigator.clipboard.writeText(text);
    } else {
        // 降级方案
        const textArea = document.createElement('textarea');
        textArea.value = text;
        textArea.style.position = 'fixed';
        textArea.style.left = '-999999px';
        textArea.style.top = '-999999px';
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();
        document.execCommand('copy');
        textArea.remove();
    }
}

// 页面跳转
function navigateTo(url) {
    window.location.href = url;
}

// 刷新页面内容
function refreshContent() {
    AppState.currentPage = 1;
    loadNews(1, AppState.currentCategory, AppState.searchQuery, AppState.sortType);
}

// 无限滚动支持
function initializeInfiniteScroll() {
    let fetching = false;
    
    const handleScroll = UXEnhancements.throttle(async () => {
        const scrollPosition = window.innerHeight + window.scrollY;
        const pageHeight = document.documentElement.offsetHeight;
        const triggerPoint = pageHeight - 1000; // 距离底部1000px时触发
        
        if (scrollPosition >= triggerPoint && !fetching && AppState.hasNextPage) {
            fetching = true;
            await loadMoreArticles();
            fetching = false;
        }
    }, 200);
    
    window.addEventListener('scroll', handleScroll);
}

// 启动无限滚动
setTimeout(initializeInfiniteScroll, 1000);

// 导出公共API（供其他脚本使用）
window.NewsSite = {
    loadNews,
    loadMoreArticles,
    searchArticles,
    filterByCategory,
    handleSortChange,
    refreshContent,
    shareArticle,
    copyToClipboard,
    UXEnhancements
};

// 性能监控
if ('performance' in window) {
    window.addEventListener('load', function() {
        setTimeout(() => {
            const perfData = performance.getEntriesByType('navigation')[0];
            console.log('页面加载时间:', perfData.loadEventEnd - perfData.fetchStart, 'ms');
        }, 0);
    });
}