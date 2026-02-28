import React, { useState, useEffect } from 'react';
import { ApiClient } from '../services/ApiClient';

const CategoryPage = ({ category, onBack }) => {
  const [articles, setArticles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [sortBy, setSortBy] = useState('latest');
  const [timeRange, setTimeRange] = useState('all');

  useEffect(() => {
    if (category) {
      loadCategoryArticles();
    }
  }, [category, currentPage, sortBy, timeRange]);

  const loadCategoryArticles = async () => {
    try {
      setLoading(true);
      const params = {
        page: currentPage,
        limit: 9,
        category: category.name || category
      };
      
      // 根据排序和时间范围添加额外参数
      if (sortBy === 'popular') {
        params.sort = 'popularity';
      } else if (sortBy === 'views') {
        params.sort = 'views';
      }
      
      if (timeRange !== 'all') {
        params.time_range = timeRange;
      }
      
      const data = await ApiClient.getArticlesByCategory(category.name || category, params);
      setArticles(prev => currentPage === 1 ? data.articles : [...prev, ...data.articles]);
      setHasNextPage(data.pagination?.has_next || false);
      setError(null);
    } catch (err) {
      setError('加载分类文章失败');
      console.error('Failed to load category articles:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleLoadMore = () => {
    setCurrentPage(prev => prev + 1);
  };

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
    <div className="category-page">
      <header className="category-header">
        <div className="container">
          <nav className="breadcrumb">
            <a href="#" onClick={onBack}>首页</a>
            <span className="separator">/</span>
            <span className="current">{category.name || category}</span>
          </nav>
          
          <div className="category-intro">
            <div className="category-icon-large">
              <i className={`fas ${getCategoryIcon(category.name || category)}`}></i>
            </div>
            <h1 className="category-title">{category.name || category}</h1>
            <p className="category-description">{getCategoryDescription(category.name || category)}</p>
            
            <div className="category-stats">
              <div className="stat-item">
                <span className="stat-number">1,248</span>
                <span className="stat-label">文章数量</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">24/7</span>
                <span className="stat-label">实时更新</span>
              </div>
              <div className="stat-item">
                <span className="stat-number">98%</span>
                <span className="stat-label">准确率</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      <main className="category-main">
        <div className="container">
          <div className="category-filters">
            <div className="filter-group">
              <label className="filter-label">排序方式</label>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value)}
                className="filter-select"
              >
                <option value="latest">最新发布</option>
                <option value="popular">最受欢迎</option>
                <option value="views">最多浏览</option>
              </select>
            </div>
            
            <div className="filter-group">
              <label className="filter-label">时间范围</label>
              <select 
                value={timeRange} 
                onChange={(e) => setTimeRange(e.target.value)}
                className="filter-select"
              >
                <option value="all">全部时间</option>
                <option value="day">今天</option>
                <option value="week">本周</option>
                <option value="month">本月</option>
              </select>
            </div>
          </div>
          
          <div className="section-header">
            <h2 className="section-title">{category.name || category}资讯</h2>
            <div className="section-meta">
              <span className="results-count">共 <strong>{articles.length}</strong> 篇文章</span>
            </div>
          </div>
          
          {error && (
            <div className="error-message">
              {error}
              <button onClick={loadCategoryArticles} className="btn btn-primary">重新加载</button>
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
                  onClick={() => {
                    // 这里应该导航到文章详情页
                    window.dispatchEvent(new CustomEvent('articleSelected', { detail: article }));
                  }}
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
                    <span className="article-category">{article.category || category.name || category}</span>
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
                  '加载更多'
                )}
              </button>
            </div>
          )}

          {!loading && articles.length === 0 && (
            <div className="no-articles">
              <i className="fas fa-inbox"></i>
              <h3>该分类下暂无文章</h3>
              <p>请稍后再来查看最新资讯</p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default CategoryPage;