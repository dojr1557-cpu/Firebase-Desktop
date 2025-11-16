import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import TakeoffApp from './TakeoffApp';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);

const view = window.location.hash;

const AppToRender = view === '#/takeoff' ? <TakeoffApp /> : <App />;

root.render(
  <React.StrictMode>
    {AppToRender}
  </React.StrictMode>
);