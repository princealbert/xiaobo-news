import React, { useState } from 'react';
import { SearchBar } from './SearchBar';
import { Navigation } from './Navigation';

const Header = ({ onPageChange }) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearch = (query) => {
    setSearchQuery(query);
    // 这里可以触发搜索动作
  };

  const toggleMenu = () => {
    setIsMenuOpen(!isMenuOpen);
  };

  return (
    <header className="header">
      <div className="header-container">
        <div className="header-logo" onClick={() => onPageChange('home')}>
          <img src="/assets/images/logo.svg" alt="晓波智能" className="logo-img" />
          <span className="logo-text">晓波智能</span>
        </div>
        
        <Navigation 
          isMenuOpen={isMenuOpen} 
          onPageChange={onPageChange} 
          toggleMenu={toggleMenu} 
        />
        
        <SearchBar onSearch={handleSearch} />
        
        <button className="menu-toggle" onClick={toggleMenu}>
          <span></span>
          <span></span>
          <span></span>
        </button>
      </div>
    </header>
  );
};

export default Header;