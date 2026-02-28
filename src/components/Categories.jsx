import React, { useState, useEffect } from 'react';
import { ApiClient } from '../services/ApiClient';

const Categories = ({ onCategorySelect }) => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadCategories();
  }, []);

  const loadCategories = async () => {
    try {
      setLoading(true);
      const data = await ApiClient.getCategories();
      setCategories(data);
      setError(null);
    } catch (err) {
      setError('加载分类失败');
      console.error('Failed to load categories:', err);
    } finally {
      setLoading(false);
    }
  };

  const categoryIcons = {
    'AI科技': 'fa-brain',
    '机器人': 'fa-robot',
    '金融科技': 'fa-chart-line',
    '创业投资': 'fa-lightbulb',
    '天津资讯': 'fa-city'
  };

  if (loading) {
    return (
      <section className="categories-section">
        <div className="container">
          <h2 className="section-title">热门分类</h2>
          <div className="categories-grid">
            {[...Array(4)].map((_, index) => (
              <div key={index} className="category-card skeleton">
                <div className="skeleton-element" style={{ width: '64px', height: '64px', borderRadius: '50%' }}></div>
                <div className="skeleton-element" style={{ height: '24px', width: '80%', margin: '10px 0' }}></div>
                <div className="skeleton-element" style={{ height: '16px', width: '100%', margin: '5px 0' }}></div>
                <div className="skeleton-element" style={{ height: '16px', width: '60%', margin: '5px 0' }}></div>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="categories-section">
        <div className="container">
          <h2 className="section-title">热门分类</h2>
          <div className="error-message">{error}</div>
        </div>
      </section>
    );
  }

  return (
    <section className="categories-section">
      <div className="container">
        <h2 className="section-title">热门分类</h2>
        <div className="categories-grid">
          {categories.map((category, index) => (
            <div 
              key={category.id || index} 
              className="category-card" 
              onClick={() => onCategorySelect(category)}
            >
              <div className="category-icon">
                <i className={`fas ${categoryIcons[category.name] || 'fa-newspaper'}`}></i>
              </div>
              <h3>{category.name}</h3>
              <p>{category.description || `深入了解${category.name}领域的最新动态和发展趋势`}</p>
              <button className="category-link">
                探索更多 <i className="fas fa-arrow-right"></i>
              </button>
            </div>
          ))}
          
          {/* 如果API没有返回足够的分类，使用默认分类 */}
          {categories.length === 0 && (
            <>
              <div className="category-card" onClick={() => onCategorySelect({name: 'AI科技'})}>
                <div className="category-icon">
                  <i className="fas fa-brain"></i>
                </div>
                <h3>AI科技</h3>
                <p>人工智能、机器学习、深度学习、自然语言处理</p>
                <button className="category-link">
                  探索更多 <i className="fas fa-arrow-right"></i>
                </button>
              </div>
              
              <div className="category-card" onClick={() => onCategorySelect({name: '机器人'})}>
                <div className="category-icon">
                  <i className="fas fa-robot"></i>
                </div>
                <h3>机器人</h3>
                <p>机器人技术、自动化、智能制造、人机交互</p>
                <button className="category-link">
                  探索更多 <i className="fas fa-arrow-right"></i>
                </button>
              </div>
              
              <div className="category-card" onClick={() => onCategorySelect({name: '金融科技'})}>
                <div className="category-icon">
                  <i className="fas fa-chart-line"></i>
                </div>
                <h3>金融科技</h3>
                <p>金融创新、区块链、数字货币、支付科技</p>
                <button className="category-link">
                  探索更多 <i className="fas fa-arrow-right"></i>
                </button>
              </div>
              
              <div className="category-card" onClick={() => onCategorySelect({name: '创业投资'})}>
                <div className="category-icon">
                  <i className="fas fa-lightbulb"></i>
                </div>
                <h3>创业投资</h3>
                <p>创业故事、投资动态、市场分析、商业策略</p>
                <button className="category-link">
                  探索更多 <i className="fas fa-arrow-right"></i>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default Categories;