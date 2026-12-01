import { createRoot } from 'react-dom/client';

// Before App, so that a section's own styles can override these.
import './index.css';
import App from './App';

createRoot(document.getElementById('root')).render(<App />);
