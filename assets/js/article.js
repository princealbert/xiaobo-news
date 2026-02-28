/**
 * 晓波智能资讯站 - 文章页面专用JavaScript
 * 实现文章页面的特定交互功能
 */

// 文章页面状态管理
const ArticleState = {
    articleId: null,
    articleData: null,
    relatedArticles: [],
    comments: [],
    isLoading: false
};

// 文章页面DOM元素
const ArticleDOM = {
    articleImage: null,
    tocNav: null,
    relatedArticlesList: null,
    commentForm: null,
    commentsList: null,
    commentCount: null,
    shareButtons: null,
    newsletterForm: null
};

// 文章页面服务
const ArticleService = {
    /**
     * 获取文章详情
     * @param {number} articleId - 文章ID
     * @returns {Promise<Object>} 文章详情
     */
    async getArticle(articleId) {
        try {
            const response = await fetch(`/api/article?id=${articleId}`);
            
            if (!response.ok) {
                throw new Error(`获取文章失败: ${response.status} ${response.statusText}`);
            }
            
            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.message || '获取文章失败');
            }
            
            return data;
        } catch (error) {
            console.error('获取文章详情失败:', error);
            throw error;
        }
    },

    /**
     * 获取相关文章
     * @param {number} articleId - 当前文章ID
     * @param {string} category - 文章分类
     * @param {number} limit - 限制数量
     * @returns {Promise<Array>} 相关文章列表
     */
    async getRelatedArticles(articleId, category, limit = 3) {
        try {
            const response = await fetch(`/api/news?category=${encodeURIComponent(category)}&limit=${limit}`);
            
            if (!response.ok) {
                throw new Error(`获取相关文章失败: ${response.status}`);
            }
            
            const data = await response.json();
            
            if (data.error) {
                throw new Error(data.message || '获取相关文章失败');
            }
            
            // 过滤掉当前文章
            return data.articles.filter(article => article.id != articleId);
        } catch (error) {
            console.error('获取相关文章失败:', error);
            return [];
        }
    },

    /**
     * 提交评论
     * @param {Object} comment - 评论对象
     * @returns {Promise<Object>} 评论提交结果
     */
    async submitComment(comment) {
        try {
            // 模拟API调用
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // 返回模拟的评论数据
            return {
                id: Date.now(),
                ...comment,
                createdAt: new Date().toISOString(),
                likes: 0
            };
        } catch (error) {
            console.error('提交评论失败:', error);
            throw error;
        }
    },

    /**
     * 获取文章评论
     * @param {number} articleId - 文章ID
     * @returns {Promise<Array>} 评论列表
     */
    async getComments(articleId) {
        try {
            // 模拟API调用
            await new Promise(resolve => setTimeout(resolve, 500));
            
            // 返回模拟评论数据
            return [];
        } catch (error) {
            console.error('获取评论失败:', error);
            return [];
        }
    }
};

// 文章页面UI组件
const ArticleUI = {
    /**
     * 渲染文章详情
     * @param {Object} article - 文章对象
     */
    renderArticle(article) {
        // 更新页面标题
        document.title = `${article.title} - 晓波智能`;
        
        // 更新元数据
        const descriptionMeta = document.querySelector('meta[name="description"]');
        if (descriptionMeta) {
            descriptionMeta.setAttribute('content', article.summary || article.title);
        }
        
        // 更新面包屑
        const breadcrumb = document.querySelector('.breadcrumb');
        if (breadcrumb) {
            breadcrumb.innerHTML = `
                <li><a href="/">首页</a></li>
                <li><a href="/category/${article.category.toLowerCase()}">${article.category}</a></li>
                <li class="active">${article.title}</li>
            `;
        }
        
        // 更新文章标题
        const titleElement = document.querySelector('.article-title');
        if (titleElement) {
            titleElement.textContent = article.title;
        }
        
        // 更新文章元信息
        const metaElement = document.querySelector('.article-meta');
        if (metaElement) {
            const formattedDate = this.formatDate(article.publish_date);
            metaElement.innerHTML = `
                <div class="meta-item">
                    <i class="fas fa-user"></i>
                    <span class="author">${article.author || '晓波智能'}</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-calendar-alt"></i>
                    <time class="publish-date">${formattedDate}</time>
                </div>
                <div class="meta-item">
                    <i class="fas fa-clock"></i>
                    <span class="reading-time">${this.calculateReadingTime(article.content || '')}分钟阅读</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-eye"></i>
                    <span class="view-count">${this.formatNumber(article.view_count || 0)}次浏览</span>
                </div>
                <div class="meta-item">
                    <i class="fas fa-tag"></i>
                    <span class="category">${article.category}</span>
                </div>
            `;
        }
        
        // 更新文章图片
        if (ArticleDOM.articleImage) {
            ArticleDOM.articleImage.src = article.image_url || 'assets/images/article-placeholder.jpg';
            ArticleDOM.articleImage.alt = article.title;
        }
        
        // 更新文章摘要
        const summaryElement = document.querySelector('.article-summary');
        if (summaryElement) {
            summaryElement.textContent = article.summary || this.extractSummary(article.content || '');
        }
        
        // 更新文章正文
        const bodyElement = document.querySelector('.article-text');
        if (bodyElement) {
            bodyElement.innerHTML = this.formatContent(article.content || '');
        }
    },

    /**
     * 渲染相关文章
     * @param {Array} articles - 相关文章列表
     */
    renderRelatedArticles(articles) {
        if (!ArticleDOM.relatedArticlesList) return;
        
        if (articles.length === 0) {
            ArticleDOM.relatedArticlesList.innerHTML = `
                <div class="no-related">
                    <i class="fas fa-inbox"></i>
                    <p>暂无相关文章</p>
                </div>
            `;
            return;
        }
        
        ArticleDOM.relatedArticlesList.innerHTML = articles.map(article => `
            <a href="/article/${article.id}" class="related-item">
                <img src="${article.image_url || 'assets/images/related-placeholder.jpg'}" alt="${article.title}">
                <div class="related-content">
                    <h4>${this.truncateText(article.title, 40)}</h4>
                    <span class="related-meta">${article.category} • ${this.formatDate(article.publish_date)}</span>
                </div>
            </a>
        `).join('');
    },

    /**
     * 渲染评论列表
     * @param {Array} comments - 评论列表
     */
    renderComments(comments) {
        if (!ArticleDOM.commentsList) return;
        
        if (comments.length === 0) {
            ArticleDOM.commentsList.innerHTML = `
                <div class="no-comments">
                    <i class="fas fa-comment-slash"></i>
                    <p>暂无评论，快来发表第一个评论吧！</p>
                </div>
            `;
            return;
        }
        
        ArticleDOM.commentsList.innerHTML = comments.map(comment => `
            <div class="comment-item">
                <div class="comment-header">
                    <span class="comment-author">${comment.author}</span>
                    <time class="comment-time">${this.formatDate(comment.createdAt)}</time>
                </div>
                <div class="comment-content">
                    ${comment.content}
                </div>
                <div class="comment-actions">
                    <button class="like-btn">
                        <i class="fas fa-thumbs-up"></i> ${comment.likes}
                    </button>
                    <button class="reply-btn">回复</button>
                </div>
            </div>
        `).join('');
        
        // 更新评论计数
        if (ArticleDOM.commentCount) {
            ArticleDOM.commentCount.textContent = `(${comments.length})`;
        }
    },

    /**
     * 格式化文章内容
     * @param {string} content - 原始内容
     * @returns {string} 格式化后的内容
     */
    formatContent(content) {
        // 简单的内容格式化
        let formatted = content.replace(/\n\n/g, '</p><p>');
        formatted = formatted.replace(/\n/g, '<br>');
        formatted = `<p>${formatted}</p>`;
        formatted = formatted.replace(/<p><\/p>/g, '');
        
        return formatted;
    },

    /**
     * 提取文章摘要
     * @param {string} content - 文章内容
     * @param {number} length - 摘要长度
     * @returns {string} 摘要文本
     */
    extractSummary(content, length = 200) {
        if (!content) return '';
        
        const plainText = content.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');
        return plainText.length > length ? 
            plainText.substring(0, length) + '...' : 
            plainText;
    },

    /**
     * 计算阅读时间
     * @param {string} content - 文章内容
     * @returns {number} 阅读时间（分钟）
     */
    calculateReadingTime(content) {
        if (!content) return 1;
        
        const wordsPerMinute = 200; // 平均阅读速度
        const wordCount = content.replace(/<[^>]*>/g, ' ').trim().split(/\s+/).length;
        return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
    },

    /**
     * 格式化数字
     * @param {number} num - 数字
     * @returns {string} 格式化后的数字
     */
    formatNumber(num) {
        if (num >= 10000) {
            return (num / 10000).toFixed(1) + '万';
        }
        if (num >= 1000) {
            return (num / 1000).toFixed(1) + '千';
        }
        return num.toString();
    },

    /**
     * 格式化日期
     * @param {string} dateString - 日期字符串
     * @returns {string} 格式化后的日期
     */
    formatDate(dateString) {
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('zh-CN', {
                year: 'numeric',
                month: 'long',
                day: 'numeric'
            });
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

// 文章页面功能模块
const ArticleFeatures = {
    /**
     * 初始化目录导航
     */
    initTableOfContents() {
        if (!ArticleDOM.tocNav) return;
        
        const headings = document.querySelectorAll('.article-text h2, .article-text h3');
        if (headings.length === 0) {
            ArticleDOM.tocNav.parentElement.style.display = 'none';
            return;
        }
        
        let tocHtml = '<ul>';
        headings.forEach(heading => {
            const id = heading.textContent.toLowerCase().replace(/\s+/g, '-');
            heading.id = id;
            
            const level = heading.tagName.toLowerCase();
            const indent = level === 'h3' ? '  ' : '';
            
            tocHtml += `${indent}<li><a href="#${id}">${heading.textContent}</a></li>`;
        });
        tocHtml += '</ul>';
        
        ArticleDOM.tocNav.innerHTML = tocHtml;
    },

    /**
     * 初始化分享功能
     */
    initShareButtons() {
        if (!ArticleDOM.shareButtons) return;
        
        ArticleDOM.shareButtons.forEach(button => {
            button.addEventListener('click', (e) => {
                const platform = e.currentTarget.classList[1]; // 获取平台名称
                this.shareToPlatform(platform);
            });
        });
    },

    /**
     * 分享到指定平台
     * @param {string} platform - 平台名称
     */
    shareToPlatform(platform) {
        const articleUrl = window.location.href;
        const articleTitle = document.title;
        const text = `${articleTitle} - 来自晓波智能资讯站`;
        
        switch (platform) {
            case 'wechat':
                // 微信分享需要特殊处理，这里显示二维码
                this.showWeChatQRCode();
                break;
                
            case 'weibo':
                const weiboUrl = `https://service.weibo.com/share/share.php?url=${encodeURIComponent(articleUrl)}&title=${encodeURIComponent(text)}`;
                window.open(weiboUrl, '_blank', 'width=600,height=400');
                break;
                
            case 'qq':
                const qqUrl = `https://connect.qq.com/widget/shareqq/index.html?url=${encodeURIComponent(articleUrl)}&title=${encodeURIComponent(articleTitle)}&desc=${encodeURIComponent(text)}`;
                window.open(qqUrl, '_blank', 'width=600,height=400');
                break;
                
            case 'linkedin':
                const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(articleUrl)}`;
                window.open(linkedinUrl, '_blank', 'width=600,height=400');
                break;
        }
    },

    /**
     * 显示微信二维码
     */
    showWeChatQRCode() {
        const modal = document.createElement('div');
        modal.className = 'modal-overlay';
        modal.innerHTML = `
            <div class="modal-content">
                <div class="qr-code-container">
                    <h3>分享到微信</h3>
                    <div class="qr-placeholder">
                        <i class="fas fa-qrcode"></i>
                        <p>请使用微信扫描二维码分享</p>
                    </div>
                    <button class="btn btn-secondary" onclick="this.closest('.modal-overlay').remove()">关闭</button>
                </div>
            </div>
        `;
        
        document.body.appendChild(modal);
        
        // 添加样式
        const style = document.createElement('style');
        style.textContent = `
            .modal-overlay {
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
                bottom: 0;
                background: rgba(0, 0, 0, 0.5);
                display: flex;
                align-items: center;
                justify-content: center;
                z-index: 10000;
            }
            .modal-content {
                background: white;
                border-radius: var(--radius-xl);
                padding: var(--spacing-xl);
                max-width: 300px;
                width: 90%;
                text-align: center;
            }
            .qr-placeholder {
                padding: var(--spacing-xl);
                border: 2px dashed var(--neutral-light);
                border-radius: var(--radius-md);
                margin: var(--spacing-lg) 0;
            }
            .qr-placeholder i {
                font-size: var(--font-size-3xl);
                color: var(--primary-color);
                margin-bottom: var(--spacing-md);
            }
        `;
        document.head.appendChild(style);
    },

    /**
     * 初始化评论功能
     */
    initComments() {
        if (!ArticleDOM.commentForm) return;
        
        ArticleDOM.commentForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const formData = new FormData(ArticleDOM.commentForm);
            const comment = {
                author: formData.get('author'),
                email: formData.get('email'),
                content: formData.get('content'),
                articleId: ArticleState.articleId
            };
            
            try {
                // 验证输入
                if (!comment.author || !comment.email || !comment.content) {
                    this.showNotification('请填写所有必填字段', 'error');
                    return;
                }
                
                if (!this.isValidEmail(comment.email)) {
                    this.showNotification('请输入有效的邮箱地址', 'error');
                    return;
                }
                
                // 提交评论
                const result = await ArticleService.submitComment(comment);
                
                // 清空表单
                ArticleDOM.commentForm.reset();
                
                // 显示成功消息
                this.showNotification('评论提交成功！', 'success');
                
                // 重新加载评论（模拟）
                const updatedComments = await ArticleService.getComments(ArticleState.articleId);
                ArticleUI.renderComments(updatedComments);
            } catch (error) {
                console.error('提交评论失败:', error);
                this.showNotification('评论提交失败，请稍后重试', 'error');
            }
        });
    },

    /**
     * 验证邮箱格式
     * @param {string} email - 邮箱地址
     * @returns {boolean} 是否有效
     */
    isValidEmail(email) {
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

// 文章页面主类
class ArticlePage {
    /**
     * 初始化文章页面
     */
    async init() {
        this.cacheDOMElements();
        this.parseURL();
        
        if (ArticleState.articleId) {
            await this.loadArticle();
        } else {
            this.handleArticleNotFound();
        }
        
        this.initFeatures();
        this.bindEvents();
        
        console.log('文章页面已初始化');
    }

    /**
     * 缓存DOM元素
     */
    cacheDOMElements() {
        ArticleDOM.articleImage = document.getElementById('article-image');
        ArticleDOM.tocNav = document.querySelector('.toc-nav');
        ArticleDOM.relatedArticlesList = document.querySelector('.related-list');
        ArticleDOM.commentForm = document.querySelector('.comment-form');
        ArticleDOM.commentsList = document.querySelector('.comments-list');
        ArticleDOM.commentCount = document.querySelector('.comment-count');
        ArticleDOM.shareButtons = document.querySelectorAll('.share-btn');
        ArticleDOM.newsletterForm = document.querySelector('.newsletter-form');
    }

    /**
     * 解析URL参数
     */
    parseURL() {
        const urlParams = new URLSearchParams(window.location.search);
        const idFromParam = urlParams.get('id');
        
        if (idFromParam) {
            ArticleState.articleId = parseInt(idFromParam);
        } else {
            // 从URL路径中提取ID（如果有）
            const pathParts = window.location.pathname.split('/');
            const idFromPath = pathParts[pathParts.length - 1];
            if (idFromPath && !isNaN(idFromPath)) {
                ArticleState.articleId = parseInt(idFromPath);
            }
        }
    }

    /**
     * 加载文章数据
     */
    async loadArticle() {
        try {
            // 显示加载状态
            this.showLoading();
            
            // 获取文章详情
            ArticleState.articleData = await ArticleService.getArticle(ArticleState.articleId);
            
            // 渲染文章
            ArticleUI.renderArticle(ArticleState.articleData);
            
            // 获取相关文章
            ArticleState.relatedArticles = await ArticleService.getRelatedArticles(
                ArticleState.articleId,
                ArticleState.articleData.category
            );
            
            // 渲染相关文章
            ArticleUI.renderRelatedArticles(ArticleState.relatedArticles);
            
            // 获取评论
            ArticleState.comments = await ArticleService.getComments(ArticleState.articleId);
            
            // 渲染评论
            ArticleUI.renderComments(ArticleState.comments);
            
            // 隐藏加载状态
            this.hideLoading();
        } catch (error) {
            console.error('加载文章失败:', error);
            this.handleError(error.message);
        }
    }

    /**
     * 初始化功能模块
     */
    initFeatures() {
        ArticleFeatures.initTableOfContents();
        ArticleFeatures.initShareButtons();
        ArticleFeatures.initComments();
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 监听滚动事件，高亮当前章节
        window.addEventListener('scroll', this.throttle(() => {
            this.highlightCurrentSection();
        }, 100));
        
        // 如果有评论表单，绑定提交事件
        if (ArticleDOM.commentForm) {
            ArticleDOM.commentForm.addEventListener('submit', (e) => {
                e.preventDefault();
                // 已在initComments中处理
            });
        }
        
        // 订阅表单提交
        if (ArticleDOM.newsletterForm) {
            ArticleDOM.newsletterForm.addEventListener('submit', (e) => {
                e.preventDefault();
                this.handleNewsletterSubmit();
            });
        }
    }

    /**
     * 处理文章未找到的情况
     */
    handleArticleNotFound() {
        document.title = '文章未找到 - 晓波智能';
        
        const articleContent = document.querySelector('.article-content');
        if (articleContent) {
            articleContent.innerHTML = `
                <div style="
                    padding: var(--spacing-2xl);
                    text-align: center;
                    color: var(--neutral-medium);
                ">
                    <i class="fas fa-file-alt fa-3x mb-4" style="opacity: 0.3;"></i>
                    <h2>文章未找到</h2>
                    <p>抱歉，您要查找的文章不存在或已被删除。</p>
                    <a href="/" class="btn btn-primary mt-4">返回首页</a>
                </div>
            `;
        }
    }

    /**
     * 显示加载状态
     */
    showLoading() {
        const articleContent = document.querySelector('.article-content');
        if (articleContent) {
            articleContent.innerHTML = `
                <div style="
                    padding: var(--spacing-2xl);
                    text-align: center;
                ">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">加载中...</span>
                    </div>
                    <p class="mt-3">正在加载文章内容...</p>
                </div>
            `;
        }
    }

    /**
     * 隐藏加载状态
     */
    hideLoading() {
        // 加载完成后不需要特殊处理，内容已在renderArticle中更新
    }

    /**
     * 处理错误
     * @param {string} message - 错误消息
     */
    handleError(message) {
        const articleContent = document.querySelector('.article-content');
        if (articleContent) {
            articleContent.innerHTML = `
                <div style="
                    padding: var(--spacing-2xl);
                    text-align: center;
                    color: var(--danger-color);
                ">
                    <i class="fas fa-exclamation-triangle fa-3x mb-4"></i>
                    <h2>加载失败</h2>
                    <p>${message}</p>
                    <button class="btn btn-primary mt-4" onclick="location.reload()">
                        重新加载
                    </button>
                </div>
            `;
        }
    }

    /**
     * 高亮当前章节
     */
    highlightCurrentSection() {
        const headings = document.querySelectorAll('.article-text h2, .article-text h3');
        const tocLinks = document.querySelectorAll('.toc-nav a');
        
        if (headings.length === 0 || tocLinks.length === 0) return;
        
        let currentSection = null;
        const scrollTop = window.pageYOffset + 100; // 偏移量考虑标题高度
        
        for (let i = 0; i < headings.length; i++) {
            const heading = headings[i];
            const rect = heading.getBoundingClientRect();
            const top = rect.top + window.pageYOffset;
            
            if (top <= scrollTop) {
                currentSection = heading.id;
            } else {
                break;
            }
        }
        
        // 移除所有高亮
        tocLinks.forEach(link => link.classList.remove('active'));
        
        // 高亮当前章节
        if (currentSection) {
            const activeLink = document.querySelector(`.toc-nav a[href="#${currentSection}"]`);
            if (activeLink) {
                activeLink.classList.add('active');
            }
        }
    }

    /**
     * 处理订阅表单提交
     */
    async handleNewsletterSubmit() {
        const form = ArticleDOM.newsletterForm;
        const emailInput = form.querySelector('input[type="email"]');
        const email = emailInput.value.trim();
        
        if (!email) {
            ArticleFeatures.showNotification('请输入邮箱地址', 'error');
            return;
        }
        
        if (!this.isValidEmail(email)) {
            ArticleFeatures.showNotification('请输入有效的邮箱地址', 'error');
            return;
        }
        
        try {
            // 模拟API调用
            await new Promise(resolve => setTimeout(resolve, 1000));
            
            // 显示成功消息
            ArticleFeatures.showNotification('订阅成功！请查收确认邮件', 'success');
            
            // 清空表单
            emailInput.value = '';
        } catch (error) {
            ArticleFeatures.showNotification('订阅失败，请稍后重试', 'error');
        }
    }

    /**
     * 验证邮箱格式
     * @param {string} email - 邮箱地址
     * @returns {boolean} 是否有效
     */
    isValidEmail(email) {
        const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        return re.test(email);
    }

    /**
     * 节流函数
     * @param {Function} func - 要节流的函数
     * @param {number} delay - 延迟时间
     * @returns {Function} 节流后的函数
     */
    throttle(func, delay) {
        let timeoutId;
        let lastExecTime = 0;
        
        return function (...args) {
            const currentTime = Date.now();
            
            if (currentTime - lastExecTime > delay) {
                func.apply(this, args);
                lastExecTime = currentTime;
            } else {
                clearTimeout(timeoutId);
                timeoutId = setTimeout(() => {
                    func.apply(this, args);
                    lastExecTime = Date.now();
                }, delay - (currentTime - lastExecTime));
            }
        };
    }
}

// 页面加载完成后初始化文章页面
document.addEventListener('DOMContentLoaded', () => {
    const articlePage = new ArticlePage();
    articlePage.init();
});

// 导出全局对象
window.ArticlePage = ArticlePage;
window.ArticleService = ArticleService;
window.ArticleUI = ArticleUI;
window.ArticleFeatures = ArticleFeatures;