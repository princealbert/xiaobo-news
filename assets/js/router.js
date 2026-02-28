/**
 * 晓波智能资讯站 - 路由器模块
 * 处理SPA应用的路由逻辑
 */

class Router {
  constructor() {
    this.routes = new Map();
    this.currentRoute = null;
    this.callbacks = [];
  }

  // 初始化路由器
  init() {
    // 监听浏览器前进后退事件
    window.addEventListener('popstate', this.handlePopState.bind(this));
    
    // 初始化当前路由
    this.handleRoute(window.location.pathname + window.location.search);
  }

  // 注册路由
  register(path, handler) {
    this.routes.set(path, handler);
  }

  // 导航到指定路径
  navigateTo(type, params = {}) {
    let path = '';
    
    switch (type) {
      case 'home':
        path = '/';
        break;
      case 'article':
        path = `/article/${params.id}`;
        break;
      case 'category':
        path = `/category/${params.name}`;
        break;
      case 'about':
        path = '/about';
        break;
      case 'search':
        path = `/search?q=${encodeURIComponent(params.q)}`;
        break;
      default:
        path = '/';
    }
    
    // 更新浏览器历史记录
    history.pushState({}, '', path);
    
    // 触发路由变化事件
    this.handleRoute(path);
  }

  // 处理路由变化
  handleRoute(pathname) {
    // 解析路径和查询参数
    const { path, queryParams } = this.parsePath(pathname);
    
    // 确定路由类型和参数
    let routeType = 'home';
    let routeParams = {};
    
    if (path.startsWith('/article/')) {
      const id = path.split('/')[2];
      if (id) {
        routeType = 'article';
        routeParams = { id: parseInt(id, 10) || id };
      }
    } else if (path.startsWith('/category/')) {
      const name = path.split('/')[2];
      if (name) {
        routeType = 'category';
        routeParams = { name };
      }
    } else if (path === '/about') {
      routeType = 'about';
    } else if (path.startsWith('/search')) {
      if (queryParams.q) {
        routeType = 'search';
        routeParams = { q: queryParams.q };
      }
    } else {
      routeType = 'home';
    }
    
    const newRoute = { type: routeType, params: routeParams, path, queryParams };
    
    // 如果路由没有变化，则不处理
    if (this.currentRoute && 
        this.currentRoute.type === newRoute.type && 
        JSON.stringify(this.currentRoute.params) === JSON.stringify(newRoute.params)) {
      return;
    }
    
    // 更新当前路由
    this.currentRoute = newRoute;
    
    // 触发路由变化事件
    window.dispatchEvent(new CustomEvent('routeChanged', {
      detail: newRoute
    }));
  }

  // 处理浏览器前进后退
  handlePopState(event) {
    this.handleRoute(window.location.pathname + window.location.search);
  }

  // 解析路径和查询参数
  parsePath(pathname) {
    const [path, query = ''] = pathname.split('?');
    const queryParams = {};
    
    if (query) {
      const pairs = query.split('&');
      pairs.forEach(pair => {
        const [key, value] = pair.split('=');
        if (key) {
          queryParams[decodeURIComponent(key)] = decodeURIComponent(value || '');
        }
      });
    }
    
    return { path, queryParams };
  }
}

// 创建全局路由器实例
window.Router = new Router();

// 将路由器附加到App实例
if (window.App) {
  window.App.router = window.Router;
}