// src/App.tsx
import React from 'react';
import HomePage from './components/HomePage/HomePage';
import './App.less';

const App: React.FC = () => {
  return (
    <div className="app">
      <HomePage />
    </div>
  );
};

export default App;