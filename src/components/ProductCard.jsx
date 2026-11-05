import React from 'react';
import { Heart, Check } from 'lucide-react';

export default function ProductCard({ 
  item, 
  category, 
  isFavorite, 
  onToggleFavorite, 
  isSelected, 
  onToggleSelect, 
  onBookNow,
  offer = null
}) {
  
  const getProductImage = (cat) => {
    const urls = {
      "Hair": "/images/shop_hair.png",
      "Skin": "/images/shop_skin.png",
      "Makeup": "/images/shop_makeup.png"
    };
    return urls[cat] || "/images/shop_skin.png";
  };

  return (
    <div className={`item-card ${isSelected ? 'selected' : ''}`}>
      {/* Checkbox Overlay */}
      <label className={`checkbox-overlay ${isSelected ? 'checked' : ''}`}>
        <input 
          type="checkbox" 
          className="checkbox-input"
          checked={isSelected}
          onChange={onToggleSelect}
        />
        {isSelected && <Check size={14} />}
      </label>

      {/* Left Column: Image */}
      <div className="card-left">
        <img 
          src={getProductImage(category)} 
          alt={item.name} 
          className="item-img"
          loading="lazy"
        />
      </div>

      {/* Middle Column: Details */}
      <div className="card-middle">
        <div className="item-title-row">
          <h4 className="item-name">{item.name}</h4>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
            {offer ? (
              <>
                <span style={{ textDecoration: 'line-through', opacity: 0.5, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {item.price}
                </span>
                <span className="item-price" style={{ color: '#B45309', fontWeight: 700 }}>
                  ₹{offer.discountedPrice.toLocaleString('en-IN')}{item.price && item.price.includes('+') ? '+' : ''}
                </span>
              </>
            ) : (
              <span className="item-price">{item.price}</span>
            )}
          </div>
        </div>
        {offer && (
          <div style={{ marginBottom: '0.25rem' }}>
            <span style={{
              display: 'inline-block',
              backgroundColor: '#FEF3C7',
              color: '#92400E',
              fontSize: '0.62rem',
              fontWeight: 700,
              padding: '0.1rem 0.4rem',
              borderRadius: '4px',
              border: '1px solid #FCD34D'
            }}>
              🎉 {offer.discount_type === 'percent' ? `${offer.discount_value}% OFF` : `₹${offer.discount_value} OFF`} • {offer.title}
            </span>
          </div>
        )}
        <p className="item-desc">{item.desc}</p>
      </div>

      {/* Right Column: Actions */}
      <div className="card-right">
        <button 
          onClick={onToggleFavorite} 
          className={`fav-btn ${isFavorite ? 'is-fav' : ''}`}
          aria-label="Add to Favorites"
        >
          <Heart size={16} fill={isFavorite ? "currentColor" : "none"} />
        </button>
        
        <button 
          className="book-btn" 
          onClick={onBookNow}
        >
          Book Now
        </button>
      </div>
    </div>
  );
}
