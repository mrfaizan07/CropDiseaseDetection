import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider } from './context/AuthContext.jsx';
import { ThemeProvider } from './context/ThemeContext.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import Chatbot from './components/Chatbot/Chatbot.jsx';
import Home from './pages/Home.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import ForgotPassword from './pages/ForgotPassword.jsx';
import Dashboard from './pages/Dashboard.jsx';
import Prediction from './pages/Prediction.jsx';
import History from './pages/History.jsx';
import AgroHub from './pages/AgroHub.jsx';
import Profile from './pages/Profile.jsx';
import Admin from './pages/Admin.jsx';
import './styles/App.css';

const ROUTE_TITLES = {
  '/': 'FarmGuru — Crop Operations & Diagnostics',
  '/predict': 'Scan Leaf — FarmGuru',
  '/agro-hub': 'Agro Hub — FarmGuru',
  '/dashboard': 'Dashboard — FarmGuru',
  '/history': 'Scan History — FarmGuru',
  '/profile': 'Account Settings — FarmGuru',
  '/admin': 'Admin Console — FarmGuru',
  '/login': 'Sign In — FarmGuru',
  '/register': 'Create Account — FarmGuru',
  '/forgot-password': 'Reset Password — FarmGuru'
};

function DocumentTitleSync() {
  const { pathname } = useLocation();
  useEffect(() => {
    document.title = ROUTE_TITLES[pathname] || 'FarmGuru';
  }, [pathname]);
  return null;
}

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <DocumentTitleSync />
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: 'var(--bg-surface)',
              color: 'var(--text-primary)',
              border: '1px solid var(--border-default)',
              boxShadow: 'var(--shadow-md)',
              borderRadius: 'var(--radius-md)',
              fontSize: 'var(--text-sm)'
            }
          }}
        />
        <Navbar />
        <main id="main-content" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/predict" element={<Prediction />} />
            <Route path="/agro-hub" element={<AgroHub />} />
            <Route path="/history" element={<History />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </main>
        <Footer />
        <Chatbot />
      </AuthProvider>
    </ThemeProvider>
  );
}

export default App;
