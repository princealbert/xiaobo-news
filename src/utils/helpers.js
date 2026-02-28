/**
 * 通用工具函数集合
 */

/**
 * 格式化日期
 * @param {string|Date} dateString - 日期字符串或Date对象
 * @returns {string} 格式化后的日期字符串
 */
export const formatDate = (dateString) => {
  try {
    const date = new Date(dateString);
    return date.toLocaleDateString('zh-CN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
  } catch (e) {
    console.warn('Invalid date:', dateString);
    return dateString || '未知日期';
  }
};

/**
 * 格式化数字（如：1000 -> 1千, 10000 -> 1万）
 * @param {number} num - 要格式化的数字
 * @returns {string} 格式化后的数字字符串
 */
export const formatNumber = (num) => {
  if (typeof num !== 'number' || isNaN(num)) {
    return '0';
  }
  
  if (num >= 10000) {
    return (num / 10000).toFixed(1) + '万';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + '千';
  }
  return num.toString();
};

/**
 * 截断文本
 * @param {string} text - 原始文本
 * @param {number} maxLength - 最大长度
 * @returns {string} 截断后的文本
 */
export const truncateText = (text, maxLength) => {
  if (!text) return '';
  
  text = String(text);
  if (text.length <= maxLength) {
    return text;
  }
  
  return text.substring(0, maxLength) + '...';
};

/**
 * 计算阅读时间
 * @param {string} content - 文章内容
 * @param {number} wordsPerMinute - 每分钟阅读字数，默认200
 * @returns {number} 阅读时间（分钟）
 */
export const calculateReadingTime = (content, wordsPerMinute = 200) => {
  if (!content) return 1;
  
  // 移除HTML标签并计算字数
  const text = content.replace(/<[^>]*>/g, ' ').trim();
  const wordCount = text.split(/\s+/).filter(Boolean).length;
  
  const minutes = Math.max(1, Math.ceil(wordCount / wordsPerMinute));
  return minutes;
};

/**
 * 防抖函数
 * @param {Function} func - 要防抖的函数
 * @param {number} delay - 延迟时间（毫秒）
 * @returns {Function} 防抖后的函数
 */
export const debounce = (func, delay) => {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func.apply(this, args), delay);
  };
};

/**
 * 节流函数
 * @param {Function} func - 要节流的函数
 * @param {number} limit - 限制时间（毫秒）
 * @returns {Function} 节流后的函数
 */
export const throttle = (func, limit) => {
  let inThrottle;
  return function (...args) {
    if (!inThrottle) {
      func.apply(this, args);
      inThrottle = true;
      setTimeout(() => inThrottle = false, limit);
    }
  };
};

/**
 * 深度克隆对象
 * @param {any} obj - 要克隆的对象
 * @returns {any} 克隆后的对象
 */
export const deepClone = (obj) => {
  if (obj === null || typeof obj !== 'object') {
    return obj;
  }
  
  if (obj instanceof Date) {
    return new Date(obj.getTime());
  }
  
  if (obj instanceof Array) {
    return obj.map(item => deepClone(item));
  }
  
  if (typeof obj === 'object') {
    const clonedObj = {};
    for (const key in obj) {
      if (obj.hasOwnProperty(key)) {
        clonedObj[key] = deepClone(obj[key]);
      }
    }
    return clonedObj;
  }
};

/**
 * 生成唯一ID
 * @param {string} prefix - ID前缀
 * @returns {string} 唯一ID
 */
export const generateId = (prefix = 'id') => {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
};

/**
 * 检查是否为有效的邮箱地址
 * @param {string} email - 邮箱地址
 * @returns {boolean} 是否有效
 */
export const isValidEmail = (email) => {
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
};

/**
 * 获取URL参数
 * @param {string} name - 参数名
 * @param {string} url - URL，默认为当前页面URL
 * @returns {string|null} 参数值
 */
export const getUrlParameter = (name, url = window.location.href) => {
  const params = new URLSearchParams(new URL(url).search);
  return params.get(name);
};

/**
 * 简单的本地存储封装
 */
export const storage = {
  /**
   * 设置存储项
   * @param {string} key - 键名
   * @param {any} value - 值
   * @param {number} expire - 过期时间（秒），不设置则永久有效
   */
  set(key, value, expire) {
    try {
      const item = {
        value: value,
        timestamp: Date.now(),
        expire: expire ? Date.now() + expire * 1000 : null
      };
      localStorage.setItem(key, JSON.stringify(item));
    } catch (e) {
      console.error('Storage set failed:', e);
    }
  },

  /**
   * 获取存储项
   * @param {string} key - 键名
   * @param {any} defaultValue - 默认值
   * @returns {any} 存储的值或默认值
   */
  get(key, defaultValue = null) {
    try {
      const itemStr = localStorage.getItem(key);
      if (!itemStr) return defaultValue;

      const item = JSON.parse(itemStr);
      
      // 检查是否过期
      if (item.expire && Date.now() > item.expire) {
        localStorage.removeItem(key);
        return defaultValue;
      }

      return item.value;
    } catch (e) {
      console.error('Storage get failed:', e);
      return defaultValue;
    }
  },

  /**
   * 删除存储项
   * @param {string} key - 键名
   */
  remove(key) {
    try {
      localStorage.removeItem(key);
    } catch (e) {
      console.error('Storage remove failed:', e);
    }
  },

  /**
   * 清空所有存储项
   */
  clear() {
    try {
      localStorage.clear();
    } catch (e) {
      console.error('Storage clear failed:', e);
    }
  }
};