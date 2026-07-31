import React from 'react';
import { Heart, Check } from 'lucide-react';

export default function ServiceCard({ 
  item, 
  category, 
  isFavorite, 
  onToggleFavorite, 
  isSelected, 
  onToggleSelect, 
  onBookNow 
}) {
  
  // High-quality category representative images from Unsplash to ensure stunning visuals
  const getCategoryImage = (cat) => {
    const urls = {
      "Hair Styling": "https://images.unsplash.com/photo-1562322140-8baeececf3df?auto=format&fit=crop&w=150&q=80",
      "Beard Grooming": "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=150&q=80",
      "Waxing": "/images/waxing_procedure.png",
      "Hair Care": "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=150&q=80",
      "Face Care": "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&w=150&q=80",
      "Advanced Skin & Hair Treatments": "https://images.unsplash.com/photo-1515377905703-c4788e51af15?auto=format&fit=crop&w=150&q=80",
      "Massage": "/images/head_massage.png",
      "Manicure & Pedicure": "https://images.unsplash.com/photo-1604654894610-df63bc536371?auto=format&fit=crop&w=150&q=80",
      "Threading": "/images/eyebrow_threading.png",
      "Hair Treatment": "/images/hair_treatment.png",
      "Makeup Services": "https://images.unsplash.com/photo-1487412720507-e7ab37603c6f?auto=format&fit=crop&w=150&q=80"
    };
    return urls[cat] || "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=150&q=80";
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
          src={getCategoryImage(category)} 
          alt={item.name} 
          className="item-img"
          loading="lazy"
        />
      </div>

      {/* Middle Column: Item Details */}
      <div className="card-middle">
        <div className="item-title-row">
          <h4 className="item-name">{item.name}</h4>
          <span className="item-price">{item.price}</span>
        </div>
        <p className="item-desc">{item.desc}</p>
      </div>

      {/* Right Column: Book Button & Favorites Heart */}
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
