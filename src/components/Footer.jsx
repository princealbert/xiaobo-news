import React from 'react';

const Footer = () => {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div className="footer-column">
            <div className="footer-logo">
              <img src="/assets/images/logo.svg" alt="晓波智能" />
              <span>晓波智能</span>
            </div>
            <p>AI驱动的专业资讯聚合平台，为您的决策提供智慧支持。</p>
            <div className="social-links">
              <a href="#"><i className="fab fa-weibo"></i></a>
              <a href="#"><i className="fab fa-weixin"></i></a>
              <a href="#"><i className="fab fa-twitter"></i></a>
              <a href="#"><i className="fab fa-linkedin"></i></a>
            </div>
          </div>
          
          <div className="footer-column">
            <h4>快速链接</h4>
            <ul>
              <li><a href="#">首页</a></li>
              <li><a href="#">关于我们</a></li>
              <li><a href="#">联系我们</a></li>
              <li><a href="#">隐私政策</a></li>
              <li><a href="#">服务条款</a></li>
            </ul>
          </div>
          
          <div className="footer-column">
            <h4>热门分类</h4>
            <ul>
              <li><a href="#">AI科技</a></li>
              <li><a href="#">机器人</a></li>
              <li><a href="#">金融科技</a></li>
              <li><a href="#">创业投资</a></li>
              <li><a href="#">天津资讯</a></li>
            </ul>
          </div>
          
          <div className="footer-column">
            <h4>联系方式</h4>
            <ul className="contact-info">
              <li><i className="fas fa-envelope"></i> contact@xiaobointelligence.com</li>
              <li><i className="fas fa-phone"></i> +86 138-0000-0000</li>
              <li><i className="fas fa-map-marker-alt"></i> 天津市滨海新区</li>
            </ul>
          </div>
        </div>
        
        <div className="footer-bottom">
          <p>&copy; 2026 晓波智能. 保留所有权利. 津ICP备00000000号</p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;