import { createRoot } from 'react-dom/client';
import { App } from './App';
import '../styles/base.css';
import '../styles/controls.css';
import '../styles/parts.css';
import '../styles/views.css';
import '../styles/preview.css';

const { theme = 'light' } = Object.fromEntries(new URLSearchParams(location.search));
document.documentElement.dataset.theme = theme;
createRoot(document.getElementById('root')!).render(<App />);
