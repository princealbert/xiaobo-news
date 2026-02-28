/**
 * API客户端服务 - 统一处理所有API请求
 */
export class ApiClient {
  constructor(baseURL = '/api') {
    this.baseURL = baseURL;
  }

  /**
   * 构建查询参数字符串
   * @param {Object} params - 查询参数对象
   * @returns {string} 查询参数字符串
   */
  buildQueryString(params) {
    const filteredParams = Object.fromEntries(
      Object.entries(params).filter(([_, value]) => value !== null && value !== undefined)
    );
    
    const searchParams = new URLSearchParams(filteredParams);
    return searchParams.toString();
  }

  /**
   * 处理API响应
   * @param {Response} response - fetch响应对象
   * @returns {Promise<any>} 响应数据
   */
  async handleResponse(response) {
    if (!response.ok) {
      const errorMessage = `API请求失败: ${response.status} ${response.statusText}`;
      throw new Error(errorMessage);
    }

    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      return await response.json();
    } else {
      return await response.text();
    }
  }

  /**
   * 获取文章列表
   * @param {Object} options - 请求选项
   * @param {number} options.page - 页码
   * @param {number} options.limit - 每页数量
   * @param {string} options.category - 分类筛选
   * @param {string} options.search - 搜索关键词
   * @returns {Promise<any>} 文章列表数据
   */
  async getArticles({ page = 1, limit = 10, category = null, search = null } = {}) {
    try {
      const params = { page, limit, category, search };
      const queryString = this.buildQueryString(params);
      const url = `${this.baseURL}/news?${queryString}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      return await this.handleResponse(response);
    } catch (error) {
      console.error('获取文章列表失败:', error);
      throw error;
    }
  }

  /**
   * 获取单篇文章
   * @param {number} articleId - 文章ID
   * @returns {Promise<any>} 文章详情
   */
  async getArticle(articleId) {
    try {
      const url = `${this.baseURL}/article?id=${articleId}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      return await this.handleResponse(response);
    } catch (error) {
      console.error(`获取文章(${articleId})失败:`, error);
      throw error;
    }
  }

  /**
   * 获取热门文章
   * @param {number} limit - 数量限制
   * @returns {Promise<any>} 热门文章列表
   */
  async getPopularArticles(limit = 5) {
    try {
      const url = `${this.baseURL}/popular?limit=${limit}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      return await this.handleResponse(response);
    } catch (error) {
      console.error('获取热门文章失败:', error);
      throw error;
    }
  }

  /**
   * 获取分类列表
   * @returns {Promise<any>} 分类列表
   */
  async getCategories() {
    try {
      const url = `${this.baseURL}/categories`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      return await this.handleResponse(response);
    } catch (error) {
      console.error('获取分类列表失败:', error);
      // 返回默认分类作为备用
      return [
        { id: 'ai-tech', name: 'AI科技', description: '人工智能、机器学习、深度学习' },
        { id: 'robotics', name: '机器人', description: '机器人技术、自动化、智能制造' },
        { id: 'fintech', name: '金融科技', description: '金融创新、区块链、数字货币' },
        { id: 'startups', name: '创业投资', description: '创业故事、投资动态、市场分析' },
        { id: 'local-news', name: '天津资讯', description: '天津市本地科技企业、政策动态' }
      ];
    }
  }

  /**
   * 搜索文章
   * @param {string} query - 搜索关键词
   * @param {number} page - 页码
   * @param {number} limit - 每页数量
   * @returns {Promise<any>} 搜索结果
   */
  async searchArticles(query, { page = 1, limit = 10 } = {}) {
    try {
      const params = { q: query, page, limit };
      const queryString = this.buildQueryString(params);
      const url = `${this.baseURL}/search?${queryString}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      return await this.handleResponse(response);
    } catch (error) {
      console.error(`搜索文章("${query}")失败:`, error);
      throw error;
    }
  }

  /**
   * 获取分类下的文章
   * @param {string} category - 分类名称
   * @param {number} page - 页码
   * @param {number} limit - 每页数量
   * @returns {Promise<any>} 分类文章列表
   */
  async getArticlesByCategory(category, { page = 1, limit = 10 } = {}) {
    try {
      const params = { page, limit };
      const queryString = this.buildQueryString(params);
      const url = `${this.baseURL}/category/${encodeURIComponent(category)}?${queryString}`;

      const response = await fetch(url, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      return await this.handleResponse(response);
    } catch (error) {
      console.error(`获取分类("${category}")文章失败:`, error);
      throw error;
    }
  }
}

// 创建全局API客户端实例
export const apiClient = new ApiClient();

// 默认导出API客户端实例
export default apiClient;