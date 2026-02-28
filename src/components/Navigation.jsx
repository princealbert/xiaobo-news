import React from 'react';

export const Navigation = ({ isMenuOpen, onPageChange, toggleMenu }) => {
  const categories = [
    { id: 'ai-tech', name: 'AI科技' },
    { id: 'robotics', name: '机器人' },
    { id: 'fintech', name: '金融科技' },
    { id: 'startups', name: '创业投资' },
    { id: 'local-news', name: '天津资讯' }
  ];

  const handleCategoryClick = (category) => {
    onPageChange('category');
    // 传递类别信息
    window.dispatchEvent(new CustomEvent('categorySelected', { detail: category }));
    toggleMenu(); // 关闭移动菜单
  };

  return (
    <nav className={`navigation ${isMenuOpen ? 'mobile-open' : ''}`}>
      <ul className="nav-menu">
        <li className="nav-item">
          <button 
            className="nav-link active" 
            onClick={() => { onPageChange('home'); toggleMenu(); }}
          >
            首页
          </button>
        </li>
        <li className="nav-item dropdown">
          <button className="nav-link">
            分类 <i className="fas fa-chevron-down"></i>
          </button>
          <ul className="dropdown-menu">
            {categories.map(category => (
              <li key={category.id}>
                <button 
                  className="dropdown-item"
                  onClick={() => handleCategoryClick(category)}
                >
                  {category.name}
                </button>
              </li>
            ))}
          </ul>
        </li>
        <li className="nav-item">
          <button 
            className="nav-link" 
            onClick={() => { onPageChange('about'); toggleMenu(); }}
          >
            关于我们
          </button>
        </li>
      </ul>
    </nav>
  );
};