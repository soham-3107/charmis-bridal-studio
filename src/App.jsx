import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import BottomNav from './components/BottomNav';
import LoginModal from './components/LoginModal';
import ServiceCard from './components/ServiceCard';
import ProductCard from './components/ProductCard';
import AcademyCard from './components/AcademyCard';
import MultiSelectBar from './components/MultiSelectBar';
import AdminDashboard from './components/AdminDashboard';

import { 
  Heart, 
  MapPin, 
  Phone, 
  MessageSquare, 
  ExternalLink,
  Sparkles,
  ShoppingBag,
  GraduationCap,
  Scissors,
  Smile,
  Droplet,
  User,
  Star,
  Hand,
  Wand,
  Palette,
  HeartHandshake,
  ChevronLeft,
  ChevronRight,
  RefreshCw
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

function App() {
  // Catalog Data from Backend DB
  const [servicesData, setServicesData] = useState([]);
  const [productsData, setProductsData] = useState([]);
  const [academyData, setAcademyData] = useState([]);
  const [activeOffers, setActiveOffers] = useState([]);

  // Session management
  const [currentUser, setCurrentUser] = useState(null);
  const [authToken, setAuthToken] = useState(null);
  const [loadingSession, setLoadingSession] = useState(true);

  // App Navigation
  const [activeTab, setActiveTab] = useState('services');

  // Active selected service category
  const [activeCategory, setActiveCategory] = useState(null);

  // Favorites (Array of item IDs)
  const [favorites, setFavorites] = useState([]);

  // Selected Items for custom package builder (Array of item objects: { id, name, category, price })
  const [selectedItems, setSelectedItems] = useState([]);

  // Shop Category Filter ('All', 'Hair', 'Skin', 'Makeup')
  const [shopFilter, setShopFilter] = useState('All');

  const isAdminPath = () => {
    const path = window.location.pathname.toLowerCase().replace(/\\/g, '/');
    const hash = window.location.hash.toLowerCase();
    return path.endsWith('/admin') || path.includes('/admin/') || hash.includes('admin') || path.includes('%5cadmin');
  };

  // Toggle state to open Owner Admin Dashboard view (initialize directly from URL path or hash fallback)
  const [isAdminView, setIsAdminView] = useState(isAdminPath());

  useEffect(() => {
    // Listen for browser navigation changes (Back/Forward buttons & hash changes)
    const handleLocationChange = () => {
      setIsAdminView(isAdminPath());
    };
    window.addEventListener('popstate', handleLocationChange);
    window.addEventListener('hashchange', handleLocationChange);
    return () => {
      window.removeEventListener('popstate', handleLocationChange);
      window.removeEventListener('hashchange', handleLocationChange);
    };
  }, []);

  // Keep browser url bar path updated depending on admin console visibility state
  useEffect(() => {
    if (isAdminView) {
      if (!isAdminPath()) {
        window.history.pushState(null, '', '/admin');
      }
    } else {
      if (isAdminPath()) {
        window.history.pushState(null, '', '/');
      }
    }
  }, [isAdminView]);

  // High-value item requiring deposit before booking
  const [depositModalItem, setDepositModalItem] = useState(null);

  // Model carousel state for homepage banner
  const [currentSlide, setCurrentSlide] = useState(0);
  const bannerImages = [
    '/images/model1.jpg',
    '/images/model2.jpg',
    '/images/model3.jpg',
    '/images/model4.jpg',
    '/images/model5.jpg',
    '/images/model6.jpg',
    '/images/model7.jpg',
    '/images/model8.jpg'
  ];

  useEffect(() => {
    if (bannerImages.length === 0) return;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % bannerImages.length);
    }, 4500); // transition every 4.5 seconds
    return () => clearInterval(timer);
  }, [bannerImages.length]);

  const handleNextSlide = (e) => {
    e.stopPropagation();
    if (bannerImages.length === 0) return;
    setCurrentSlide((prev) => (prev + 1) % bannerImages.length);
  };

  const handlePrevSlide = (e) => {
    e.stopPropagation();
    if (bannerImages.length === 0) return;
    setCurrentSlide((prev) => (prev - 1 + bannerImages.length) % bannerImages.length);
  };

  // Fetch catalog lists from backend (extracted to reusable helper)
  const fetchCatalog = async () => {
    try {
      const [servicesRes, productsRes, academyRes] = await Promise.all([
        fetch(`${API_BASE}/api/services`),
        fetch(`${API_BASE}/api/products`),
        fetch(`${API_BASE}/api/academy`)
      ]);

      const [services, products, academy] = await Promise.all([
        servicesRes.ok ? servicesRes.json() : [],
        productsRes.ok ? productsRes.json() : [],
        academyRes.ok ? academyRes.json() : []
      ]);

      if (Array.isArray(services)) {
        // Sort categories: Hair Styling first, Makeup Services second (just to the right in the grid)
        const orderedServices = [];
        const hairCat = services.find(cat => cat.category === 'Hair Styling');
        const makeupCat = services.find(cat => cat.category === 'Makeup Services');
        
        if (hairCat) orderedServices.push(hairCat);
        if (makeupCat) orderedServices.push(makeupCat);
        
        services.forEach(cat => {
          if (cat.category !== 'Hair Styling' && cat.category !== 'Makeup Services') {
            orderedServices.push(cat);
          }
        });

        setServicesData(orderedServices);
      }
      if (Array.isArray(products)) setProductsData(products);
      if (Array.isArray(academy)) setAcademyData(academy);
    } catch (err) {
      console.error('Failed to load catalog from server', err);
    }
  };

  // Fetch active festive offers from public endpoint
  const fetchActiveOffers = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/offers/active`);
      if (res.ok) {
        const data = await res.json();
        setActiveOffers(data);
      }
    } catch (err) {
      console.error('Failed to load active offers from server', err);
    }
  };

  useEffect(() => {
    fetchCatalog();
    fetchActiveOffers();
  }, []);

  // Edge-case safe offer matching: selects single highest discount, no stacking
  const getBestOfferForItem = (item, categoryName) => {
    if (!activeOffers || activeOffers.length === 0 || !item || !item.price) return null;

    const rawPriceNum = parseFloat(String(item.price).replace(/[^0-9.]/g, ''));
    if (isNaN(rawPriceNum) || rawPriceNum <= 0) return null;

    let bestOffer = null;
    let maxSavings = 0;

    for (const offer of activeOffers) {
      const appliesType = offer.applies_to_type;
      const appliesVal = offer.applies_to_value;

      let matches = false;
      if (appliesType === 'all') {
        matches = true;
      } else if (appliesType === 'category') {
        const targetCat = (appliesVal || '').toLowerCase();
        if (categoryName && categoryName.toLowerCase() === targetCat) {
          matches = true;
        } else if (item.category && item.category.toLowerCase() === targetCat) {
          matches = true;
        }
      } else if (appliesType === 'item') {
        if (appliesVal && (item.id === appliesVal || item.name.toLowerCase() === appliesVal.toLowerCase())) {
          matches = true;
        }
      }

      if (matches) {
        const val = parseFloat(offer.discount_value);
        let savings = 0;
        if (offer.discount_type === 'percent') {
          savings = (rawPriceNum * val) / 100;
        } else {
          savings = Math.min(rawPriceNum, val);
        }

        if (savings > maxSavings) {
          maxSavings = savings;
          bestOffer = {
            ...offer,
            savings,
            discountedPrice: Math.max(0, Math.round(rawPriceNum - savings))
          };
        }
      }
    }

    return bestOffer;
  };

  // Load user session on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('charmis_user');
    const savedToken = localStorage.getItem('charmis_token');
    
    if (savedUser && savedToken) {
      try {
        const parsedUser = JSON.parse(savedUser);
        if (parsedUser && parsedUser.phone) {
          setCurrentUser(parsedUser);
          setAuthToken(savedToken);

          // Fetch favorites from database
          const fetchFavorites = async () => {
            try {
              const res = await fetch(`${API_BASE}/api/favorites`, {
                headers: {
                  'Authorization': `Bearer ${savedToken}`
                }
              });
              if (res.ok) {
                const list = await res.json();
                if (Array.isArray(list)) setFavorites(list);
              }
            } catch (err) {
              console.error('Failed to fetch favorites from server', err);
            }
          };
          fetchFavorites();
        } else {
          localStorage.removeItem('charmis_user');
          localStorage.removeItem('charmis_token');
        }
      } catch (parseErr) {
        localStorage.removeItem('charmis_user');
        localStorage.removeItem('charmis_token');
      }
    }
    setLoadingSession(false);
  }, []);

  const handleLogin = async (user, token) => {
    localStorage.setItem('charmis_user', JSON.stringify(user));
    localStorage.setItem('charmis_token', token);
    setCurrentUser(user);
    setAuthToken(token);
    
    // Fetch favorites for the newly logged-in user
    try {
      const res = await fetch(`${API_BASE}/api/favorites`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (res.ok) {
        const list = await res.json();
        setFavorites(list);
      }
    } catch (err) {
      console.error('Failed to fetch favorites after login', err);
      setFavorites([]);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('charmis_user');
    localStorage.removeItem('charmis_token');
    setCurrentUser(null);
    setAuthToken(null);
    setFavorites([]);
    setSelectedItems([]);
  };

  const handleToggleFavorite = async (itemId) => {
    if (!authToken) return;

    // Optimistic UI toggle
    let newFavs;
    const isFav = favorites.includes(itemId);
    if (isFav) {
      newFavs = favorites.filter(id => id !== itemId);
    } else {
      newFavs = [...favorites, itemId];
    }
    setFavorites(newFavs);

    try {
      const res = await fetch(`${API_BASE}/api/favorites/toggle`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify({ itemId })
      });
      if (!res.ok) {
        // Rollback on failure
        setFavorites(favorites);
      }
    } catch (err) {
      console.error('Failed to toggle favorite on server', err);
      setFavorites(favorites); // Rollback
    }
  };

  const handleToggleSelect = (item) => {
    const exists = selectedItems.some(sel => sel.id === item.id);
    if (exists) {
      setSelectedItems(selectedItems.filter(sel => sel.id !== item.id));
    } else {
      setSelectedItems([...selectedItems, item]);
    }
  };

  const handleClearSelection = () => {
    setSelectedItems([]);
  };

  // Dynamically load Razorpay SDK script on checkout demand
  const loadRazorpayScript = () => {
    return new Promise((resolve) => {
      if (window.Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });
  };

  // Process advance reservation deposit via Razorpay Checkout
  const handleProcessDepositPayment = async (item) => {
    setDepositModalItem(null); // Close confirmation modal
    
    const isLoaded = await loadRazorpayScript();
    if (!isLoaded) {
      alert('Razorpay payment gateway failed to load. Please verify your internet connection.');
      return;
    }

    const depositAmount = item.id === 'academy_bridal' ? 1000 : 500;
    const clientPhone = currentUser ? currentUser.phone : '9821463210';
    const clientName = currentUser ? currentUser.name : 'Guest';
    
    const options = {
      key: 'rzp_test_charmisdevkey123', // Dummy test key for sandbox checkout simulation
      amount: depositAmount * 100, // Value in paise (INR)
      currency: 'INR',
      name: 'Charmis Bridal Studio',
      description: `Reservation deposit for ${item.name}`,
      image: '/images/logo.png',
      handler: async function (response) {
        try {
          // Log payment lead in backend
          await fetch(`${API_BASE}/api/leads`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              customer_phone: clientPhone,
              item_name: item.name,
              category: 'Makeup Academy',
              price: item.price,
              payment_status: 'Paid',
              payment_id: response.razorpay_payment_id
            })
          });
          
          alert(`Payment Successful! Your deposit of ₹${depositAmount} has been logged in the database. Redirecting to WhatsApp to lock the date...`);
          
          // Open WhatsApp with confirmation message containing payment ID
          const messageText = `Hi, I'm ${clientName}. I've successfully paid the reservation deposit of ₹${depositAmount} (Payment ID: ${response.razorpay_payment_id}) for ${item.name}. Please lock my slot!`;
          const whatsappUrl = `https://wa.me/919821463210?text=${encodeURIComponent(messageText)}`;
          window.open(whatsappUrl, '_blank');
        } catch (err) {
          console.error('Failed to log paid lead to database', err);
        }
      },
      prefill: {
        name: clientName,
        contact: clientPhone
      },
      theme: {
        color: '#D4A373' // Brand gold color
      }
    };

    const rzp = new window.Razorpay(options);
    rzp.open();
  };

  // Fallback to bypass Razorpay deposit and enquire on WhatsApp directly
  const handleSkipToWhatsAppEnquiry = async (item) => {
    setDepositModalItem(null); // Close modal
    
    const clientPhone = currentUser ? currentUser.phone : '9821463210';
    const clientName = currentUser ? currentUser.name : 'Guest';
    const offer = getBestOfferForItem(item, 'Makeup Academy');
    const finalPrice = offer ? `₹${offer.discountedPrice}` : item.price;

    // Log lead with payment_status = Pending
    try {
      await fetch(`${API_BASE}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_phone: clientPhone,
          item_name: item.name,
          category: 'Makeup Academy',
          price: finalPrice,
          payment_status: 'Pending'
        })
      });
    } catch (err) {
      console.error('Failed to log booking lead to database', err);
    }

    const studioPhone = '919821463210';
    const offerNote = offer 
      ? ` — ${offer.title}: ${offer.discount_type === 'percent' ? `${offer.discount_value}%` : `₹${offer.discount_value}`} off applied.` 
      : '';
    const messageText = `Hi, I'm ${clientName}. I'd like to enquire about the ${item.name} at Charmis Bridal Studio${offerNote}`;
    const whatsappUrl = `https://wa.me/${studioPhone}?text=${encodeURIComponent(messageText)}`;
    window.open(whatsappUrl, '_blank');
  };

  // individual booking behavior with lead logging
  const handleIndividualBook = async (item, type = 'service') => {
    if (!currentUser) return;
    
    // Intercept high-value bridal and academy courses to prompt deposit checkout
    if (item.id === 'academy_bridal' || item.id === 'academy_airbrush') {
      setDepositModalItem(item);
      return;
    }

    const categoryName = item.category || (type === 'academy' ? 'Makeup Academy' : 'General');
    const offer = getBestOfferForItem(item, categoryName);
    const finalPrice = offer ? `₹${offer.discountedPrice}` : item.price;
    
    // Log standard lead to database
    try {
      await fetch(`${API_BASE}/api/leads`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_phone: currentUser.phone,
          item_name: item.name,
          category: categoryName,
          price: finalPrice
        })
      });
    } catch (err) {
      console.error('Failed to log booking lead to database', err);
    }

    const studioPhone = '919821463210';
    const actionWord = type === 'academy' ? 'enquire about' : 'book';
    const offerNote = offer 
      ? ` — ${offer.title}: ${offer.discount_type === 'percent' ? `${offer.discount_value}%` : `₹${offer.discount_value}`} off applied.` 
      : '';
    const messageText = `Hi, I'm ${currentUser.name}. I'd like to ${actionWord} ${item.name} at Charmis Bridal Studio${offerNote}`;
    
    const whatsappUrl = `https://wa.me/${studioPhone}?text=${encodeURIComponent(messageText)}`;
    window.open(whatsappUrl, '_blank');
  };

  // multi-select package enquiry behavior with lead logging
  const handleSendPackageEnquiry = async () => {
    if (!currentUser || selectedItems.length === 0) return;

    // Log all selected items as leads in database
    try {
      await Promise.all(selectedItems.map(item => {
        const offer = getBestOfferForItem(item, item.category);
        const finalPrice = offer ? `₹${offer.discountedPrice}` : item.price;
        return fetch(`${API_BASE}/api/leads`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer_phone: currentUser.phone,
            item_name: item.name,
            category: item.category,
            price: finalPrice
          })
        });
      }));
    } catch (err) {
      console.error('Failed to log package leads to database', err);
    }

    const studioPhone = '919821463210';
    const itemsText = selectedItems.map(item => {
      const offer = getBestOfferForItem(item, item.category);
      if (offer) {
        return `${item.category} (${item.name} — ${offer.title}: ${offer.discount_type === 'percent' ? `${offer.discount_value}%` : `₹${offer.discount_value}`} off)`;
      }
      return `${item.category} (${item.name})`;
    }).join(', ');
    const clientName = currentUser ? currentUser.name : 'Guest';
    const messageText = `Hi, I'm ${clientName}. I'd like to enquire about: ${itemsText}.`;

    const whatsappUrl = `https://wa.me/${studioPhone}?text=${encodeURIComponent(messageText)}`;
    window.open(whatsappUrl, '_blank');
  };

  // helper to change tabs and reset category selection
  const handleTabChange = (tabId) => {
    setActiveTab(tabId);
    setActiveCategory(null);
  };

  // helper to find item details by ID across services, shop, and academy
  const findItemById = (id) => {
    // 1. Check services
    for (const cat of servicesData) {
      const found = (cat.items || []).find(item => item.id === id);
      if (found) return { ...found, type: 'service', category: cat.category };
    }
    // 2. Check products
    for (const cat of productsData) {
      const found = (cat.items || []).find(item => item.id === id);
      if (found) return { ...found, type: 'product', category: cat.category };
    }
    // 3. Check academy
    const foundAcademy = academyData.find(item => item.id === id);
    if (foundAcademy) return { ...foundAcademy, type: 'academy', category: 'Makeup Academy' };

    return null;
  };

  if (loadingSession) {
    return (
      <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', background: 'var(--bg-creme)' }}>
        <div style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '1.1rem' }}>Loading Charmis Bridal Studio...</div>
      </div>
    );
  }

  return (
    <div className="app-container">
      {/* Simulation Login modal when no user is logged in (hidden during admin console view) */}
      {!currentUser && !isAdminView && <LoginModal onLoginSuccess={handleLogin} />}

      {/* Advance Deposit Dialog Modal */}
      {depositModalItem && (
        <div className="login-overlay" style={{ position: 'fixed', zIndex: 9999 }}>
          <div className="login-card animate-scale-in" style={{ maxWidth: '400px', textAlign: 'center' }}>
            <div className="login-logo-placeholder" style={{ backgroundColor: 'var(--primary-light)', margin: '0 auto 1rem auto' }}>
              <Sparkles size={36} style={{ color: 'var(--primary)' }} />
            </div>
            
            <h2 className="login-title" style={{ fontSize: '1.2rem', marginBottom: '0.5rem' }}>Secure Your Booking Slot</h2>
            <p className="login-desc" style={{ fontSize: '0.8rem', lineHeight: 1.4, marginBottom: '1.25rem' }}>
              You are booking a high-value class: <strong style={{ color: 'var(--dark-plum)' }}>{depositModalItem.name}</strong>. 
              Avoid booking conflicts by reserving your slot with a refundable advance deposit of <strong>₹{depositModalItem.id === 'academy_bridal' ? '1,000' : '500'}</strong>.
            </p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
              <button 
                onClick={() => handleProcessDepositPayment(depositModalItem)} 
                className="book-btn"
                style={{ width: '100%', margin: 0, padding: '0.75rem', fontWeight: 700 }}
              >
                Pay Deposit with Razorpay
              </button>
              
              <button 
                onClick={() => handleSkipToWhatsAppEnquiry(depositModalItem)} 
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-md)',
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'white',
                  color: 'var(--text-main)',
                  fontSize: '0.8rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  transition: 'var(--transition)'
                }}
                onMouseOver={(e) => e.target.style.backgroundColor = '#F8F5F2'}
                onMouseOut={(e) => e.target.style.backgroundColor = 'white'}
              >
                Skip & Enquire on WhatsApp
              </button>

              <button 
                onClick={() => setDepositModalItem(null)} 
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-muted)',
                  fontSize: '0.75rem',
                  fontWeight: 500,
                  cursor: 'pointer',
                  marginTop: '0.25rem'
                }}
              >
                Go Back
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main App Header */}
      <Header 
        user={currentUser} 
        onLogout={handleLogout} 
        activeTab={activeTab} 
        setActiveTab={handleTabChange} 
        favoritesCount={favorites.length} 
        onAdminClick={() => setIsAdminView(true)}
      />

      {/* Festive Offers Promotional Banner */}
      {activeOffers.length > 0 && (
        <div 
          className="festive-banner animate-fade-in"
          style={{
            background: 'linear-gradient(90deg, #92400E 0%, #D97706 50%, #92400E 100%)',
            color: 'white',
            padding: '0.65rem 1rem',
            textAlign: 'center',
            fontSize: '0.82rem',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '0.5rem',
            boxShadow: '0 2px 8px rgba(146, 64, 14, 0.25)',
            letterSpacing: '0.02em',
            flexWrap: 'wrap'
          }}
        >
          <Sparkles size={16} style={{ color: '#FDE68A' }} className="animate-pulse" />
          <span>
            {activeOffers[0].banner_text || 
              `${activeOffers[0].discount_value}${activeOffers[0].discount_type === 'percent' ? '%' : '₹'} off on ${activeOffers[0].applies_to_value || 'all services'}`
            }
          </span>
          <span style={{
            backgroundColor: 'rgba(255, 255, 255, 0.25)',
            padding: '0.15rem 0.55rem',
            borderRadius: '12px',
            fontSize: '0.7rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.04em'
          }}>
            {activeOffers[0].title}
          </span>
          <Sparkles size={16} style={{ color: '#FDE68A' }} className="animate-pulse" />
        </div>
      )}

      {/* Admin Dashboard overlay */}
      {isAdminView && (
        <AdminDashboard 
          onClose={() => setIsAdminView(false)} 
          onCatalogUpdated={() => {
            fetchCatalog();
            fetchActiveOffers();
          }} 
        />
      )}

      {/* Main Body Content */}
      <main className="content-body">
        
        {/* VIEW 1: SERVICES */}
        {activeTab === 'services' && (
          <div className="animate-fade-in">
            {servicesData.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 1.5rem', color: 'var(--primary)' }}>
                <RefreshCw className="animate-spin" size={32} style={{ marginBottom: '1rem', animation: 'spin 1.5s linear infinite' }} />
                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Loading salon services...</span>
              </div>
            ) : !activeCategory ? (
              <div className="services-dashboard-layout">
                {/* Aesthetic Sliding Model Banner Carousel */}
                <div className="studio-banner-carousel">
                  {/* Slides */}
                  {bannerImages.map((src, index) => (
                    <div
                      key={src}
                      className={`banner-slide ${index === currentSlide ? 'active' : ''}`}
                      style={{
                        backgroundImage: `linear-gradient(rgba(43, 30, 34, 0.25), rgba(43, 30, 34, 0.75)), url(${src})`
                      }}
                    />
                  ))}

                  {/* Text content overlay */}
                  <div className="banner-content">
                    <h2 className="banner-welcome">Charmis Studio & Salon</h2>
                    <p className="banner-text">Enhancing your beauty for your most special moments.</p>
                  </div>

                  {/* Navigation controls */}
                  <button 
                    onClick={handlePrevSlide} 
                    className="carousel-control prev"
                    aria-label="Previous Slide"
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button 
                    onClick={handleNextSlide} 
                    className="carousel-control next"
                    aria-label="Next Slide"
                  >
                    <ChevronRight size={18} />
                  </button>

                  {/* Indicator dots */}
                  <div className="carousel-indicators">
                    {bannerImages.map((_, index) => (
                      <button
                        key={index}
                        className={`indicator-dot ${index === currentSlide ? 'active' : ''}`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setCurrentSlide(index);
                        }}
                        aria-label={`Go to slide ${index + 1}`}
                      />
                    ))}
                  </div>
                </div>

                {/* Categories Grid Main Content */}
                <div className="services-main-content">
                  <div className="section-header">
                    <h2 className="section-title">Our Services</h2>
                  </div>

                  <div className="category-grid">
                    {servicesData.map((cat) => {
                      const iconMap = {
                        "Hair Styling": Scissors,
                        "Beard Grooming": Smile,
                        "Waxing": Sparkles,
                        "Hair Care": Droplet,
                        "Face Care": User,
                        "Advanced Skin & Hair Treatments": Star,
                        "Massage": HeartHandshake,
                        "Manicure & Pedicure": Hand,
                        "Threading": Wand,
                        "Hair Treatment": Sparkles,
                        "Makeup Services": Palette
                      };
                      const IconComponent = iconMap[cat.category] || Sparkles;
                      
                      return (
                        <button
                          key={cat.category}
                          className="category-card-button"
                          onClick={() => setActiveCategory(cat.category)}
                        >
                          <div className="category-card-icon-wrapper">
                            <IconComponent size={24} />
                          </div>
                          <span className="category-card-title">{cat.category}</span>
                          <span className="category-card-count">{(cat.items || []).length} services</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <>
                <div className="category-details-header">
                  <button className="back-button" onClick={() => setActiveCategory(null)}>
                    <ChevronLeft size={16} /> Back to Categories
                  </button>
                  <h2 className="section-title" style={{ margin: 0, fontSize: '1.25rem' }}>{activeCategory}</h2>
                </div>

                <div className="shop-grid animate-fade-in">
                  {(servicesData.find(cat => cat.category === activeCategory)?.items || []).map((item) => (
                    <ServiceCard
                      key={item.id}
                      item={item}
                      category={activeCategory}
                      isFavorite={favorites.includes(item.id)}
                      onToggleFavorite={() => handleToggleFavorite(item.id)}
                      isSelected={selectedItems.some(sel => sel.id === item.id)}
                      onToggleSelect={() => handleToggleSelect({ ...item, category: activeCategory })}
                      onBookNow={() => handleIndividualBook({ ...item, category: activeCategory }, 'service')}
                      offer={getBestOfferForItem(item, activeCategory)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* VIEW 2: SHOP */}
        {activeTab === 'shop' && (
          <div className="animate-fade-in">
            {productsData.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 1.5rem', color: 'var(--primary)' }}>
                <RefreshCw className="animate-spin" size={32} style={{ marginBottom: '1rem', animation: 'spin 1.5s linear infinite' }} />
                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Loading beauty products...</span>
              </div>
            ) : (
              <>
                <div className="section-header">
                  <h2 className="section-title">Shop Beauty Products</h2>
                </div>

                {/* Filter buttons */}
                <div className="shop-filter-bar">
                  {['All', 'Hair', 'Skin', 'Makeup'].map((cat) => (
                    <button
                      key={cat}
                      className={`filter-chip ${shopFilter === cat ? 'active' : ''}`}
                      onClick={() => setShopFilter(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                {/* Products grid */}
                <div className="shop-grid">
                  {productsData
                    .filter(cat => shopFilter === 'All' || cat.category === shopFilter)
                    .flatMap(cat => 
                      (cat.items || []).map(item => (
                        <ProductCard
                          key={item.id}
                          item={item}
                          category={cat.category}
                          isFavorite={favorites.includes(item.id)}
                          onToggleFavorite={() => handleToggleFavorite(item.id)}
                          isSelected={selectedItems.some(sel => sel.id === item.id)}
                          onToggleSelect={() => handleToggleSelect({ ...item, category: `Shop (${cat.category})` })}
                          onBookNow={() => handleIndividualBook({ ...item, category: cat.category, name: `Shop Product: ${item.name}` }, 'product')}
                          offer={getBestOfferForItem(item, cat.category)}
                        />
                      ))
                    )}
                </div>
              </>
            )}
          </div>
        )}

        {/* VIEW 3: MAKEUP ACADEMY */}
        {activeTab === 'academy' && (
          <div className="animate-fade-in">
            {academyData.length === 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '4rem 1.5rem', color: 'var(--primary)' }}>
                <RefreshCw className="animate-spin" size={32} style={{ marginBottom: '1rem', animation: 'spin 1.5s linear infinite' }} />
                <span style={{ fontSize: '0.9rem', fontWeight: 600 }}>Loading Academy courses...</span>
              </div>
            ) : (
              <>
                <div className="section-header">
                  <h2 className="section-title">Makeup Academy</h2>
                </div>
                
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '1.25rem', lineHeight: 1.4 }}>
                  Unlock your passion and build a rewarding career with our signature training packages certified by professional artists.
                </p>

                <div className="academy-container">
                  {academyData.map((course) => (
                    <AcademyCard
                      key={course.id}
                      item={course}
                      isFavorite={favorites.includes(course.id)}
                      onToggleFavorite={() => handleToggleFavorite(course.id)}
                      isSelected={selectedItems.some(sel => sel.id === course.id)}
                      onToggleSelect={() => handleToggleSelect({ ...course, category: 'Makeup Academy' })}
                      onEnquire={() => handleIndividualBook(course, 'academy')}
                      offer={getBestOfferForItem(course, 'Makeup Academy')}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* VIEW 4: FAVORITES */}
        {activeTab === 'favorites' && (
          <div className="animate-fade-in">
            <div className="section-header">
              <h2 className="section-title">My Favorites</h2>
            </div>

            {favorites.length === 0 ? (
              <div className="empty-state animate-scale-in">
                <div className="empty-icon-wrapper">
                  <Heart size={32} />
                </div>
                <h3 className="empty-title">Your wishlist is empty</h3>
                <p className="empty-desc">Tap the heart icon on any service, product, or package to save it here for quick reference.</p>
                <button 
                  className="empty-action-btn"
                  onClick={() => setActiveTab('services')}
                >
                  Browse Services
                </button>
              </div>
            ) : (
              <div className="shop-grid">
                {favorites.map(id => {
                  const itemInfo = findItemById(id);
                  if (!itemInfo) return null;

                  if (itemInfo.type === 'service') {
                    return (
                      <ServiceCard
                        key={itemInfo.id}
                        item={itemInfo}
                        category={itemInfo.category}
                        isFavorite={favorites.includes(itemInfo.id)}
                        onToggleFavorite={() => handleToggleFavorite(itemInfo.id)}
                        isSelected={selectedItems.some(sel => sel.id === itemInfo.id)}
                        onToggleSelect={() => handleToggleSelect({ ...itemInfo, category: itemInfo.category })}
                        onBookNow={() => handleIndividualBook({ ...itemInfo, category: itemInfo.category }, 'service')}
                        offer={getBestOfferForItem(itemInfo, itemInfo.category)}
                      />
                    );
                  } else if (itemInfo.type === 'product') {
                    return (
                      <ProductCard
                        key={itemInfo.id}
                        item={itemInfo}
                        category={itemInfo.category}
                        isFavorite={true}
                        onToggleFavorite={() => handleToggleFavorite(itemInfo.id)}
                        isSelected={selectedItems.some(sel => sel.id === itemInfo.id)}
                        onToggleSelect={() => handleToggleSelect({ ...itemInfo, category: `Shop (${itemInfo.category})` })}
                        onBookNow={() => handleIndividualBook({ ...itemInfo, category: itemInfo.category, name: `Shop Product: ${itemInfo.name}` }, 'product')}
                        offer={getBestOfferForItem(itemInfo, itemInfo.category)}
                      />
                    );
                  } else if (itemInfo.type === 'academy') {
                    return (
                      <AcademyCard
                        key={itemInfo.id}
                        item={itemInfo}
                        isFavorite={true}
                        onToggleFavorite={() => handleToggleFavorite(itemInfo.id)}
                        isSelected={selectedItems.some(sel => sel.id === itemInfo.id)}
                        onToggleSelect={() => handleToggleSelect({ ...itemInfo, category: 'Makeup Academy' })}
                        onEnquire={() => handleIndividualBook(itemInfo, 'academy')}
                        offer={getBestOfferForItem(itemInfo, 'Makeup Academy')}
                      />
                    );
                  }
                  return null;
                })}
              </div>
            )}
          </div>
        )}

        {/* VIEW 5: CONTACT US */}
        {activeTab === 'contact' && (
          <div className="animate-fade-in">
            <div className="section-header">
              <h2 className="section-title">Contact Studio</h2>
            </div>

            <div className="contact-container">
              <div className="contact-card">
                <div className="contact-info-list">
                  <div className="contact-info-item">
                    <div className="contact-icon-wrapper">
                      <MapPin size={18} />
                    </div>
                    <div className="contact-detail">
                      <span className="contact-label">Address</span>
                      <span className="contact-value" style={{ fontSize: '0.85rem' }}>
                        Shop no 1, Dev Darshan CHS, VK High School Road, Old Panvel, Mumbai.
                      </span>
                    </div>
                  </div>

                  <div className="contact-info-item">
                    <div className="contact-icon-wrapper">
                      <Phone size={18} />
                    </div>
                    <div className="contact-detail">
                      <span className="contact-label">Call Services</span>
                      <span className="contact-value">
                        +91 98214 63210 <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>(Primary)</span>
                      </span>
                      <span className="contact-value">
                        +91 97029 51772 <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>(Secondary)</span>
                      </span>
                    </div>
                  </div>
                </div>

                <div className="contact-actions">
                  <a 
                    href="https://wa.me/919821463210" 
                    target="_blank" 
                    rel="noreferrer" 
                    className="contact-btn primary"
                  >
                    <MessageSquare size={16} />
                    Chat on WhatsApp
                  </a>
                  
                  <a 
                    href="tel:+919821463210" 
                    className="contact-btn secondary"
                  >
                    <Phone size={16} />
                    Call Primary Number
                  </a>
                </div>
              </div>

              {/* Stylized Google Map Placeholder */}
              <div className="contact-card" style={{ padding: '0.75rem' }}>
                <div className="contact-map-placeholder">
                  {/* Decorative Map Pattern Background */}
                  <img 
                    src="/images/map_mockup.png" 
                    alt="Map Location in Old Panvel" 
                    className="map-img"
                    onError={(e) => {
                      // Fallback to high-quality SVG placeholder if generated map is missing
                      e.target.style.display = 'none';
                    }}
                  />
                  <div style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', background: 'rgba(43, 30, 34, 0.45)', color: 'white', padding: '1rem', textAlign: 'center' }}>
                    <MapPin size={32} style={{ color: 'var(--primary)', filter: 'drop-shadow(0 2px 4px rgba(0,0,0,0.5))' }} />
                    <span style={{ fontSize: '0.9rem', fontWeight: 600, marginTop: '4px', textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>Charmis Bridal Studio</span>
                    <span style={{ fontSize: '0.7rem', opacity: 0.9, textShadow: '0 1px 2px rgba(0,0,0,0.8)' }}>Old Panvel, Mumbai</span>
                  </div>

                  <a 
                    href="https://maps.google.com/?q=Shop+no+1,+Dev+Darshan+CHS,+VK+High+School+Road,+Old+Panvel,+Mumbai" 
                    target="_blank" 
                    rel="noreferrer" 
                    className="map-overlay-btn"
                  >
                    Directions <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* Floating Selection Bar for consolidated package enquiries */}
      <MultiSelectBar 
        selectedItems={selectedItems} 
        onSendEnquiry={handleSendPackageEnquiry} 
        onClearSelection={handleClearSelection} 
      />

      {/* Bottom Navigation */}
      <BottomNav 
        activeTab={activeTab} 
        setActiveTab={handleTabChange} 
        favoritesCount={favorites.length} 
      />
    </div>
  );
}

export default App;
