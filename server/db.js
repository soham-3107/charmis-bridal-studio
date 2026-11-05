import pg from 'pg';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { initialServices, initialProducts, initialAcademy } from './seed-data.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const { Pool } = pg;

// In-Memory Database Fallback for local development if PostgreSQL credentials are empty
const mockDb = {
  customers: [],
  leads: [],
  favorites: [],
  services: [...initialServices],
  products: [...initialProducts],
  academy: [...initialAcademy],
  otps: [],
  offers: []
};

let pool = null;
let useMock = false;

// Attempt database connection if DATABASE_URL is configured
if (process.env.DATABASE_URL) {
  try {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: {
        rejectUnauthorized: false // Required for Supabase in some server environments
      }
    });
    console.log('Initializing PostgreSQL Pool...');
  } catch (err) {
    console.error('Failed to create PostgreSQL Pool. Reverting to Mock DB.', err);
    useMock = true;
  }
} else {
  console.warn('DATABASE_URL is not defined in environment. Running in Mock DB mode.');
  useMock = true;
}

// Database Seeding Routine for PostgreSQL
export async function initializeDatabase() {
  if (useMock) {
    console.log('Mock DB initialized with pre-seeded salon catalog items.');
    return;
  }

  try {
    const client = await pool.connect();
    console.log('Connected to PostgreSQL. Running schema initialization...');

    // Read schema.sql
    const schemaPath = path.join(__dirname, 'schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    
    // Execute schema queries
    await client.query(schemaSql);
    console.log('Schema tables verified/created successfully.');

    // Seed Services if empty
    const servicesCountRes = await client.query('SELECT COUNT(*) FROM services');
    if (parseInt(servicesCountRes.rows[0].count) === 0) {
      console.log('Seeding initial services to PostgreSQL...');
      for (const service of initialServices) {
        await client.query(
          'INSERT INTO services (id, name, price, "desc", category) VALUES ($1, $2, $3, $4, $5)',
          [service.id, service.name, service.price, service.desc, service.category]
        );
      }
      console.log(`Seeded ${initialServices.length} services.`);
    }

    // Seed Products if empty
    const productsCountRes = await client.query('SELECT COUNT(*) FROM products');
    if (parseInt(productsCountRes.rows[0].count) === 0) {
      console.log('Seeding initial products to PostgreSQL...');
      for (const prod of initialProducts) {
        await client.query(
          'INSERT INTO products (id, name, price, "desc", category) VALUES ($1, $2, $3, $4, $5)',
          [prod.id, prod.name, prod.price, prod.desc, prod.category]
        );
      }
      console.log(`Seeded ${initialProducts.length} products.`);
    }

    // Seed Academy if empty
    const academyCountRes = await client.query('SELECT COUNT(*) FROM academy');
    if (parseInt(academyCountRes.rows[0].count) === 0) {
      console.log('Seeding initial academy packages to PostgreSQL...');
      for (const course of initialAcademy) {
        await client.query(
          'INSERT INTO academy (id, name, price, duration, "desc", features) VALUES ($1, $2, $3, $4, $5, $6)',
          [course.id, course.name, course.price, course.duration, course.desc, course.features]
        );
      }
      console.log(`Seeded ${initialAcademy.length} academy packages.`);
    }

    client.release();
    console.log('PostgreSQL database check and seeding completed successfully!');
  } catch (err) {
    console.error('Error during PostgreSQL initialization/seeding. Reverting to Mock DB.', err);
    useMock = true;
  }
}

// Unified Query Handler (routes to PostgreSQL or handles in-memory mock queries)
export async function query(text, params) {
  if (!useMock && pool) {
    try {
      return await pool.query(text, params);
    } catch (err) {
      console.error('PostgreSQL query error. Executing in Mock DB fallback.', err);
      // Fall through to mock logic
    }
  }

  // --- MOCK DATABASE IN-MEMORY RESOLUTIONS ---
  const normalizedText = text.trim().replace(/\s+/g, ' ');

  // 1. SELECT services, products, academy
  if (normalizedText.includes('SELECT * FROM services')) {
    return { rows: mockDb.services.filter(s => s.is_active !== false) };
  }
  if (normalizedText.includes('SELECT * FROM products')) {
    return { rows: mockDb.products.filter(p => p.is_active !== false) };
  }
  if (normalizedText.includes('SELECT * FROM academy')) {
    return { rows: mockDb.academy.filter(a => a.is_active !== false) };
  }

  // 2. Customers
  if (normalizedText.startsWith('SELECT * FROM customers ORDER BY')) {
    return { rows: [...mockDb.customers].sort((a, b) => b.created_at - a.created_at) };
  }
  if (normalizedText.startsWith('SELECT') && normalizedText.includes('FROM customers WHERE phone =')) {
    const phone = params[0];
    const customer = mockDb.customers.find(c => c.phone === phone);
    return { rows: customer ? [customer] : [] };
  }
  if (normalizedText.startsWith('INSERT INTO customers')) {
    const [phone, name] = params;
    const existingIdx = mockDb.customers.findIndex(c => c.phone === phone);
    const newCustomer = { phone, name, created_at: new Date() };
    if (existingIdx >= 0) {
      mockDb.customers[existingIdx] = newCustomer;
    } else {
      mockDb.customers.push(newCustomer);
    }
    return { rows: [newCustomer] };
  }
  if (normalizedText.startsWith('DELETE FROM customers WHERE phone =')) {
    const phone = params[0];
    mockDb.customers = mockDb.customers.filter(c => c.phone !== phone);
    mockDb.leads = mockDb.leads.filter(l => l.customer_phone !== phone);
    return { rowCount: 1, rows: [] };
  }

  // 3. OTPs
  if (normalizedText.startsWith('SELECT * FROM otps WHERE phone =')) {
    const phone = params[0];
    const otp = mockDb.otps.find(o => o.phone === phone);
    return { rows: otp ? [otp] : [] };
  }
  if (normalizedText.startsWith('INSERT INTO otps')) {
    const [phone, code, expires_at] = params;
    const existingIdx = mockDb.otps.findIndex(o => o.phone === phone);
    const newOtp = { phone, code, expires_at: new Date(expires_at), created_at: new Date() };
    if (existingIdx >= 0) {
      mockDb.otps[existingIdx] = newOtp;
    } else {
      mockDb.otps.push(newOtp);
    }
    return { rows: [newOtp] };
  }
  if (normalizedText.startsWith('DELETE FROM otps WHERE phone =')) {
    const phone = params[0];
    mockDb.otps = mockDb.otps.filter(o => o.phone !== phone);
    return { rowCount: 1 };
  }

  // 4. Favorites
  if (normalizedText.startsWith('SELECT * FROM favorites WHERE customer_phone =')) {
    const [phone, itemId] = params;
    const item = mockDb.favorites.find(f => f.customer_phone === phone && f.item_id === itemId);
    return { rows: item ? [item] : [] };
  }
  if (normalizedText.startsWith('SELECT item_id FROM favorites WHERE customer_phone =')) {
    const phone = params[0];
    const list = mockDb.favorites.filter(f => f.customer_phone === phone);
    return { rows: list };
  }
  if (normalizedText.startsWith('DELETE FROM favorites WHERE customer_phone =')) {
    const [phone, itemId] = params;
    mockDb.favorites = mockDb.favorites.filter(f => !(f.customer_phone === phone && f.item_id === itemId));
    return { rowCount: 1 };
  }
  if (normalizedText.startsWith('INSERT INTO favorites')) {
    const [phone, itemId] = params;
    const exists = mockDb.favorites.some(f => f.customer_phone === phone && f.item_id === itemId);
    if (!exists) {
      mockDb.favorites.push({ id: Math.random().toString(), customer_phone: phone, item_id: itemId, created_at: new Date() });
    }
    return { rows: [] };
  }

  // 5. Leads
  if (normalizedText.startsWith('INSERT INTO leads')) {
    const [phone, item_name, category, price, status, payment_status, payment_id] = params;
    const newLead = {
      id: Math.random().toString(36).substring(2, 15),
      customer_phone: phone,
      item_name,
      category,
      price,
      status: status || 'New',
      payment_status: payment_status || 'Pending',
      payment_id: payment_id || null,
      created_at: new Date()
    };
    mockDb.leads.push(newLead);
    return { rows: [newLead] };
  }
  if (normalizedText.startsWith('SELECT') && normalizedText.includes('FROM leads')) {
    const enriched = mockDb.leads.map(lead => {
      const cust = mockDb.customers.find(c => c.phone === lead.customer_phone);
      return { ...lead, customer_name: cust ? cust.name : 'Guest' };
    });
    return { rows: enriched.sort((a, b) => b.created_at - a.created_at) };
  }
  if (normalizedText.startsWith('UPDATE leads SET status =')) {
    const [status, id] = params;
    const leadIdx = mockDb.leads.findIndex(l => l.id === id);
    if (leadIdx >= 0) {
      mockDb.leads[leadIdx].status = status;
      return { rows: [mockDb.leads[leadIdx]] };
    }
    return { rows: [] };
  }
  if (normalizedText.startsWith('DELETE FROM leads WHERE id =')) {
    const id = params[0];
    mockDb.leads = mockDb.leads.filter(l => l.id !== id);
    return { rowCount: 1, rows: [] };
  }
  if (normalizedText.startsWith('DELETE FROM leads WHERE customer_phone =')) {
    const phone = params[0];
    mockDb.leads = mockDb.leads.filter(l => l.customer_phone !== phone);
    return { rowCount: 1, rows: [] };
  }

  // 6. Service Editor Catalog changes
  if (normalizedText.startsWith('UPDATE services SET name =')) {
    const [name, price, desc, id] = params;
    const idx = mockDb.services.findIndex(s => s.id === id);
    if (idx >= 0) {
      mockDb.services[idx] = { ...mockDb.services[idx], name, price, desc };
      return { rows: [mockDb.services[idx]] };
    }
    return { rows: [] };
  }
  if (normalizedText.startsWith('UPDATE products SET name =')) {
    const [name, price, desc, id] = params;
    const idx = mockDb.products.findIndex(p => p.id === id);
    if (idx >= 0) {
      mockDb.products[idx] = { ...mockDb.products[idx], name, price, desc };
      return { rows: [mockDb.products[idx]] };
    }
    return { rows: [] };
  }
  if (normalizedText.startsWith('UPDATE academy SET name =')) {
    const [name, price, duration, desc, id] = params;
    const idx = mockDb.academy.findIndex(a => a.id === id);
    if (idx >= 0) {
      mockDb.academy[idx] = { ...mockDb.academy[idx], name, price, duration, desc };
      return { rows: [mockDb.academy[idx]] };
    }
    return { rows: [] };
  }

  // Add/Delete Services
  if (normalizedText.startsWith('INSERT INTO services')) {
    const [id, name, price, desc, category] = params;
    const newService = { id, name, price, desc, category, is_active: true };
    mockDb.services.push(newService);
    return { rows: [newService] };
  }
  if (normalizedText.startsWith('UPDATE services SET is_active =')) {
    const id = params.length > 1 ? params[1] : params[0];
    const isActive = params.length > 1 ? params[0] : false;
    const idx = mockDb.services.findIndex(s => s.id === id);
    if (idx >= 0) {
      mockDb.services[idx].is_active = isActive;
      return { rows: [mockDb.services[idx]] };
    }
    return { rows: [] };
  }

  // Add/Delete Products
  if (normalizedText.startsWith('INSERT INTO products')) {
    const [id, name, price, desc, category] = params;
    const newProduct = { id, name, price, desc, category, is_active: true };
    mockDb.products.push(newProduct);
    return { rows: [newProduct] };
  }
  if (normalizedText.startsWith('UPDATE products SET is_active =')) {
    const id = params.length > 1 ? params[1] : params[0];
    const isActive = params.length > 1 ? params[0] : false;
    const idx = mockDb.products.findIndex(p => p.id === id);
    if (idx >= 0) {
      mockDb.products[idx].is_active = isActive;
      return { rows: [mockDb.products[idx]] };
    }
    return { rows: [] };
  }

  // Add/Delete Academy
  if (normalizedText.startsWith('INSERT INTO academy')) {
    const [id, name, price, duration, desc, features] = params;
    const newCourse = { id, name, price, duration, desc, features, is_active: true };
    mockDb.academy.push(newCourse);
    return { rows: [newCourse] };
  }
  if (normalizedText.startsWith('UPDATE academy SET is_active =')) {
    const id = params.length > 1 ? params[1] : params[0];
    const isActive = params.length > 1 ? params[0] : false;
    const idx = mockDb.academy.findIndex(a => a.id === id);
    if (idx >= 0) {
      mockDb.academy[idx].is_active = isActive;
      return { rows: [mockDb.academy[idx]] };
    }
    return { rows: [] };
  }

  // 7. Festive Offers
  if (normalizedText.startsWith('INSERT INTO offers')) {
    const [id, title, festival_name, discount_type, discount_value, applies_to_type, applies_to_value, start_date, end_date, banner_text, is_active] = params;
    const newOffer = {
      id: id || Math.random().toString(36).substring(2, 15),
      title,
      festival_name: festival_name || 'Custom',
      discount_type: discount_type || 'percent',
      discount_value: Number(discount_value),
      applies_to_type: applies_to_type || 'all',
      applies_to_value: applies_to_value || null,
      start_date: new Date(start_date).toISOString(),
      end_date: new Date(end_date).toISOString(),
      banner_text: banner_text || '',
      is_active: is_active !== undefined ? is_active : true,
      created_at: new Date().toISOString()
    };
    mockDb.offers.push(newOffer);
    return { rows: [newOffer] };
  }

  if (normalizedText.startsWith('SELECT') && normalizedText.includes('FROM offers WHERE is_active = true')) {
    // Active offers query for public endpoint
    const now = new Date();
    const active = mockDb.offers.filter(o => {
      const start = new Date(o.start_date);
      const end = new Date(o.end_date);
      return o.is_active === true && start <= now && end >= now;
    });
    return { rows: [...active].sort((a, b) => new Date(b.created_at) - new Date(a.created_at)) };
  }

  if (normalizedText.startsWith('SELECT * FROM offers WHERE id =')) {
    const id = params[0];
    const offer = mockDb.offers.find(o => o.id === id);
    return { rows: offer ? [offer] : [] };
  }

  if (normalizedText.startsWith('SELECT * FROM offers')) {
    // Admin list all offers, sorted active/upcoming first, then ended/inactive
    const now = new Date();
    const sorted = [...mockDb.offers].sort((a, b) => {
      const aIsCurrent = a.is_active && new Date(a.end_date) >= now;
      const bIsCurrent = b.is_active && new Date(b.end_date) >= now;
      if (aIsCurrent && !bIsCurrent) return -1;
      if (!aIsCurrent && bIsCurrent) return 1;
      return new Date(a.start_date) - new Date(b.start_date);
    });
    return { rows: sorted };
  }

  if (normalizedText.startsWith('UPDATE offers SET is_active = false, end_date =')) {
    const [endDate, id] = params;
    const idx = mockDb.offers.findIndex(o => o.id === id);
    if (idx >= 0) {
      mockDb.offers[idx] = {
        ...mockDb.offers[idx],
        is_active: false,
        end_date: new Date(endDate).toISOString()
      };
      return { rows: [mockDb.offers[idx]] };
    }
    return { rows: [] };
  }

  if (normalizedText.startsWith('UPDATE offers SET is_active = false WHERE id =')) {
    const id = params[0];
    const idx = mockDb.offers.findIndex(o => o.id === id);
    if (idx >= 0) {
      mockDb.offers[idx] = {
        ...mockDb.offers[idx],
        is_active: false
      };
      return { rows: [mockDb.offers[idx]] };
    }
    return { rows: [] };
  }

  if (normalizedText.startsWith('UPDATE offers SET')) {
    // Edit offer
    const [title, festival_name, discount_type, discount_value, applies_to_type, applies_to_value, start_date, end_date, banner_text, id] = params;
    const idx = mockDb.offers.findIndex(o => o.id === id);
    if (idx >= 0) {
      mockDb.offers[idx] = {
        ...mockDb.offers[idx],
        title,
        festival_name,
        discount_type,
        discount_value: Number(discount_value),
        applies_to_type,
        applies_to_value: applies_to_value || null,
        start_date: new Date(start_date).toISOString(),
        end_date: new Date(end_date).toISOString(),
        banner_text: banner_text || ''
      };
      return { rows: [mockDb.offers[idx]] };
    }
    return { rows: [] };
  }

  return { rows: [] };
}
