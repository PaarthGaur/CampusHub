import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { AuthProvider } from './context/AuthContext';

// Reuse existing CampusHub CSS files directly
import '../../css/index(1).css';
import '../../css/shared.css';
import '../../css/dashboard.css';
import '../../css/subject.css';
import '../../css/notes.css';
import '../../css/bookmarks.css';
import '../../css/settings.css';
import '../../css/signup.css';
import './styles/react-overrides.css';
import './styles/subjects-page.css';

// React Introduction: mounts the root component tree inside #root
// AuthProvider wraps App so all routes can access authentication state via useContext
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);

