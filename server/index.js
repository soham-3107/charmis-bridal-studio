import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import jwt from 'jsonwebtoken';
import axios from 'axios';
import crypto from 'crypto';
import { query, initializeDatabase } from './db.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkeyforcharmisbridalstudio123!';
const FAST2SMS_API_KEY = process.env.FAST2SMS_API_KEY || 'mock';
const IS_PRODUCTION = process.env.NODE_ENV === 'production';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

app.use(cors());
app.use(express.json());

// Initialize Database Table Creation & Catalog Seeding
initializeDatabase().then(() => {
  app.listen(PORT, () => {
    console.log(`Charmis Bridal Studio Full-Stack Server running on port ${PORT}`);
    if (FAST2SMS_API_KEY === 'mock') {
      console.log('Fast2SMS is running in MOCK mode. Check console outputs for OTP codes.');
    }
  });
});

// Middleware to verify JWT tokens
function authenticateToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  
  if (!token) return res.status(401).json({ error: 'Access token missing' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Token expired or invalid' });
    req.user = user;
    next();
  });
}

// Helper to clean and validate 10-digit Indian mobile numbers
function sanitizePhone(rawPhone) {
  if (!rawPhone) return null;
  const digits = String(rawPhone).replace(/\D/g, '');
  if (digits.length < 10) return null;
  return digits.slice(-10);
}

// --- AUTH ENDPOINTS ---

// Send OTP
app.post('/api/auth/send-otp', async (req, res) => {
  const phone = sanitizePhone(req.body.phone);
  if (!phone) {
    return res.status(400).json({ error: 'Invalid 10-digit phone number' });
  }

  // Generate a random 4-digit code
  const code = Math.floor(1000 + Math.random() * 9000).toString();
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // Expires in 5 minutes

  try {
    // Save/overwrite OTP in database (using ON CONFLICT for PostgreSQL)
    await query(
      'INSERT INTO otps (phone, code, expires_at) VALUES ($1, $2, $3) ON CONFLICT (phone) DO UPDATE SET code = $2, expires_at = $3, created_at = NOW()',
      [phone, code, expiresAt.toISOString()]
    );

    // Send SMS via Fast2SMS API if key is not mock
    if (FAST2SMS_API_KEY && FAST2SMS_API_KEY !== 'mock') {
      try {
        const response = await axios.post(
          'https://www.fast2sms.com/dev/bulkV2',
          {
            route: 'otp',
            variables_values: code,
            numbers: phone
          },
          {
            headers: {
              authorization: FAST2SMS_API_KEY,
              'Content-Type': 'application/json'
            }
          }
        );
        console.log(`Fast2SMS response:`, response.data);
      } catch (smsErr) {
        console.error('Fast2SMS API error. Falling back to local logging.', smsErr.response?.data || smsErr.message);
        console.log(`[SMS FALLBACK LOG] OTP code for ${phone} is: ${code}`);
      }
    } else {
      console.log(`[MOCK SMS SENDER] Verification code for ${phone} is: ${code}`);
    }

    res.json({ message: 'OTP sent successfully' });
  } catch (err) {
    console.error('Error generating/saving OTP', err);
    res.status(500).json({ error: 'Failed to send OTP' });
  }
});

// Verify OTP
app.post('/api/auth/verify-otp', async (req, res) => {
  const phone = sanitizePhone(req.body.phone);
  const code = req.body.code ? String(req.body.code).trim() : '';
  const name = req.body.name ? String(req.body.name).trim() : '';

  if (!phone || !code) {
    return res.status(400).json({ error: 'Phone and verification code are required' });
  }

  try {
    // Check if OTP matches
    const otpRes = await query('SELECT * FROM otps WHERE phone = $1', [phone]);
    if (otpRes.rows.length === 0) {
      return res.status(400).json({ error: 'No verification code request found' });
    }

    const { code: dbCode, expires_at: dbExpires } = otpRes.rows[0];

    // Check expiry
    if (new Date() > new Date(dbExpires)) {
      await query('DELETE FROM otps WHERE phone = $1', [phone]);
      return res.status(400).json({ error: 'Verification code has expired' });
    }

    // Check matching code (in production, only the real random code is accepted; in dev, '1234' is allowed for testing)
    const isBackdoorAllowed = !IS_PRODUCTION && code === '1234';
    if (dbCode !== code && !isBackdoorAllowed) {
      return res.status(400).json({ error: 'Incorrect verification code' });
    }

    // OTP verified successfully, clear it
    await query('DELETE FROM otps WHERE phone = $1', [phone]);

    // Upsert customer records
    const custRes = await query('SELECT * FROM customers WHERE phone = $1', [phone]);
    let customerName = name;

    if (custRes.rows.length === 0) {
      if (!name) {
        return res.status(400).json({ error: 'Customer name is required for registration' });
      }
      await query('INSERT INTO customers (phone, name) VALUES ($1, $2)', [phone, name]);
    } else {
      customerName = custRes.rows[0].name;
    }

    // Sign JWT
    const token = jwt.sign({ phone, name: customerName }, JWT_SECRET, { expiresIn: '7d' });

    res.json({
      token,
      user: {
        phone,
        name: customerName
      }
    });
  } catch (err) {
    console.error('OTP verification server error', err);
    res.status(500).json({ error: 'Verification failed' });
  }
});


// --- CATALOG ENDPOINTS ---

app.get('/api/services', async (req, res) => {
  try {
    const servicesRes = await query('SELECT * FROM services WHERE is_active = true');
    
    // Format flat services rows into category-grouped structures for frontend
    const categoriesMap = {};
    servicesRes.rows.forEach(row => {
      if (!categoriesMap[row.category]) {
        categoriesMap[row.category] = { category: row.category, items: [] };
      }
      categoriesMap[row.category].items.push({
        id: row.id,
        name: row.name,
        price: row.price,
        desc: row.desc
      });
    });

    res.json(Object.values(categoriesMap));
  } catch (err) {
    console.error('Error fetching services', err);
    res.status(500).json({ error: 'Failed to retrieve services' });
  }
});

app.get('/api/products', async (req, res) => {
  try {
    const productsRes = await query('SELECT * FROM products WHERE is_active = true');
    
    // Group products by category
    const categoriesMap = {};
    productsRes.rows.forEach(row => {
      if (!categoriesMap[row.category]) {
        categoriesMap[row.category] = { category: row.category, items: [] };
      }
      categoriesMap[row.category].items.push({
        id: row.id,
        name: row.name,
        price: row.price,
        desc: row.desc
      });
    });

    res.json(Object.values(categoriesMap));
  } catch (err) {
    console.error('Error fetching products', err);
    res.status(500).json({ error: 'Failed to retrieve products' });
  }
});

app.get('/api/academy', async (req, res) => {
  try {
    const academyRes = await query('SELECT * FROM academy WHERE is_active = true');
    res.json(academyRes.rows);
  } catch (err) {
    console.error('Error fetching academy', err);
    res.status(500).json({ error: 'Failed to retrieve academy packages' });
  }
});

// Public endpoint for currently active offers (no auth, no-cache)
app.get('/api/offers/active', async (req, res) => {
  res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
  try {
    const now = new Date().toISOString();
    const activeOffersRes = await query(
      'SELECT * FROM offers WHERE is_active = true AND start_date <= $1 AND end_date >= $2 ORDER BY created_at DESC',
      [now, now]
    );
    res.json(activeOffersRes.rows);
  } catch (err) {
    console.error('Error fetching active offers', err);
    res.status(500).json({ error: 'Failed to retrieve active offers' });
  }
});


// --- FAVORITES ENDPOINTS ---

app.get('/api/favorites', authenticateToken, async (req, res) => {
  try {
    const favoritesRes = await query('SELECT item_id FROM favorites WHERE customer_phone = $1', [req.user.phone]);
    const list = favoritesRes.rows.map(row => row.item_id);
    res.json(list);
  } catch (err) {
    console.error('Error fetching favorites', err);
    res.status(500).json({ error: 'Failed to retrieve favorites' });
  }
});

app.post('/api/favorites/toggle', authenticateToken, async (req, res) => {
  const { itemId } = req.body;
  if (!itemId) return res.status(400).json({ error: 'Item ID is required' });

  try {
    // Check if favorite exists
    const checkRes = await query(
      'SELECT * FROM favorites WHERE customer_phone = $1 AND item_id = $2',
      [req.user.phone, itemId]
    );

    if (checkRes.rows.length > 0) {
      // Delete
      await query(
        'DELETE FROM favorites WHERE customer_phone = $1 AND item_id = $2',
        [req.user.phone, itemId]
      );
      res.json({ action: 'removed', itemId });
    } else {
      // Add
      await query(
        'INSERT INTO favorites (customer_phone, item_id) VALUES ($1, $2)',
        [req.user.phone, itemId]
      );
      res.json({ action: 'added', itemId });
    }
  } catch (err) {
    console.error('Error toggling favorite', err);
    res.status(500).json({ error: 'Failed to toggle favorite' });
  }
});


// Helper to send confirmation SMS to customer via Fast2SMS
async function sendConfirmationSMS(phone, name, itemName, isPaid, price) {
  let message = `Hi ${name}, your booking request for ${itemName} at Charmis Bridal Studio is received. We will contact you on WhatsApp shortly.`;
  if (isPaid) {
    message = `Thank you ${name}! Your deposit for ${itemName} at Charmis Bridal Studio is received. Your slot is locked. Amount: ${price}.`;
  }

  if (FAST2SMS_API_KEY && FAST2SMS_API_KEY !== 'mock') {
    try {
      await axios.post(
        'https://www.fast2sms.com/dev/bulkV2',
        {
          route: 'q',
          message: message,
          numbers: phone
        },
        {
          headers: {
            authorization: FAST2SMS_API_KEY,
            'Content-Type': 'application/json'
          }
        }
      );
      console.log(`Sent confirmation SMS to ${phone}`);
    } catch (err) {
      console.error('Failed to send confirmation SMS via Fast2SMS', err.response?.data || err.message);
    }
  } else {
    console.log(`[MOCK SMS SENDER] Confirmation SMS to ${phone} (${name}): "${message}"`);
  }
}

// --- LEADS / BOOKINGS ENDPOINTS ---

app.post('/api/leads', async (req, res) => {
  const customer_phone = sanitizePhone(req.body.customer_phone);
  const { item_name, category, price, payment_status, payment_id } = req.body;

  if (!customer_phone || !item_name || !category || !price) {
    return res.status(400).json({ error: 'Missing booking request parameters' });
  }

  try {
    const leadRes = await query(
      'INSERT INTO leads (customer_phone, item_name, category, price, status, payment_status, payment_id) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *',
      [customer_phone, item_name, category, price, 'New', payment_status || 'Pending', payment_id || null]
    );
    
    console.log(`Saved lead to database:`, leadRes.rows[0]);

    // Fetch customer name for the SMS confirmation
    const custRes = await query('SELECT name FROM customers WHERE phone = $1', [customer_phone]);
    const name = custRes.rows.length > 0 ? custRes.rows[0].name : 'Customer';

    // Send confirmation SMS in the background
    const isPaid = payment_status === 'Paid';
    sendConfirmationSMS(customer_phone, name, item_name, isPaid, price).catch(smsErr => {
      console.error('Failed to dispatch background confirmation SMS', smsErr);
    });

    res.json(leadRes.rows[0]);
  } catch (err) {
    console.error('Error logging lead', err);
    res.status(500).json({ error: 'Failed to save booking lead' });
  }
});


// --- ADMIN PANELS ENDPOINTS ---

// Admin Login Verification
app.post('/api/admin/login', (req, res) => {
  const { password } = req.body;
  if (!password) {
    return res.status(400).json({ error: 'Password is required' });
  }
  if (password !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Incorrect administrator password' });
  }
  res.json({ success: true, message: 'Authentication successful' });
});

// Get all leads
app.get('/api/admin/leads', async (req, res) => {
  try {
    // Sort by latest leads first
    const leadsRes = await query('SELECT leads.*, customers.name AS customer_name FROM leads LEFT JOIN customers ON leads.customer_phone = customers.phone ORDER BY leads.created_at DESC');
    res.json(leadsRes.rows);
  } catch (err) {
    console.error('Admin error fetching leads', err);
    res.status(500).json({ error: 'Failed to retrieve admin leads' });
  }
});

// Get all registered customers
app.get('/api/admin/customers', async (req, res) => {
  try {
    const customersRes = await query('SELECT * FROM customers ORDER BY created_at DESC');
    res.json(customersRes.rows);
  } catch (err) {
    console.error('Admin error fetching customers list', err);
    res.status(500).json({ error: 'Failed to retrieve registered customers' });
  }
});

// Update lead status
app.patch('/api/admin/leads/:id', async (req, res) => {
  const { id } = req.params;
  const { status } = req.body; // e.g. New / Contacted / Confirmed / Not Interested

  if (!status) return res.status(400).json({ error: 'Status is required' });

  try {
    const updateRes = await query(
      'UPDATE leads SET status = $1 WHERE id = $2 RETURNING *',
      [status, id]
    );
    
    if (updateRes.rows.length === 0) {
      return res.status(404).json({ error: 'Lead not found' });
    }
    
    res.json(updateRes.rows[0]);
  } catch (err) {
    console.error('Admin error updating lead status', err);
    res.status(500).json({ error: 'Failed to update lead status' });
  }
});

// Delete lead
app.delete('/api/admin/leads/:id', async (req, res) => {
  const { id } = req.params;
  try {
    await query('DELETE FROM leads WHERE id = $1', [id]);
    res.json({ success: true, message: 'Lead deleted successfully' });
  } catch (err) {
    console.error('Admin error deleting lead', err);
    res.status(500).json({ error: 'Failed to delete lead' });
  }
});

// Delete registered customer
app.delete('/api/admin/customers/:phone', async (req, res) => {
  const { phone } = req.params;
  try {
    await query('DELETE FROM customers WHERE phone = $1', [phone]);
    await query('DELETE FROM leads WHERE customer_phone = $1', [phone]);
    res.json({ success: true, message: 'Customer deleted successfully' });
  } catch (err) {
    console.error('Admin error deleting customer', err);
    res.status(500).json({ error: 'Failed to delete customer' });
  }
});

// --- OFFERS MANAGEMENT ENDPOINTS ---

function validateOfferPayload(body) {
  const { title, discount_value, start_date, end_date, applies_to_type, discount_type } = body;
  if (!title || discount_value === undefined || discount_value === null || discount_value === '' || !start_date || !end_date || !applies_to_type) {
    return 'Title, discount value, start date, end date, and applies_to_type are required';
  }

  const start = new Date(start_date);
  const end = new Date(end_date);
  if (isNaN(start.getTime()) || isNaN(end.getTime())) {
    return 'Invalid start or end date';
  }
  if (end <= start) {
    return 'End date must be after start date';
  }

  const num = Number(discount_value);
  if (isNaN(num) || num <= 0) {
    return 'Discount value must be greater than 0';
  }
  if (discount_type === 'percent' && num > 100) {
    return 'Percentage discount cannot exceed 100%';
  }

  return null;
}

// List all offers for admin dashboard (active/upcoming first)
app.get('/api/admin/offers', async (req, res) => {
  try {
    const offersRes = await query(
      'SELECT * FROM offers ORDER BY CASE WHEN is_active = true AND end_date >= NOW() THEN 0 ELSE 1 END ASC, start_date ASC, created_at DESC'
    );
    res.json(offersRes.rows);
  } catch (err) {
    console.error('Admin error fetching offers', err);
    res.status(500).json({ error: 'Failed to retrieve offers' });
  }
});

// Create new offer
app.post('/api/admin/offers', async (req, res) => {
  const validationError = validateOfferPayload(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const {
    title,
    festival_name = 'Custom',
    discount_type = 'percent',
    discount_value,
    applies_to_type,
    applies_to_value,
    start_date,
    end_date,
    banner_text = '',
    is_active = true
  } = req.body;

  const id = crypto.randomUUID();
  try {
    const insertRes = await query(
      'INSERT INTO offers (id, title, festival_name, discount_type, discount_value, applies_to_type, applies_to_value, start_date, end_date, banner_text, is_active) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *',
      [
        id,
        title,
        festival_name,
        discount_type,
        Number(discount_value),
        applies_to_type,
        applies_to_type === 'all' ? null : (applies_to_value || null),
        new Date(start_date).toISOString(),
        new Date(end_date).toISOString(),
        banner_text || '',
        is_active
      ]
    );
    res.status(201).json(insertRes.rows[0]);
  } catch (err) {
    console.error('Admin error creating offer', err);
    res.status(500).json({ error: 'Failed to create offer' });
  }
});

// Edit existing offer
app.put('/api/admin/offers/:id', async (req, res) => {
  const { id } = req.params;
  const validationError = validateOfferPayload(req.body);
  if (validationError) {
    return res.status(400).json({ error: validationError });
  }

  const {
    title,
    festival_name = 'Custom',
    discount_type = 'percent',
    discount_value,
    applies_to_type,
    applies_to_value,
    start_date,
    end_date,
    banner_text = ''
  } = req.body;

  try {
    const updateRes = await query(
      'UPDATE offers SET title = $1, festival_name = $2, discount_type = $3, discount_value = $4, applies_to_type = $5, applies_to_value = $6, start_date = $7, end_date = $8, banner_text = $9 WHERE id = $10 RETURNING *',
      [
        title,
        festival_name,
        discount_type,
        Number(discount_value),
        applies_to_type,
        applies_to_type === 'all' ? null : (applies_to_value || null),
        new Date(start_date).toISOString(),
        new Date(end_date).toISOString(),
        banner_text || '',
        id
      ]
    );
    if (!updateRes || updateRes.rows.length === 0) {
      return res.status(404).json({ error: 'Offer not found' });
    }
    res.json(updateRes.rows[0]);
  } catch (err) {
    console.error('Admin error updating offer', err);
    res.status(500).json({ error: 'Failed to update offer' });
  }
});

// End sale immediately ("End Sale Now" button)
app.patch('/api/admin/offers/:id/close', async (req, res) => {
  const { id } = req.params;
  try {
    const now = new Date().toISOString();
    const closeRes = await query(
      'UPDATE offers SET is_active = false, end_date = $1 WHERE id = $2 RETURNING *',
      [now, id]
    );
    if (!closeRes || closeRes.rows.length === 0) {
      return res.status(404).json({ error: 'Offer not found' });
    }
    res.json(closeRes.rows[0]);
  } catch (err) {
    console.error('Admin error closing offer', err);
    res.status(500).json({ error: 'Failed to end offer sale' });
  }
});

// Soft delete offer
app.delete('/api/admin/offers/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const delRes = await query(
      'UPDATE offers SET is_active = false WHERE id = $1 RETURNING *',
      [id]
    );
    if (!delRes || delRes.rows.length === 0) {
      return res.status(404).json({ error: 'Offer not found' });
    }
    res.json({ success: true, message: 'Offer deleted successfully' });
  } catch (err) {
    console.error('Admin error deleting offer', err);
    res.status(500).json({ error: 'Failed to delete offer' });
  }
});

// Edit Catalog Items (PUT, POST, DELETE)

// Services CRUD
app.put('/api/admin/catalog/services/:id', async (req, res) => {
  const { id } = req.params;
  const { name, price, desc } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Name and price are required' });
  try {
    const editRes = await query(
      'UPDATE services SET name = $1, price = $2, "desc" = $3 WHERE id = $4 RETURNING *',
      [name, price, desc, id]
    );
    if (!editRes || editRes.rows.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }
    res.json(editRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to edit service' });
  }
});

app.post('/api/admin/catalog/services', async (req, res) => {
  const { name, price, desc, category } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Name and price are required' });
  const id = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '_') + '_' + Math.floor(100 + Math.random() * 900);
  try {
    const addRes = await query(
      'INSERT INTO services (id, name, price, "desc", category) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [id, name, price, desc || '', category || 'Hair Styling']
    );
    res.json(addRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add service' });
  }
});

app.delete('/api/admin/catalog/services/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const delRes = await query(
      'UPDATE services SET is_active = false WHERE id = $1 RETURNING *',
      [id]
    );
    if (!delRes || delRes.rows.length === 0) {
      return res.status(404).json({ error: 'Service not found' });
    }
    res.json(delRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete service' });
  }
});

// Products CRUD
app.put('/api/admin/catalog/products/:id', async (req, res) => {
  const { id } = req.params;
  const { name, price, desc } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Name and price are required' });
  try {
    const editRes = await query(
      'UPDATE products SET name = $1, price = $2, "desc" = $3 WHERE id = $4 RETURNING *',
      [name, price, desc, id]
    );
    if (!editRes || editRes.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(editRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to edit product' });
  }
});

app.post('/api/admin/catalog/products', async (req, res) => {
  const { name, price, desc, category } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Name and price are required' });
  const id = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '_') + '_' + Math.floor(100 + Math.random() * 900);
  try {
    const addRes = await query(
      'INSERT INTO products (id, name, price, "desc", category) VALUES ($1, $2, $3, $4, $5) RETURNING *',
      [id, name, price, desc || '', category || 'Hair']
    );
    res.json(addRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add product' });
  }
});

app.delete('/api/admin/catalog/products/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const delRes = await query(
      'UPDATE products SET is_active = false WHERE id = $1 RETURNING *',
      [id]
    );
    if (!delRes || delRes.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found' });
    }
    res.json(delRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

// Academy CRUD
app.put('/api/admin/catalog/academy/:id', async (req, res) => {
  const { id } = req.params;
  const { name, price, duration, desc } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Name and price are required' });
  try {
    const editRes = await query(
      'UPDATE academy SET name = $1, price = $2, duration = $3, "desc" = $4 WHERE id = $5 RETURNING *',
      [name, price, duration || '', desc || '', id]
    );
    if (!editRes || editRes.rows.length === 0) {
      return res.status(404).json({ error: 'Academy course not found' });
    }
    res.json(editRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to edit academy course' });
  }
});

app.post('/api/admin/catalog/academy', async (req, res) => {
  const { name, price, duration, desc, features } = req.body;
  if (!name || !price) return res.status(400).json({ error: 'Name and price are required' });
  const id = String(name).toLowerCase().replace(/[^a-z0-9]+/g, '_') + '_' + Math.floor(100 + Math.random() * 900);
  try {
    const addRes = await query(
      'INSERT INTO academy (id, name, price, duration, "desc", features) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
      [id, name, price, duration || '', desc || '', Array.isArray(features) ? features : []]
    );
    res.json(addRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to add academy course' });
  }
});

app.delete('/api/admin/catalog/academy/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const delRes = await query(
      'UPDATE academy SET is_active = false WHERE id = $1 RETURNING *',
      [id]
    );
    if (!delRes || delRes.rows.length === 0) {
      return res.status(404).json({ error: 'Academy course not found' });
    }
    res.json(delRes.rows[0]);
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete academy course' });
  }
});

export default app;
