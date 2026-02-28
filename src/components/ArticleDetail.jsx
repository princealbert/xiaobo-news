import React, { useState, useEffect } from 'react';
import { ApiClient } from '../services/ApiClient';

const ArticleDetail = ({ article, onBack }) => {
  const [articleData, setArticleData] = useState(article);
  const [relatedArticles, setRelatedArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (article && article.id) {
      loadArticleDetails();
    }
  }, [article]);

  const loadArticleDetails = async () => {
    try {
      setLoading(true);
      // 如果传入的article不完整，重新从API获取
      if (!article.content) {
        const fullArticle = await ApiClient.getArticle(article.id);
        setArticleData(fullArticle);
      }
      
      // 获取相关文章
      if (article.category) {
        const params = { page: 1, limit: 3 };
        const related = await ApiClient.getArticlesByCategory(article.category, params);
        setRelatedArticles(related.articles.filter(a => a.id !== article.id));
      }
      
      setError(null);
    } catch (err) {
      setError('加载文章详情失败');
      console.error('Failed to load article details:', err);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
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
  };

  const calculateReadingTime = (content) => {
    if (!content) return 1;
    const wordsPerMinute = 200;
    const text = content.replace(/<[^>]*>/g, ' ').trim();
    const wordCount = text.split(/\s+/).length;
    return Math.max(1, Math.ceil(wordCount / wordsPerMinute));
  };

  const formatNumber = (num) => {
    if (num >= 10000) return (num / 10000).toFixed(1) + '万';
    if (num >= 1000) return (num / 1000).toFixed(1) + '千';
    return num.toString();
  };

  if (loading) {
    return (
      <div className="article-detail-page">
        <div className="loading-container">
          <div className="spinner"></div>
          <p>正在加载文章...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="article-detail-page">
        <div className="error-container">
          <i className="fas fa-exclamation-triangle"></i>
          <h2>加载失败</h2>
          <p>{error}</p>
          <button className="btn btn-primary" onClick={loadArticleDetails}>重新加载</button>
        </div>
      </div>
    );
  }

  if (!articleData) {
    return (
      <div className="article-detail-page">
        <div className="error-container">
          <i className="fas fa-file-alt"></i>
          <h2>文章未找到</h2>
          <p>您要查找的文章不存在或已被删除。</p>
          <button className="btn btn-primary" onClick={onBack}>返回首页</button>
        </div>
      </div>
    );
  }

  return (
    <div className="article-detail-page">
      <article className="article-content">
        <div className="article-header">
          <nav className="breadcrumb">
            <a href="#" onClick={onBack}>首页</a>
            <span className="separator">/</span>
            <a href="#" onClick={(e) => { e.preventDefault(); }}>{articleData.category || '未分类'}</a>
            <span className="separator">/</span>
            <span className="current">{articleData.title}</span>
          </nav>
          
          <h1 className="article-title">{articleData.title}</h1>
          
          <div className="article-meta">
            <div className="meta-item">
              <i className="fas fa-user"></i>
              <span className="author">{articleData.author || '晓波智能'}</span>
            </div>
            <div className="meta-item">
              <i className="fas fa-calendar-alt"></i>
              <time className="publish-date">{formatDate(articleData.publish_date)}</time>
            </div>
            <div className="meta-item">
              <i className="fas fa-clock"></i>
              <span className="reading-time">{calculateReadingTime(articleData.content || '')}分钟阅读</span>
            </div>
            <div className="meta-item">
              <i className="fas fa-eye"></i>
              <span className="view-count">{formatNumber(articleData.view_count || 0)}次浏览</span>
            </div>
            <div className="meta-item">
              <i className="fas fa-tag"></i>
              <span className="category">{articleData.category}</span>
            </div>
          </div>
        </div>
        
        <div className="article-body">
          <div className="article-image">
            <img 
              src={articleData.image_url || '/assets/images/article-placeholder.jpg'} 
              alt={articleData.title}
              onError={(e) => {
                e.target.src = '/assets/images/article-placeholder.jpg';
              }}
            />
          </div>
          
          <div className="article-summary">
            {articleData.summary || articleData.content?.substring(0, 200) + '...'}
          </div>
          
          <div className="article-text">
            <div dangerouslySetInnerHTML={{ __html: articleData.content || '暂无内容' }} />
          </div>
        </div>
      </article>
      
      <aside className="article-sidebar">
        {/* 目录 */}
        <div className="widget toc-widget">
          <h3 className="widget-title">目录</h3>
          <div className="toc-content">
            <p>本文暂无目录</p>
          </div>
        </div>
        
        {/* 相关文章 */}
        <div className="widget related-articles">
          <h3 className="widget-title">相关文章</h3>
          <div className="related-list">
            {relatedArticles.length > 0 ? (
              relatedArticles.map(relArticle => (
                <a 
                  key={relArticle.id} 
                  href="#" 
                  className="related-item"
                  onClick={(e) => {
                    e.preventDefault();
                    // 这里应该导航到相关文章
                  }}
                >
                  <img 
                    src={relArticle.image_url || '/assets/images/related-placeholder.jpg'} 
                    alt={relArticle.title}
                    onError={(e) => {
                      e.target.src = '/assets/images/related-placeholder.jpg';
                    }}
                  />
                  <div className="related-content">
                    <h4>{relArticle.title.length > 40 ? relArticle.title.substring(0, 40) + '...' : relArticle.title}</h4>
                    <span className="related-meta">
                      {relArticle.category} • {formatDate(relArticle.publish_date)}
                    </span>
                  </div>
                </a>
              ))
            ) : (
              <div className="no-related">
                <p>暂无相关文章</p>
              </div>
            )}
          </div>
        </div>
        
        {/* 分享按钮 */}
        <div className="widget share-widget">
          <h3 className="widget-title">分享文章</h3>
          <div className="share-buttons">
            <button className="share-btn wechat" title="分享到微信">
              <i className="fab fa-weixin"></i>
            </button>
            <button className="share-btn weibo" title="分享到微博">
              <i className="fab fa-weibo"></i>
            </button>
            <button className="share-btn qq" title="分享到QQ">
              <i className="fab fa-qq"></i>
            </button>
            <button className="share-btn linkedin" title="分享到LinkedIn">
              <i className="fab fa-linkedin"></i>
            </button>
          </div>
        </div>
        
        {/* 订阅 */}
        <div className="widget newsletter-widget">
          <h3 className="widget-title">获取更多资讯</h3>
          <p>订阅我们的简报，每周为您精选最重要的行业资讯</p>
          <form className="newsletter-form">
            <input type="email" placeholder="输入您的邮箱地址" required />
            <button type="submit" className="btn btn-primary">订阅</button>
          </form>
        </div>
      </aside>
    </div>
  );
};

export default ArticleDetail;