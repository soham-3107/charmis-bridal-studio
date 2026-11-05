-- Database Schema for Charmis Bridal Studio Full-Stack Upgrade

-- Customers Table
CREATE TABLE IF NOT EXISTS customers (
  phone VARCHAR(15) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Leads Table
CREATE TABLE IF NOT EXISTS leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_phone VARCHAR(15) REFERENCES customers(phone) ON DELETE CASCADE,
  item_name VARCHAR(100) NOT NULL,
  category VARCHAR(100) NOT NULL,
  price VARCHAR(50) NOT NULL,
  status VARCHAR(50) DEFAULT 'New', -- New / Contacted / Confirmed / Not Interested
  payment_status VARCHAR(50) DEFAULT 'Pending', -- Pending / Paid / N/A
  payment_id VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Favorites Table
CREATE TABLE IF NOT EXISTS favorites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_phone VARCHAR(15) REFERENCES customers(phone) ON DELETE CASCADE,
  item_id VARCHAR(100) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(customer_phone, item_id)
);

-- Catalog Services Table
CREATE TABLE IF NOT EXISTS services (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  price VARCHAR(50) NOT NULL,
  "desc" TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Catalog Products Table
CREATE TABLE IF NOT EXISTS products (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  price VARCHAR(50) NOT NULL,
  "desc" TEXT NOT NULL,
  category VARCHAR(100) NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Catalog Academy Table
CREATE TABLE IF NOT EXISTS academy (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  price VARCHAR(50) NOT NULL,
  duration VARCHAR(50) NOT NULL,
  "desc" TEXT NOT NULL,
  features TEXT[] NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- OTP verification codes Table
CREATE TABLE IF NOT EXISTS otps (
  phone VARCHAR(15) PRIMARY KEY,
  code VARCHAR(6) NOT NULL,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Festive Offers Table
CREATE TABLE IF NOT EXISTS offers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(150) NOT NULL,
  festival_name VARCHAR(100) NOT NULL,
  discount_type VARCHAR(20) NOT NULL, -- 'percent' or 'flat'
  discount_value NUMERIC NOT NULL,
  applies_to_type VARCHAR(20) NOT NULL, -- 'all', 'category', 'item'
  applies_to_value VARCHAR(150),
  start_date TIMESTAMP WITH TIME ZONE NOT NULL,
  end_date TIMESTAMP WITH TIME ZONE NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  banner_text TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
