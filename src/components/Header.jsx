import { User, LogOut } from 'lucide-react';

export default function Header({ user, onLogout, activeTab, setActiveTab, favoritesCount, onAdminClick }) {
  const getInitials = (name) => {
    if (!name) return 'U';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  };

  const navItems = [
    { id: 'services', label: 'Services' },
    { id: 'shop', label: 'Shop' },
    { id: 'academy', label: 'Academy' },
    { id: 'favorites', label: `Favorites ${favoritesCount > 0 ? `(${favoritesCount})` : ''}` },
    { id: 'contact', label: 'Contact' }
  ];

  return (
    <header className="app-header">
      <div className="header-top">
        <div className="header-brand">
          <img 
            src="/images/logo.png" 
            alt="Charmis Bridal Studio Logo" 
            className="header-logo"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
          <div className="header-title-wrapper">
            <h1 className="header-title">Charmis</h1>
            <span className="header-subtitle">Bridal Studio & Salon</span>
          </div>
        </div>

        {/* Desktop Navigation Links */}
        <div className="header-nav-desktop">
          {navItems.map((item) => (
            <button
              key={item.id}
              className={`desktop-nav-link ${activeTab === item.id ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </div>

        {user ? (
          <div className="header-user">
            <div className="user-avatar-placeholder">
              {getInitials(user.name)}
            </div>
            <span className="user-name" title={user.name}>
              {user.name.split(' ')[0]}
            </span>

            <button 
              onClick={onLogout} 
              style={{ color: '#E8C5C8', display: 'flex', alignItems: 'center', marginLeft: '10px', background: 'none', border: 'none', cursor: 'pointer' }}
              title="Logout"
            >
              <LogOut size={14} />
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="header-user" style={{ background: 'rgba(212, 163, 115, 0.2)', borderColor: 'var(--primary)' }}>
              <User size={14} style={{ color: 'var(--primary)' }} />
              <span className="user-name" style={{ color: 'var(--primary)', fontWeight: 600 }}>Guest</span>
            </div>

          </div>
        )}
      </div>
    </header>
  );
}
