/**
 * 优化版晓波智能资讯站主脚本
 * 实现完整的分页、搜索、筛选和错误处理功能
 */

// 应用状态管理
const AppState = {
    currentPage: 1,
    isLoading: false,
    currentCategory: null,
    searchQuery: null,
    hasNextPage: true,
    itemsPerPage: 10
};

// DOM元素缓存
const domElements = {
    newsContainer: null,
    loadMoreBtn: null,
    popularArticlesList: null,
    searchInput: null,
    categoryFilter: null,
    loadingIndicator: null,
    errorContainer: null
};

// 初始化应用
document.addEventListener('DOMContentLoaded', function() {
    initializeDomElements();
    initializeEventListeners();
    loadNews(AppState.currentPage);
    loadPopularArticles();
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
}

// 初始化事件监听器
function initializeEventListeners() {
    // 加载更多按钮
    if (domElements.loadMoreBtn) {
        domElements.loadMoreBtn.addEventListener('click', loadMoreArticles);
    }
    
    // 搜索功能（防抖）
    if (domElements.searchInput) {
        let searchTimeout;
        domElements.searchInput.addEventListener('input', function(e) {
            clearTimeout(searchTimeout);
            searchTimeout = setTimeout(() => {
                searchArticles(e.target.value);
            }, 500); // 500ms防抖延迟
        });
    }
    
    // 分类筛选
    if (domElements.categoryFilter) {
        domElements.categoryFilter.addEventListener('change', function(e) {
            filterByCategory(e.target.value);
        });
    }
    
    // 滚动动画
    window.addEventListener('scroll', animateOnScroll);
}

// 显示加载状态
function showLoading() {
    AppState.isLoading = true;
    if (domElements.loadMoreBtn) {
        domElements.loadMoreBtn.disabled = true;
        domElements.loadMoreBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> 加载中...';
    }
    
    if (domElements.loadingIndicator) {
        domElements.loadingIndicator.style.display = 'block';
    }
}

// 隐藏加载状态
function hideLoading() {
    AppState.isLoading = false;
    if (domElements.loadMoreBtn) {
        domElements.loadMoreBtn.disabled = false;
        domElements.loadMoreBtn.innerHTML = '加载更多资讯';
    }
    
    if (domElements.loadingIndicator) {
        domElements.loadingIndicator.style.display = 'none';
    }
}

// 显示错误信息
function showError(message) {
    console.error(message);
    
    if (domElements.errorContainer) {
        domElements.errorContainer.innerHTML = `
            <div class="alert alert-danger alert-dismissible fade show" role="alert">
                <strong>错误:</strong> ${message}
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        `;
    } else {
        // 如果没有专门的错误容器，则创建临时提示
        const errorDiv = document.createElement('div');
        errorDiv.className = 'alert alert-danger';
        errorDiv.innerHTML = `<strong>错误:</strong> ${message}`;
        errorDiv.style.position = 'fixed';
        errorDiv.style.top = '20px';
        errorDiv.style.right = '20px';
        errorDiv.style.zIndex = '9999';
        errorDiv.style.maxWidth = '400px';
        document.body.appendChild(errorDiv);
        
        // 5秒后自动移除
        setTimeout(() => {
            document.body.removeChild(errorDiv);
        }, 5000);
    }
}

// 隐藏错误信息
function hideError() {
    if (domElements.errorContainer) {
        domElements.errorContainer.innerHTML = '';
    }
}

// 清空内容容器
function clearContainer(container) {
    if (container) {
        container.innerHTML = '';
    }
}

// 加载新闻文章
async function loadNews(page = 1, category = null, search = null) {
    if (AppState.isLoading) return;
    
    showLoading();
    hideError();
    
    try {
        // 构建API URL
        let apiUrl = `/api/news?page=${page}&limit=${AppState.itemsPerPage}`;
        if (category) apiUrl += `&category=${encodeURIComponent(category)}`;
        if (search) apiUrl += `&search=${encodeURIComponent(search)}`;
        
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
    
    articles.forEach(article => {
        const newsCard = createArticleCard(article);
        domElements.newsContainer.appendChild(newsCard);
    });
}

// 创建文章卡片元素
function createArticleCard(article) {
    const newsCard = document.createElement('div');
    newsCard.className = 'news-card mb-4 animate__animated animate__fadeInUp';
    
    // 格式化日期
    const formattedDate = formatDate(article.publish_date);
    
    newsCard.innerHTML = `
        <div class="row g-0 border rounded overflow-hidden flex-md-row mb-4 shadow-sm h-md-250 position-relative">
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
                        <a href="article.html?id=${article.id}" class="btn btn-sm btn-outline-primary">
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
    
    await loadNews(AppState.currentPage + 1, AppState.currentCategory, AppState.searchQuery);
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
    listItem.className = 'mb-3';
    
    listItem.innerHTML = `
        <a href="article.html?id=${article.id}" class="text-decoration-none d-flex">
            <span class="badge bg-${rank <= 3 ? 'danger' : 'secondary'} me-2" style="min-width: 25px;">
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
    
    await loadNews(1, null, AppState.searchQuery);
}

// 按分类筛选
async function filterByCategory(category) {
    AppState.currentCategory = category || null;
    AppState.searchQuery = null; // 重置搜索
    AppState.currentPage = 1; // 重置到第一页
    
    await loadNews(1, AppState.currentCategory, null);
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

// 滚动动画
function animateOnScroll() {
    const elements = document.querySelectorAll('.animate__animated');
    
    elements.forEach(element => {
        const elementPosition = element.getBoundingClientRect().top;
        const screenPosition = window.innerHeight / 1.3;
        
        if (elementPosition < screenPosition && element.style.opacity !== '1') {
            element.style.opacity = '1';
            element.style.transform = 'translateY(0)';
        }
    });
}

// 页面跳转
function navigateTo(url) {
    window.location.href = url;
}

// 刷新页面内容
function refreshContent() {
    AppState.currentPage = 1;
    loadNews(1, AppState.currentCategory, AppState.searchQuery);
}

// 导出公共API（供其他脚本使用）
window.NewsSite = {
    loadNews,
    loadMoreArticles,
    searchArticles,
    filterByCategory,
    refreshContent
};