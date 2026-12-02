import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import 'virtual:theme.css';
import './styles.css';
import { App } from './App';

const container = document.getElementById('root');
if (container === null) {
  throw new Error('The page needs an element with the id «root».');
}
createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
