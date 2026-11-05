import React from 'react';
import { ChevronDown } from 'lucide-react';
import ServiceCard from './ServiceCard';

export default function CategorySection({ 
  category, 
  items, 
  favorites, 
  onToggleFavorite, 
  selectedItems, 
  onToggleSelect, 
  onBookNow, 
  isOpen, 
  onToggle 
}) {
  return (
    <div className={`category-accordion ${isOpen ? 'active' : ''}`}>
      <button className="accordion-header" onClick={onToggle}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <span>{category}</span>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontWeight: 500, fontFamily: 'var(--font-sans)', marginTop: '2px' }}>
            {(items || []).length} {(items || []).length === 1 ? 'service' : 'services'} available
          </span>
        </div>
        <ChevronDown size={18} className="accordion-icon" />
      </button>
      
      <div className="accordion-content">
        {(items || []).map((item) => (
          <ServiceCard
            key={item.id}
            item={item}
            category={category}
            isFavorite={favorites.includes(item.id)}
            onToggleFavorite={() => onToggleFavorite(item.id)}
            isSelected={selectedItems.some(sel => sel.id === item.id)}
            onToggleSelect={() => onToggleSelect({ ...item, category })}
            onBookNow={() => onBookNow({ ...item, category })}
          />
        ))}
      </div>
    </div>
  );
}
