import React from 'react';
import { Heart, Check, GraduationCap } from 'lucide-react';

export default function AcademyCard({ 
  item, 
  isFavorite, 
  onToggleFavorite, 
  isSelected, 
  onToggleSelect, 
  onEnquire,
  offer = null
}) {
  return (
    <div className={`academy-card ${isSelected ? 'selected' : ''}`}>
      {/* Checkbox overlay in top left of card */}
      <label className={`checkbox-overlay ${isSelected ? 'checked' : ''}`} style={{ top: '-8px', left: '-8px' }}>
        <input 
          type="checkbox" 
          className="checkbox-input"
          checked={isSelected}
          onChange={onToggleSelect}
        />
        {isSelected && <Check size={14} />}
      </label>

      {/* Header section */}
      <div className="academy-header">
        <div className="academy-title-wrapper">
          <h3 className="academy-name">{item.name}</h3>
          <span className="academy-duration">{item.duration}</span>
        </div>
        <div className="academy-price-wrapper" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
          {offer ? (
            <>
              <span style={{ textDecoration: 'line-through', opacity: 0.5, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {item.price}
              </span>
              <span className="academy-price" style={{ color: '#B45309', fontWeight: 700 }}>
                ₹{offer.discountedPrice.toLocaleString('en-IN')}{item.price && item.price.includes('+') ? '+' : ''}
              </span>
              <span style={{
                backgroundColor: '#FEF3C7',
                color: '#92400E',
                fontSize: '0.58rem',
                fontWeight: 700,
                padding: '0.1rem 0.35rem',
                borderRadius: '4px',
                border: '1px solid #FCD34D',
                marginTop: '0.2rem'
              }}>
                🎉 {offer.discount_type === 'percent' ? `${offer.discount_value}% OFF` : `₹${offer.discount_value} OFF`}
              </span>
            </>
          ) : (
            <span className="academy-price">{item.price}</span>
          )}
        </div>
      </div>

      {/* Description */}
      <p className="academy-desc">{item.desc}</p>

      {/* Features list */}
      <ul className="academy-features">
        {(Array.isArray(item.features) ? item.features : []).map((feature, index) => (
          <li key={index} className="academy-feature-item">
            <Check size={12} className="academy-feature-icon" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      {/* Footer/Actions */}
      <div className="academy-actions">
        {/* Heart icon for favorite */}
        <button 
          onClick={onToggleFavorite} 
          className={`fav-btn ${isFavorite ? 'is-fav' : ''}`}
          aria-label="Add to Favorites"
        >
          <Heart size={18} fill={isFavorite ? "currentColor" : "none"} />
        </button>

        {/* Enquire button */}
        <button 
          className="academy-enquire-btn"
          onClick={onEnquire}
        >
          <GraduationCap size={16} />
          Enquire Now
        </button>
      </div>
    </div>
  );
}
