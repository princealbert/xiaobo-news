import React, { useState, useEffect } from 'react';
import { ApiClient } from '../services/ApiClient';

const Articles = ({ onArticleSelect }) => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadArticles();
  }, [currentPage, selectedCategory, searchQuery]);

  const loadArticles = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 9,
        category: selectedCategory === 'all' ? null : selectedCategory,
        search: searchQuery || null
      };
      
      const data = await ApiClient.getArticles(params);
      setArticles(prev => currentPage === 1 ? data.articles : [...prev, ...data.articles]);
      setHasNextPage(data.pagination?.has_next || false);
      setError(null);
    } catch (err) {
      setError('加载文章失败');
      console.error('Failed to load articles:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMore = () => {
    setCurrentPage(prev => prev + 1);
  };

  const handleCategoryFilter = (category) => {
    setSelectedCategory(category);
    setCurrentPage(1);
    setArticles([]);
  };

  const handleSearch = (query) => {
    setSearchQuery(query);
    setCurrentPage(1);
    setArticles([]);
  };

  const formatDate = (dateString) => {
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
  };

  const truncateText = (text, maxLength) => {
    if (!text) return '';
    text = String(text);
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  };

  const formatNumber = (num) => {
    if (num >= 10000) return (num / 10000).toFixed(1) + '万';
    if (num >= 1000) return (num / 1000).toFixed(1) + '千';
    return num.toString();
  };

  return (
    <section className="articles-section">
      <div className="container">
        <div className="section-header">
          <h2 className="section-title">最新资讯</h2>
          <div className="section-controls">
            <div className="filter-group">
              <select 
                value={selectedCategory} 
                onChange={(e) => handleCategoryFilter(e.target.value)}
                className="filter-select"
              >
                <option value="all">全部</option>
                <option value="AI科技">AI科技</option>
                <option value="机器人">机器人</option>
                <option value="金融科技">金融科技</option>
                <option value="创业投资">创业投资</option>
                <option value="天津资讯">天津资讯</option>
              </select>
            </div>
            <div className="search-box">
              <input
                type="text"
                placeholder="搜索文章..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="search-input"
              />
              <button className="search-btn">
                <i className="fas fa-search"></i>
              </button>
            </div>
          </div>
        </div>

        {error && (
          <div className="error-message">
            {error}
            <button onClick={loadArticles} className="btn btn-primary">重新加载</button>
          </div>
        )}

        {loading && currentPage === 1 ? (
          <div className="articles-grid">
            {[...Array(6)].map((_, index) => (
              <div key={index} className="article-card skeleton">
                <div className="skeleton-image" style={{height: '200px'}}></div>
                <div className="skeleton-content">
                  <div className="skeleton-element" style={{height: '24px', width: '80%', marginBottom: '10px'}}></div>
                  <div className="skeleton-element" style={{height: '16px', width: '100%', marginBottom: '8px'}}></div>
                  <div className="skeleton-element" style={{height: '16px', width: '60%', marginBottom: '15px'}}></div>
                  <div className="skeleton-element" style={{height: '36px', width: '80%'}}></div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="articles-grid">
            {articles.map((article) => (
              <article 
                key={article.id} 
                className="article-card"
                onClick={() => onArticleSelect(article)}
              >
                <img 
                  src={article.image_url || '/assets/images/placeholder.jpg'} 
                  alt={article.title}
                  className="article-image"
                  onError={(e) => {
                    e.target.src = '/assets/images/placeholder.jpg';
                  }}
                />
                <div className="article-content">
                  <span className="article-category">{article.category || '未分类'}</span>
                  <h3 className="article-title">{article.title}</h3>
                  <div className="article-meta">
                    <span className="author">{article.author || '晓波智能'}</span>
                    <span className="date">{formatDate(article.publish_date)}</span>
                  </div>
                  <p className="article-excerpt">{truncateText(article.summary || article.content || '', 120)}</p>
                  <div className="article-actions">
                    <div className="article-stats">
                      <span><i className="fas fa-eye"></i> {formatNumber(article.view_count || 0)}</span>
                      <span><i className="fas fa-clock"></i> 5分钟阅读</span>
                    </div>
                    <button className="btn btn-small btn-outline">
                      <i className="fas fa-book-open"></i> 阅读全文
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        {!loading && hasNextPage && (
          <div className="load-more-container">
            <button 
              className="btn btn-outline" 
              onClick={handleLoadMore}
              disabled={loading}
            >
              {loading && currentPage > 1 ? (
                <>
                  <i className="fas fa-spinner fa-spin"></i> 加载中...
                </>
              ) : (
                '加载更多资讯'
              )}
            </button>
          </div>
        )}

        {!loading && articles.length === 0 && (
          <div className="no-articles">
            <i className="fas fa-inbox"></i>
            <h3>没有找到文章</h3>
            <p>尝试使用其他关键词搜索或选择其他分类</p>
          </div>
        )}
      </div>
    </section>
  );
};

export default Articles;