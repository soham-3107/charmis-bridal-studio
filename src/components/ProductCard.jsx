import React from 'react';
import { Heart, Check } from 'lucide-react';

export default function ProductCard({ 
  item, 
  category, 
  isFavorite, 
  onToggleFavorite, 
  isSelected, 
  onToggleSelect, 
  onBookNow 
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
          <span className="item-price">{item.price}</span>
        </div>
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
