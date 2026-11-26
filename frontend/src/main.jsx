import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext/ThemeContext';
import { AuthProvider } from './context/AuthContext/AuthContext';
import App from './App';
import './styles/global.css';
import './styles/landing.css';
import './styles/pages.css';
import './styles/events.css';
import './styles/nav.css';
import './styles/lostfound.css';
import './styles/market.css';
import './styles/theme.css';
import './styles/jobs.css';
import './styles/help.css';
import './styles/minimal.css'; 
import './styles/auth.css';

import 'leaflet/dist/leaflet.css';

createRoot(document.getElementById('root')).render(
  <BrowserRouter><ThemeProvider><AuthProvider><App /></AuthProvider></ThemeProvider></BrowserRouter>);