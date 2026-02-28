import React, { useState, useEffect } from 'react';
import Header from './Header';
import Hero from './Hero';
import Categories from './Categories';
import Articles from './Articles';
import Newsletter from './Newsletter';
import Footer from './Footer';
import ArticleDetail from './ArticleDetail';
import CategoryPage from './CategoryPage';
import LoadingSpinner from './LoadingSpinner';
import { ApiClient } from '../services/ApiClient';

const App = () => {
  const [currentPage, setCurrentPage] = useState('home');
  const [selectedArticle, setSelectedArticle] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // 处理页面导航
  const navigateTo = (page, data = null) => {
    setCurrentPage(page);
    if (page === 'article' && data) {
      setSelectedArticle(data);
    } else if (page === 'category' && data) {
      setSelectedCategory(data);
    }
  };

  // 渲染当前页面
  const renderPage = () => {
    switch (currentPage) {
      case 'article':
        return <ArticleDetail article={selectedArticle} onBack={() => navigateTo('home')} />;
      case 'category':
        return <CategoryPage category={selectedCategory} onBack={() => navigateTo('home')} />;
      default:
        return (
          <>
            <Hero />
            <Categories onCategorySelect={(category) => navigateTo('category', category)} />
            <Articles onArticleSelect={(article) => navigateTo('article', article)} />
            <Newsletter />
          </>
        );
    }
  };

  return (
    <div className="app">
      <Header onPageChange={setCurrentPage} />
      <main className="main-content">
        {loading && <LoadingSpinner />}
        {error && <div className="error-message">{error}</div>}
        {renderPage()}
      </main>
      <Footer />
    </div>
  );
};

export default App;