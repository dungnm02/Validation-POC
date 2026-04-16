import React from 'react';
import { Provider } from 'react-redux';
import { store } from './store';
import DynamicForm from './components/DynamicForm';
import './App.css';

function App() {
  return (
    <Provider store={store}>
      <div className="app-container">
        <header className="app-header">
          <h1>Schema Validation POC</h1>
          <p>React + Redux + @hyperjump/json-schema</p>
        </header>
        <main>
          <DynamicForm />
        </main>
      </div>
    </Provider>
  );
}

export default App;
