import React from 'react';

const Hero = () => {
  return (
    <section className="hero">
      <div className="hero-container">
        <div className="hero-content">
          <h1 className="hero-title">AI驱动的智能资讯聚合平台</h1>
          <p className="hero-subtitle">
            聚焦前沿科技、金融、创业等领域，为您提供专业、及时的行业洞察
          </p>
          <div className="hero-stats">
            <div className="stat-item">
              <span className="stat-number">10,000+</span>
              <span className="stat-label">月活跃用户</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">50,000+</span>
              <span className="stat-label">专业文章</span>
            </div>
            <div className="stat-item">
              <span className="stat-number">24/7</span>
              <span className="stat-label">实时更新</span>
            </div>
          </div>
          <div className="hero-actions">
            <button className="btn btn-primary">立即探索</button>
            <button className="btn btn-secondary">了解我们</button>
          </div>
        </div>
        <div className="hero-visual">
          <div className="data-flow">
            <div className="flow-node active">数据源</div>
            <div className="flow-arrow"><i className="fas fa-arrow-right"></i></div>
            <div className="flow-node">AI分析</div>
            <div className="flow-arrow"><i className="fas fa-arrow-right"></i></div>
            <div className="flow-node">智能聚合</div>
            <div className="flow-arrow"><i className="fas fa-arrow-right"></i></div>
            <div className="flow-node final">资讯输出</div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;