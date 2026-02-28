import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './components/App';
import './styles/index.css';

// 创建根元素
const root = ReactDOM.createRoot(document.getElementById('root'));

// 渲染应用
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// 注册自定义事件监听器
window.addEventListener('articleSelected', (event) => {
  // 这里可以处理文章选择事件
  console.log('Article selected:', event.detail);
});

window.addEventListener('categorySelected', (event) => {
  // 这里可以处理分类选择事件
  console.log('Category selected:', event.detail);
});

// 错误边界处理
window.addEventListener('error', (event) => {
  console.error('Global error:', event.error);
});

// 未处理的Promise拒绝
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});