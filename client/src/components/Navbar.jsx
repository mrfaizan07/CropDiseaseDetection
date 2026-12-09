import { useRef } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useTheme } from '../context/ThemeContext.jsx';
import { CloseIcon, MenuIcon, MoonIcon, SunIcon, UserIcon } from './Icons.jsx';

function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const { theme, toggleTheme, language, setLanguage } = useTheme();
  const navigate = useNavigate();
  const drawerRef = useRef(null);

  const handleLogout = () => {
    drawerRef.current?.close();
    logout();
    navigate('/');
  };

  const closeDrawer = () => drawerRef.current?.close();

  const navItems = [
    { to: '/', label: language === 'hi' ? 'होम' : 'Home', show: true },
    { to: '/predict', label: language === 'hi' ? 'फसल जांच' : 'Scan Leaf', show: true },
    { to: '/agro-hub', label: language === 'hi' ? 'दुकान व टूल्स' : 'Agro Hub', show: true },
    { to: '/dashboard', label: language === 'hi' ? 'डैशबोर्ड' : 'Dashboard', show: isAuthenticated },
    { to: '/history', label: language === 'hi' ? 'इतिहास' : 'History', show: isAuthenticated },
    { to: '/admin', label: 'Admin', show: isAuthenticated && user?.role === 'admin' }
  ].filter((item) => item.show);

  return (
    <header className="fg-navbar">
      <a href="#main-content" className="skip-link">
        {language === 'hi' ? 'मुख्य सामग्री पर जाएं' : 'Skip to main content'}
      </a>
      <div className="fg-container fg-navbar-inner">
        <Link to="/" className="fg-brand">
          <img src="/farmguru-logo.png" alt="" className="fg-brand-logo" />
          <span>FarmGuru</span>
        </Link>

        <nav className="fg-nav-links" aria-label="Primary">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) => `fg-nav-link${isActive ? ' active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="fg-nav-actions">
          <button
            type="button"
            className="fg-icon-btn"
            onClick={() => setLanguage(language === 'en' ? 'hi' : 'en')}
            aria-label={language === 'en' ? 'Switch language to Hindi' : 'Switch language to English'}
          >
            {language === 'en' ? 'हिंदी' : 'EN'}
          </button>

          <button
            type="button"
            className="fg-icon-btn"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {theme === 'dark' ? <SunIcon size={16} /> : <MoonIcon size={16} />}
          </button>

          {!isAuthenticated ? (
            <div className="fg-nav-group fg-desktop-only">
              <Link to="/login" className="fg-nav-link">
                {language === 'hi' ? 'साइन इन' : 'Sign In'}
              </Link>
              <Link to="/register" className="fg-btn fg-btn-primary fg-btn-sm">
                {language === 'hi' ? 'शुरू करें' : 'Get Started'}
              </Link>
            </div>
          ) : (
            <div className="fg-nav-group fg-desktop-only">
              <NavLink
                to="/profile"
                className={({ isActive }) => `fg-nav-link${isActive ? ' active' : ''}`}
              >
                <UserIcon size={15} />
                <span>{user?.name?.split(' ')[0]}</span>
              </NavLink>
              <button
                type="button"
                onClick={handleLogout}
                className="fg-btn fg-btn-secondary fg-btn-sm"
              >
                {language === 'hi' ? 'लॉगआउट' : 'Sign Out'}
              </button>
            </div>
          )}

          <button
            type="button"
            className="fg-icon-btn fg-mobile-toggle"
            onClick={() => drawerRef.current?.showModal()}
            aria-label="Open navigation menu"
          >
            <MenuIcon size={18} />
          </button>
        </div>
      </div>

      <dialog
        ref={drawerRef}
        className="fg-drawer"
        aria-labelledby="mobile-nav-title"
        onClick={(e) => {
          if (e.target === drawerRef.current) closeDrawer();
        }}
      >
        <div className="fg-drawer-header">
          <h2 id="mobile-nav-title" className="fg-brand">
            FarmGuru
          </h2>
          <button type="button" className="fg-icon-btn" onClick={closeDrawer} aria-label="Close menu">
            <CloseIcon size={17} />
          </button>
        </div>

        <nav aria-label="Mobile" className="fg-drawer-nav">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              onClick={closeDrawer}
              className={({ isActive }) => `fg-nav-link${isActive ? ' active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
          {isAuthenticated && (
            <NavLink
              to="/profile"
              onClick={closeDrawer}
              className={({ isActive }) => `fg-nav-link${isActive ? ' active' : ''}`}
            >
              {language === 'hi' ? 'मेरी प्रोफ़ाइल' : 'Account Settings'}
            </NavLink>
          )}
        </nav>

        <div className="fg-drawer-footer">
          {!isAuthenticated ? (
            <>
              <Link to="/login" onClick={closeDrawer} className="fg-btn fg-btn-secondary">
                {language === 'hi' ? 'साइन इन' : 'Sign In'}
              </Link>
              <Link to="/register" onClick={closeDrawer} className="fg-btn fg-btn-primary">
                {language === 'hi' ? 'खाता बनाएं' : 'Create Account'}
              </Link>
            </>
          ) : (
            <button type="button" onClick={handleLogout} className="fg-btn fg-btn-danger">
              {language === 'hi' ? 'लॉगआउट' : 'Sign Out'}
            </button>
          )}
        </div>
      </dialog>
    </header>
  );
}

export default Navbar;
