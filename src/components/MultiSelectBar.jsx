import React from 'react';
import { Send, Trash2 } from 'lucide-react';

export default function MultiSelectBar({ selectedItems, onSendEnquiry, onClearSelection }) {
  if (selectedItems.length === 0) return null;

  return (
    <div className="multi-select-bar-wrapper">
      <div className="multi-select-bar">
        <div className="bar-info">
          <span className="bar-count">
            {selectedItems.length} {selectedItems.length === 1 ? 'Item' : 'Items'} Selected
          </span>
          <span className="bar-desc">
            Ready to build your custom package
          </span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <button 
            onClick={onClearSelection}
            style={{ color: 'var(--accent)', padding: '6px' }}
            title="Clear all selections"
          >
            <Trash2 size={16} />
          </button>
          
          <button className="bar-action-btn" onClick={onSendEnquiry}>
            <Send size={14} />
            <span>Enquire Package</span>
          </button>
        </div>
      </div>
    </div>
  );
}
