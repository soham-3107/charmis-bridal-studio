import React from 'react';
import { Sparkles, ShoppingBag, GraduationCap, Heart, Phone } from 'lucide-react';

export default function BottomNav({ activeTab, setActiveTab, favoritesCount }) {
  const navItems = [
    { id: 'services', label: 'Services', icon: Sparkles },
    { id: 'shop', label: 'Shop', icon: ShoppingBag },
    { id: 'academy', label: 'Academy', icon: GraduationCap },
    { 
      id: 'favorites', 
      label: 'Favorites', 
      icon: Heart,
      badge: favoritesCount > 0 ? favoritesCount : null 
    },
    { id: 'contact', label: 'Contact', icon: Phone }
  ];

  return (
    <div className="bottom-nav-wrapper">
      <nav className="bottom-nav">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          
          return (
            <button
              key={item.id}
              className={`nav-item ${isActive ? 'active' : ''}`}
              onClick={() => setActiveTab(item.id)}
            >
              <div className="nav-icon-wrapper">
                <Icon size={20} strokeWidth={isActive ? 2.5 : 2} />
                {item.badge !== null && (
                  <span className="badge-count">{item.badge}</span>
                )}
              </div>
              <span className="nav-label">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
