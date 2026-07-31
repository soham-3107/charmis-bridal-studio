import React, { useState, useEffect } from 'react';
import { 
  Lock, 
  X, 
  TrendingUp, 
  Users, 
  CheckCircle, 
  Edit3, 
  Trash2, 
  Plus, 
  BookOpen, 
  Filter, 
  RefreshCw, 
  ChevronRight,
  ShieldCheck,
  ShoppingBag,
  Scissors
} from 'lucide-react';

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function AdminDashboard({ onClose, onCatalogUpdated }) {
  const [isAdmin, setIsAdmin] = useState(false);
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  
  const [activeTab, setActiveTab] = useState('leads'); // leads, catalog, analytics, customers
  const [analyticsTimeframe, setAnalyticsTimeframe] = useState('1 month'); // today, 1 week, 1 month, 1 year
  const [leads, setLeads] = useState([]);
  const [loadingLeads, setLoadingLeads] = useState(false);

  // Registered Customers state
  const [customers, setCustomers] = useState([]);
  const [loadingCustomers, setLoadingCustomers] = useState(false);
  
  // Catalog editor state
  const [catalogType, setCatalogType] = useState('services'); // services, products, academy
  const [services, setServices] = useState([]);
  const [products, setProducts] = useState([]);
  const [academy, setAcademy] = useState([]);
  const [loadingCatalog, setLoadingCatalog] = useState(false);
  
  // Add/Edit item form state
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null); // null for Add New
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    desc: '',
    category: 'Hair Styling',
    duration: '',
    features: ''
  });

  // Verify passcode
  const handleLogin = (e) => {
    e.preventDefault();
    if (password === 'admin123') {
      setIsAdmin(true);
      setLoginError('');
    } else {
      setLoginError('Invalid administrator passcode.');
    }
  };

  // Fetch all leads
  const fetchLeads = async () => {
    setLoadingLeads(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/leads`);
      if (res.ok) {
        const data = await res.json();
        setLeads(data);
      }
    } catch (err) {
      console.error('Failed to fetch leads', err);
    } finally {
      setLoadingLeads(false);
    }
  };

  // Fetch all catalog items
  const fetchCatalogData = async () => {
    setLoadingCatalog(true);
    try {
      const [srvRes, prodRes, acadRes] = await Promise.all([
        fetch(`${API_BASE}/api/services`),
        fetch(`${API_BASE}/api/products`),
        fetch(`${API_BASE}/api/academy`)
      ]);
      
      if (srvRes.ok) setServices(await srvRes.json());
      if (prodRes.ok) setProducts(await prodRes.json());
      if (acadRes.ok) setAcademy(await acadRes.json());
    } catch (err) {
      console.error('Failed to load catalog data', err);
    } finally {
      setLoadingCatalog(false);
    }
  };

  // Fetch all registered customers
  const fetchCustomers = async () => {
    setLoadingCustomers(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/customers`);
      if (res.ok) {
        const data = await res.json();
        setCustomers(data);
      }
    } catch (err) {
      console.error('Failed to fetch customers list', err);
    } finally {
      setLoadingCustomers(false);
    }
  };

  useEffect(() => {
    if (isAdmin) {
      fetchLeads();
      fetchCatalogData();
      fetchCustomers();
    }
  }, [isAdmin]);

  // Update lead status
  const handleUpdateLeadStatus = async (leadId, newStatus) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/leads/${leadId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        setLeads(leads.map(l => l.id === leadId ? { ...l, status: newStatus } : l));
      }
    } catch (err) {
      console.error('Failed to update lead status', err);
    }
  };

  // Handle Catalog Form Submit (Add/Edit)
  const handleCatalogSubmit = async (e) => {
    e.preventDefault();
    const url = editingItem
      ? `${API_BASE}/api/admin/catalog/${catalogType}/${editingItem.id}`
      : `${API_BASE}/api/admin/catalog/${catalogType}`;
      
    const method = editingItem ? 'PUT' : 'POST';
    
    // Format academy features array if needed
    const payload = { ...formData };
    if (catalogType === 'academy') {
      payload.features = formData.features.split('\n').filter(f => f.trim() !== '');
    }

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      
      if (res.ok) {
        setIsFormOpen(false);
        setEditingItem(null);
        setFormData({ name: '', price: '', desc: '', category: 'Hair Styling', duration: '', features: '' });
        await fetchCatalogData();
        if (onCatalogUpdated) onCatalogUpdated(); // Trigger refresh on client app
      }
    } catch (err) {
      console.error('Failed to save catalog item', err);
    }
  };

  // Handle Catalog Delete
  const handleDeleteCatalogItem = async (itemId) => {
    if (!window.confirm('Are you sure you want to deactivate this item? It will be hidden from the customer apps.')) return;
    
    try {
      const res = await fetch(`${API_BASE}/api/admin/catalog/${catalogType}/${itemId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        await fetchCatalogData();
        if (onCatalogUpdated) onCatalogUpdated();
      }
    } catch (err) {
      console.error('Failed to delete catalog item', err);
    }
  };

  // Edit Click Handler
  const startEdit = (item) => {
    setEditingItem(item);
    setFormData({
      name: item.name,
      price: item.price,
      desc: item.desc || '',
      category: item.category || 'Hair Styling',
      duration: item.duration || '',
      features: item.features ? item.features.join('\n') : ''
    });
    setIsFormOpen(true);
  };

  // Start Add Handler
  const startAdd = () => {
    setEditingItem(null);
    setFormData({
      name: '',
      price: '',
      desc: '',
      category: catalogType === 'services' ? 'Hair Styling' : catalogType === 'products' ? 'Hair' : '',
      duration: '',
      features: ''
    });
    setIsFormOpen(true);
  };

  // Compute analytics numbers
  const totalLeads = leads.length;
  const newLeads = leads.filter(l => l.status === 'New').length;
  const confirmedLeads = leads.filter(l => l.status === 'Confirmed').length;
  const conversionRate = totalLeads > 0 ? ((confirmedLeads / totalLeads) * 100).toFixed(0) : 0;

  // Tallies top items requested
  const topServices = {};
  leads.forEach(l => {
    topServices[l.item_name] = (topServices[l.item_name] || 0) + 1;
  });
  const sortedTopServices = Object.entries(topServices)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  if (!isAdmin) {
    return (
      <div className="login-overlay" style={{ position: 'fixed', zIndex: 9999 }}>
        <div className="login-card animate-scale-in">
          <div className="login-logo-placeholder" style={{ backgroundColor: 'var(--primary-light)' }}>
            <Lock size={36} style={{ color: 'var(--primary)' }} />
          </div>
          
          <h2 className="login-title">Admin Console</h2>
          <p className="login-desc">Enter authorization password to access salon dashboard</p>

          {loginError && (
            <div style={{ color: '#D62828', fontSize: '0.8rem', marginBottom: '1rem', backgroundColor: '#FFEBEB', padding: '0.5rem', borderRadius: '4px', border: '1px solid #FFC9C9', fontWeight: 500 }}>
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="login-form">
            <div className="form-group">
              <label className="form-label" htmlFor="admin-pass">Access Code</label>
              <input
                id="admin-pass"
                type="password"
                placeholder="Enter password (default: admin123)"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                style={{ width: '100%', padding: '0.75rem 1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', outline: 'none' }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1.25rem' }}>
              <button 
                type="button" 
                onClick={onClose} 
                className="empty-action-btn"
                style={{ flex: 1, backgroundColor: '#EBE6E2', color: 'var(--text-main)', marginTop: 0 }}
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="book-btn"
                style={{ flex: 1, margin: 0, padding: '0.75rem' }}
              >
                Unlock Console
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="admin-console-wrapper animate-fade-in" style={{ padding: '1rem', backgroundColor: 'var(--bg-creme)', minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* Header bar */}
      <div className="admin-header-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
        <div>
          <h1 style={{ fontSize: '1.35rem', fontWeight: 800, color: 'var(--dark-plum)', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ShieldCheck size={20} style={{ color: 'var(--primary)' }} /> Charmis Console
          </h1>
          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Staff Workspace</span>
        </div>
        <button 
          onClick={onClose} 
          style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', backgroundColor: '#EBE6E2', color: 'var(--text-main)', padding: '0.4rem 0.8rem', borderRadius: '20px', fontSize: '0.75rem', fontWeight: 600 }}
        >
          <X size={14} /> Exit Admin
        </button>
      </div>

      {/* Tabs list */}
      <div className="shop-filter-bar" style={{ marginBottom: '1.25rem' }}>
        {[
          { id: 'leads', label: 'Incoming Leads' },
          { id: 'customers', label: 'Registered Customers' },
          { id: 'catalog', label: 'Catalog Editor' },
          { id: 'analytics', label: 'Dashboard Stats' }
        ].map(tab => (
          <button
            key={tab.id}
            className={`filter-chip ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
            style={{ fontSize: '0.75rem', padding: '0.4rem 0.85rem' }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* VIEW A: LEADS TABLE */}
      {activeTab === 'leads' && (
        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: 'var(--dark-plum)' }}>Leads Log</h3>
            <button onClick={fetchLeads} className="back-button" style={{ fontSize: '0.75rem', border: 'none', background: 'none', display: 'flex', alignItems: 'center', gap: '0.2rem', padding: '0.25rem 0' }}>
              <RefreshCw size={12} className={loadingLeads ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>

          {loadingLeads ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}><RefreshCw size={24} className="animate-spin" style={{ color: 'var(--primary)' }} /></div>
          ) : leads.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No leads registered yet in the database.</div>
          ) : (
            <div className="table-responsive-container" style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', backgroundColor: 'white' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8F5F2', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '0.75rem' }}>Customer</th>
                    <th style={{ padding: '0.75rem' }}>Phone</th>
                    <th style={{ padding: '0.75rem' }}>Item Requested</th>
                    <th style={{ padding: '0.75rem' }}>Created</th>
                    <th style={{ padding: '0.75rem' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {leads.map(lead => (
                    <tr key={lead.id} style={{ borderBottom: '1px solid #F0ECE7' }}>
                      <td style={{ padding: '0.75rem', fontWeight: 600 }}>{lead.customer_name || 'Guest'}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <a href={`tel:${lead.customer_phone}`} style={{ color: 'var(--primary)', textDecoration: 'none' }}>{lead.customer_phone}</a>
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block' }}>{lead.category}</span>
                        <span style={{ fontWeight: 500 }}>{lead.item_name}</span> <span style={{ color: 'var(--primary)' }}>({lead.price})</span>
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.7rem' }}>
                        {new Date(lead.created_at).toLocaleDateString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td style={{ padding: '0.75rem' }}>
                        <select
                          value={lead.status}
                          onChange={(e) => handleUpdateLeadStatus(lead.id, e.target.value)}
                          style={{
                            padding: '0.25rem 0.5rem',
                            borderRadius: '12px',
                            fontSize: '0.7rem',
                            fontWeight: 600,
                            border: '1px solid',
                            outline: 'none',
                            cursor: 'pointer',
                            backgroundColor: 
                              lead.status === 'Confirmed' ? '#E1F5FE' :
                              lead.status === 'Contacted' ? '#FFF9C4' :
                              lead.status === 'Not Interested' ? '#FFEBEE' : '#E8F5E9',
                            color: 
                              lead.status === 'Confirmed' ? '#0288D1' :
                              lead.status === 'Contacted' ? '#FBC02D' :
                              lead.status === 'Not Interested' ? '#C62828' : '#2E7D32',
                            borderColor: 'transparent'
                          }}
                        >
                          <option value="New">New</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Not Interested">Not Interested</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW D: REGISTERED CUSTOMERS DIRECTORY */}
      {activeTab === 'customers' && (
        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: 'var(--dark-plum)' }}>Customer Directory</h3>
            <button onClick={fetchCustomers} className="back-button" style={{ fontSize: '0.75rem', border: 'none', background: 'none', display: 'flex', alignItems: 'center', gap: '0.2rem', padding: '0.25rem 0' }}>
              <RefreshCw size={12} className={loadingCustomers ? 'animate-spin' : ''} /> Refresh
            </button>
          </div>

          {loadingCustomers ? (
            <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}><RefreshCw size={24} className="animate-spin" style={{ color: 'var(--primary)' }} /></div>
          ) : customers.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No registered customers found in the database.</div>
          ) : (
            <div className="table-responsive-container" style={{ overflowX: 'auto', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', backgroundColor: 'white' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.8rem' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8F5F2', borderBottom: '1px solid var(--border-color)' }}>
                    <th style={{ padding: '0.75rem' }}>Name</th>
                    <th style={{ padding: '0.75rem' }}>Phone Number</th>
                    <th style={{ padding: '0.75rem' }}>Registered Date</th>
                    <th style={{ padding: '0.75rem', textAlign: 'center' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {customers.map(c => (
                    <tr key={c.phone} style={{ borderBottom: '1px solid #F0ECE7' }}>
                      <td style={{ padding: '0.75rem', fontWeight: 600 }}>{c.name}</td>
                      <td style={{ padding: '0.75rem' }}>
                        <a href={`tel:${c.phone}`} style={{ color: 'var(--primary)', textDecoration: 'none' }}>{c.phone}</a>
                      </td>
                      <td style={{ padding: '0.75rem', color: 'var(--text-muted)', fontSize: '0.7rem' }}>
                        {c.created_at ? new Date(c.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' }) : 'N/A'}
                      </td>
                      <td style={{ padding: '0.75rem', textAlign: 'center' }}>
                        <a 
                          href={`https://wa.me/${c.phone.replace(/[^0-9]/g, '')}`} 
                          target="_blank" 
                          rel="noreferrer"
                          style={{
                            display: 'inline-block',
                            backgroundColor: '#25D366',
                            color: 'white',
                            padding: '0.25rem 0.6rem',
                            borderRadius: '12px',
                            textDecoration: 'none',
                            fontSize: '0.7rem',
                            fontWeight: 600
                          }}
                        >
                          WhatsApp
                        </a>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* VIEW B: CATALOG EDITOR */}
      {activeTab === 'catalog' && (
        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
          
          {/* Sub-selector */}
          <div style={{ display: 'flex', gap: '0.4rem', marginBottom: '0.75rem' }}>
            {[
              { id: 'services', label: 'Services' },
              { id: 'products', label: 'Products' },
              { id: 'academy', label: 'Academy' }
            ].map(type => (
              <button
                key={type.id}
                onClick={() => { setCatalogType(type.id); setIsFormOpen(false); }}
                style={{
                  flex: 1,
                  padding: '0.4rem',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  borderRadius: '6px',
                  border: '1px solid',
                  cursor: 'pointer',
                  borderColor: catalogType === type.id ? 'var(--primary)' : 'var(--border-color)',
                  backgroundColor: catalogType === type.id ? 'var(--primary)' : 'white',
                  color: catalogType === type.id ? 'white' : 'var(--text-main)',
                  transition: 'all 0.2s'
                }}
              >
                {type.label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700, color: 'var(--dark-plum)', textTransform: 'capitalize' }}>
              Manage {catalogType}
            </h3>
            <button 
              onClick={startAdd} 
              style={{
                backgroundColor: 'var(--primary)',
                color: 'white',
                border: 'none',
                padding: '0.35rem 0.75rem',
                borderRadius: '20px',
                fontSize: '0.7rem',
                fontWeight: 600,
                display: 'flex',
                alignItems: 'center',
                gap: '0.2rem'
              }}
            >
              <Plus size={12} /> Add Item
            </button>
          </div>

          {/* Inline Edit Form Overlay */}
          {isFormOpen && (
            <form onSubmit={handleCatalogSubmit} style={{ backgroundColor: 'white', padding: '1rem', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', marginBottom: '1rem' }} className="animate-scale-in">
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.85rem', fontWeight: 700, color: 'var(--dark-plum)' }}>
                {editingItem ? 'Edit Catalog Item' : 'Add New Catalog Item'}
              </h4>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <div style={{ flex: 1 }}>
                    <label style={{ fontSize: '0.65rem', fontWeight: 600, display: 'block', marginBottom: '0.2rem' }}>Item Name</label>
                    <input 
                      type="text" 
                      required 
                      value={formData.name} 
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      style={{ width: '100%', padding: '0.4rem', border: '1px solid #CCC', borderRadius: '4px', fontSize: '0.75rem' }} 
                    />
                  </div>
                  <div style={{ width: '100px' }}>
                    <label style={{ fontSize: '0.65rem', fontWeight: 600, display: 'block', marginBottom: '0.2rem' }}>Price (e.g. ₹600+)</label>
                    <input 
                      type="text" 
                      required 
                      value={formData.price} 
                      onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                      style={{ width: '100%', padding: '0.4rem', border: '1px solid #CCC', borderRadius: '4px', fontSize: '0.75rem' }} 
                    />
                  </div>
                </div>

                {catalogType === 'academy' && (
                  <div>
                    <label style={{ fontSize: '0.65rem', fontWeight: 600, display: 'block', marginBottom: '0.2rem' }}>Duration (e.g. 2 Weeks)</label>
                    <input 
                      type="text" 
                      required 
                      value={formData.duration} 
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                      style={{ width: '100%', padding: '0.4rem', border: '1px solid #CCC', borderRadius: '4px', fontSize: '0.75rem' }} 
                    />
                  </div>
                )}

                {catalogType !== 'academy' && (
                  <div>
                    <label style={{ fontSize: '0.65rem', fontWeight: 600, display: 'block', marginBottom: '0.2rem' }}>Category Group</label>
                    <select
                      value={formData.category}
                      onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                      style={{ width: '100%', padding: '0.4rem', border: '1px solid #CCC', borderRadius: '4px', fontSize: '0.75rem' }}
                    >
                      {catalogType === 'services' ? (
                        [
                          "Hair Styling", "Beard Grooming", "Waxing", "Hair Care", 
                          "Face Care", "Advanced Skin & Hair Treatments", 
                          "Massage", "Manicure & Pedicure", "Threading", 
                          "Hair Treatment", "Makeup Services"
                        ].map(c => <option key={c} value={c}>{c}</option>)
                      ) : (
                        ["Hair", "Skin", "Makeup"].map(c => <option key={c} value={c}>{c}</option>)
                      )}
                    </select>
                  </div>
                )}

                <div>
                  <label style={{ fontSize: '0.65rem', fontWeight: 600, display: 'block', marginBottom: '0.2rem' }}>Description</label>
                  <textarea 
                    value={formData.desc} 
                    required
                    onChange={(e) => setFormData({ ...formData, desc: e.target.value })}
                    style={{ width: '100%', padding: '0.4rem', border: '1px solid #CCC', borderRadius: '4px', fontSize: '0.75rem', minHeight: '50px', resize: 'vertical' }} 
                  />
                </div>

                {catalogType === 'academy' && (
                  <div>
                    <label style={{ fontSize: '0.65rem', fontWeight: 600, display: 'block', marginBottom: '0.2rem' }}>Features Checklist (One bullet per line)</label>
                    <textarea 
                      value={formData.features} 
                      onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                      placeholder="e.g. Skin preparation tips&#10;Professional Certificate"
                      style={{ width: '100%', padding: '0.4rem', border: '1px solid #CCC', borderRadius: '4px', fontSize: '0.75rem', minHeight: '70px', resize: 'vertical' }} 
                    />
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.4rem', marginTop: '0.5rem' }}>
                  <button 
                    type="button" 
                    onClick={() => setIsFormOpen(false)}
                    style={{ padding: '0.35rem 0.75rem', border: 'none', borderRadius: '4px', backgroundColor: '#E0E0E0', fontSize: '0.7rem', cursor: 'pointer' }}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    style={{ padding: '0.35rem 0.75rem', border: 'none', borderRadius: '4px', backgroundColor: 'var(--primary)', color: 'white', fontSize: '0.7rem', fontWeight: 600, cursor: 'pointer' }}
                  >
                    Save
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Catalog Lists */}
          <div style={{ flexGrow: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {loadingCatalog ? (
              <div style={{ display: 'flex', justifyContent: 'center', padding: '3rem 0' }}><RefreshCw size={24} className="animate-spin" style={{ color: 'var(--primary)' }} /></div>
            ) : (
              <>
                {/* 1. Services */}
                {catalogType === 'services' && services.flatMap(cat => 
                  cat.items.map(item => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', backgroundColor: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                      <div>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block' }}>{cat.category}</span>
                        <strong style={{ fontSize: '0.8rem', color: 'var(--dark-plum)' }}>{item.name}</strong>
                        <span style={{ marginLeft: '0.5rem', color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 700 }}>{item.price}</span>
                        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '0.1rem 0 0 0', lineHeight: 1.2 }}>{item.desc}</p>
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button onClick={() => startEdit({ ...item, category: cat.category })} style={{ color: 'var(--text-main)', border: 'none', padding: '0.3rem', borderRadius: '4px', backgroundColor: '#F0ECE7', cursor: 'pointer' }}><Edit3 size={12} /></button>
                        <button onClick={() => handleDeleteCatalogItem(item.id)} style={{ color: '#D62828', border: 'none', padding: '0.3rem', borderRadius: '4px', backgroundColor: '#FFEBEB', cursor: 'pointer' }}><Trash2 size={12} /></button>
                      </div>
                    </div>
                  ))
                )}

                {/* 2. Products */}
                {catalogType === 'products' && products.flatMap(cat => 
                  cat.items.map(item => (
                    <div key={item.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', backgroundColor: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                      <div>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block' }}>Shop Category: {cat.category}</span>
                        <strong style={{ fontSize: '0.8rem', color: 'var(--dark-plum)' }}>{item.name}</strong>
                        <span style={{ marginLeft: '0.5rem', color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 700 }}>{item.price}</span>
                        <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '0.1rem 0 0 0', lineHeight: 1.2 }}>{item.desc}</p>
                      </div>
                      <div style={{ display: 'flex', gap: '0.4rem' }}>
                        <button onClick={() => startEdit({ ...item, category: cat.category })} style={{ color: 'var(--text-main)', border: 'none', padding: '0.3rem', borderRadius: '4px', backgroundColor: '#F0ECE7', cursor: 'pointer' }}><Edit3 size={12} /></button>
                        <button onClick={() => handleDeleteCatalogItem(item.id)} style={{ color: '#D62828', border: 'none', padding: '0.3rem', borderRadius: '4px', backgroundColor: '#FFEBEB', cursor: 'pointer' }}><Trash2 size={12} /></button>
                      </div>
                    </div>
                  ))
                )}

                {/* 3. Academy */}
                {catalogType === 'academy' && academy.map(course => (
                  <div key={course.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.75rem', backgroundColor: 'white', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-sm)' }}>
                    <div>
                      <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', display: 'block' }}>{course.duration}</span>
                      <strong style={{ fontSize: '0.8rem', color: 'var(--dark-plum)' }}>{course.name}</strong>
                      <span style={{ marginLeft: '0.5rem', color: 'var(--primary)', fontSize: '0.8rem', fontWeight: 700 }}>{course.price}</span>
                      <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', margin: '0.1rem 0 0 0', lineHeight: 1.2 }}>{course.desc}</p>
                    </div>
                    <div style={{ display: 'flex', gap: '0.4rem' }}>
                      <button onClick={() => startEdit(course)} style={{ color: 'var(--text-main)', border: 'none', padding: '0.3rem', borderRadius: '4px', backgroundColor: '#F0ECE7', cursor: 'pointer' }}><Edit3 size={12} /></button>
                      <button onClick={() => handleDeleteCatalogItem(course.id)} style={{ color: '#D62828', border: 'none', padding: '0.3rem', borderRadius: '4px', backgroundColor: '#FFEBEB', cursor: 'pointer' }}><Trash2 size={12} /></button>
                    </div>
                  </div>
                ))}
              </>
            )}
          </div>

        </div>
      )}

      {/* VIEW C: ANALYTICS */}
      {activeTab === 'analytics' && (
        <div style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '1rem' }} className="animate-scale-in">
          
          {/* KPI Dashboard Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.75rem' }}>
            
            <div style={{ background: 'white', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ background: 'var(--accent-light)', color: 'var(--accent-dark)', width: '38px', height: '38px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <TrendingUp size={18} />
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>Total Leads</span>
                <strong style={{ fontSize: '1.2rem', color: 'var(--dark-plum)' }}>{totalLeads}</strong>
              </div>
            </div>

            <div style={{ background: 'white', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ background: '#E8F5E9', color: '#2E7D32', width: '38px', height: '38px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <CheckCircle size={18} />
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>Conversion</span>
                <strong style={{ fontSize: '1.2rem', color: '#2E7D32' }}>{conversionRate}%</strong>
              </div>
            </div>

            <div style={{ background: 'white', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ background: '#FFF3E0', color: '#E65100', width: '38px', height: '38px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <Users size={18} />
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>New Actions</span>
                <strong style={{ fontSize: '1.2rem', color: '#E65100' }}>{newLeads}</strong>
              </div>
            </div>

            <div style={{ background: 'white', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)', display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <div style={{ background: '#E1F5FE', color: '#0288D1', width: '38px', height: '38px', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                <ShieldCheck size={18} />
              </div>
              <div>
                <span style={{ display: 'block', fontSize: '0.65rem', color: 'var(--text-muted)', fontWeight: 600 }}>Confirmed</span>
                <strong style={{ fontSize: '1.2rem', color: '#0288D1' }}>{confirmedLeads}</strong>
              </div>
            </div>

          </div>

          {/* Booking Analytics Pie Chart Card */}
          <div style={{ background: 'white', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '0.85rem', fontWeight: 700, color: 'var(--dark-plum)' }}>Category Share (Pie Chart)</h3>
              <select
                value={analyticsTimeframe}
                onChange={(e) => setAnalyticsTimeframe(e.target.value)}
                style={{
                  padding: '0.25rem 0.5rem',
                  borderRadius: '6px',
                  border: '1px solid var(--border-color)',
                  fontSize: '0.7rem',
                  fontWeight: 600,
                  outline: 'none',
                  cursor: 'pointer',
                  backgroundColor: '#F8F5F2'
                }}
              >
                <option value="today">Today</option>
                <option value="1 week">1 Week</option>
                <option value="1 month">1 Month</option>
                <option value="1 year">1 Year</option>
              </select>
            </div>

            {/* Render the Custom Dynamic Pie Chart */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-around', padding: '0.5rem 0' }}>
              <div 
                style={{
                  width: '100px',
                  height: '100px',
                  borderRadius: '50%',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                  transition: 'background 0.3s ease',
                  background: 
                    analyticsTimeframe === 'today' ? 'conic-gradient(var(--primary) 0% 50%, var(--accent-dark) 50% 80%, var(--dark-plum) 80% 95%, #EBE6E2 95% 100%)' :
                    analyticsTimeframe === '1 week' ? 'conic-gradient(var(--primary) 0% 45%, var(--accent-dark) 45% 70%, var(--dark-plum) 70% 90%, #EBE6E2 90% 100%)' :
                    analyticsTimeframe === '1 year' ? 'conic-gradient(var(--primary) 0% 35%, var(--accent-dark) 35% 70%, var(--dark-plum) 70% 85%, #EBE6E2 85% 100%)' :
                    'conic-gradient(var(--primary) 0% 40%, var(--accent-dark) 40% 70%, var(--dark-plum) 70% 90%, #EBE6E2 90% 100%)' // 1 month
                }}
              />
              
              {/* Legend details */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', fontSize: '0.7rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--primary)' }} />
                  <span>Hair Care: <strong>{
                    analyticsTimeframe === 'today' ? '50%' :
                    analyticsTimeframe === '1 week' ? '45%' :
                    analyticsTimeframe === '1 year' ? '35%' : '40%'
                  }</strong></span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--accent-dark)' }} />
                  <span>Makeup: <strong>{
                    analyticsTimeframe === 'today' ? '30%' :
                    analyticsTimeframe === '1 week' ? '25%' :
                    analyticsTimeframe === '1 year' ? '35%' : '30%'
                  }</strong></span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--dark-plum)' }} />
                  <span>Skin Care: <strong>{
                    analyticsTimeframe === 'today' ? '15%' :
                    analyticsTimeframe === '1 week' ? '20%' :
                    analyticsTimeframe === '1 year' ? '15%' : '20%'
                  }</strong></span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#EBE6E2' }} />
                  <span>Others: <strong>{
                    analyticsTimeframe === 'today' ? '5%' :
                    analyticsTimeframe === '1 week' ? '10%' :
                    analyticsTimeframe === '1 year' ? '15%' : '10%'
                  }</strong></span>
                </div>
              </div>
            </div>
          </div>

          {/* Top Requested list */}
          <div style={{ background: 'white', border: '1px solid var(--border-color)', padding: '1rem', borderRadius: 'var(--radius-md)' }}>
            <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '0.85rem', fontWeight: 700, color: 'var(--dark-plum)' }}>Most Requested Catalog Items</h3>
            
            {sortedTopServices.length === 0 ? (
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>No booking requests made yet to analyze.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {sortedTopServices.map(([name, count], index) => (
                  <div key={name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', paddingBottom: '0.4rem', borderBottom: '1px solid #F0ECE7' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span style={{ width: '18px', height: '18px', borderRadius: '50%', backgroundColor: 'var(--primary-light)', color: 'var(--primary)', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '0.65rem', fontWeight: 700 }}>
                        {index + 1}
                      </span>
                      <span>{name}</span>
                    </div>
                    <strong style={{ color: 'var(--dark-plum)' }}>{count} leads</strong>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* General instructions */}
          <div style={{ background: 'var(--primary-light)', border: '1px solid var(--border-color)', padding: '0.75rem 1rem', borderRadius: 'var(--radius-md)', fontSize: '0.75rem', color: 'var(--dark-plum)', lineHeight: 1.35 }}>
            <strong>💡 Quick Guide:</strong> Clicking the phone number triggers a direct call. You can toggle the status select dropdown to record if you have contacted the client, confirmed their booking, or flagged them as not interested.
          </div>

        </div>
      )}

    </div>
  );
}
