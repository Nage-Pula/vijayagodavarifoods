-- Vijaya Godavari Foods — Supabase Database Schema
-- Run this in your Supabase SQL Editor to set up the database

-- ============================================================
-- 1. Profiles (auto-created on signup via trigger)
-- ============================================================
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT,
  phone TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id);

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile" ON profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- ============================================================
-- 2. User Roles (RBAC)
-- ============================================================
CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('customer', 'admin')),
  granted_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(user_id, role)
);

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own roles" ON user_roles
  FOR SELECT USING (auth.uid() = user_id);

-- Admins can read all roles
CREATE POLICY "Admins can read all roles" ON user_roles
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================================
-- 3. Products
-- ============================================================
CREATE TABLE IF NOT EXISTS products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  telugu_name TEXT,
  description TEXT,
  price NUMERIC(10,2) NOT NULL,
  unit TEXT,
  image_url TEXT,
  category TEXT CHECK (category IN ('specialty', 'curry', 'fry')),
  in_stock BOOLEAN DEFAULT false,
  seasonal BOOLEAN DEFAULT false,
  is_hero BOOLEAN DEFAULT false,
  available_from_month INTEGER,
  available_to_month INTEGER,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Products are readable by all" ON products
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage products" ON products
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================================
-- 4. Addresses
-- ============================================================
CREATE TABLE IF NOT EXISTS addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  address_line TEXT NOT NULL,
  pin_code TEXT NOT NULL,
  city TEXT NOT NULL,
  state TEXT NOT NULL DEFAULT 'Andhra Pradesh',
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE addresses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own addresses" ON addresses
  FOR ALL USING (auth.uid() = user_id);

-- ============================================================
-- 5. Orders
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  address_id UUID REFERENCES addresses(id),
  ship_full_name TEXT NOT NULL,
  ship_phone TEXT NOT NULL,
  ship_address_line TEXT NOT NULL,
  ship_pin_code TEXT NOT NULL,
  ship_city TEXT NOT NULL,
  ship_state TEXT NOT NULL,
  delivery_type TEXT CHECK (delivery_type IN ('home', 'rtc')),
  total_amount NUMERIC(10,2) NOT NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'preparing', 'dispatched', 'delivered')),
  payment_status TEXT DEFAULT 'pending' CHECK (payment_status IN ('pending', 'paid')),
  notes TEXT,
  source TEXT DEFAULT 'website' CHECK (source IN ('website', 'whatsapp', 'call_center')),
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own orders" ON orders
  FOR SELECT USING (auth.uid() = user_id);

CREATE POLICY "Users can create own orders" ON orders
  FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can manage all orders" ON orders
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================================
-- 6. Order Items
-- ============================================================
CREATE TABLE IF NOT EXISTS order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id) ON DELETE CASCADE,
  product_name TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  price NUMERIC(10,2),
  product_id UUID REFERENCES products(id)
);

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own order items" ON order_items
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can create order items for own orders" ON order_items
  FOR INSERT WITH CHECK (
    EXISTS (
      SELECT 1 FROM orders
      WHERE orders.id = order_items.order_id AND orders.user_id = auth.uid()
    )
  );

CREATE POLICY "Admins can manage all order items" ON order_items
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================================
-- 7. Customers (denormalized aggregate table)
-- ============================================================
CREATE TABLE IF NOT EXISTS customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone TEXT NOT NULL UNIQUE,
  name TEXT,
  city TEXT,
  pin_code TEXT,
  total_orders INTEGER DEFAULT 0,
  total_spent NUMERIC(10,2) DEFAULT 0,
  last_order_at TIMESTAMPTZ,
  first_order_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE customers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage customers" ON customers
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================================
-- 8. PIN Codes (serviceable areas)
-- ============================================================
CREATE TABLE IF NOT EXISTS pin_codes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pin TEXT NOT NULL UNIQUE,
  delivery_type TEXT CHECK (delivery_type IN ('home', 'rtc')),
  city TEXT,
  state TEXT,
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE pin_codes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "PIN codes are readable by all" ON pin_codes
  FOR SELECT USING (true);

CREATE POLICY "Admins can manage pin codes" ON pin_codes
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM user_roles
      WHERE user_id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================================
-- 9. RPC Function: Admin list staff
-- ============================================================
CREATE OR REPLACE FUNCTION admin_list_staff()
RETURNS TABLE (
  user_id UUID,
  email TEXT,
  name TEXT,
  role TEXT,
  granted_at TIMESTAMPTZ
)
LANGUAGE sql SECURITY DEFINER
AS $$
  SELECT
    ur.user_id,
    au.email::TEXT,
    COALESCE(p.name, au.raw_user_meta_data ->> 'name', '')::TEXT AS name,
    ur.role,
    ur.granted_at
  FROM user_roles ur
  JOIN auth.users au ON au.id = ur.user_id
  LEFT JOIN profiles p ON p.id = ur.user_id
  WHERE ur.role IN ('admin')
  ORDER BY ur.granted_at;
$$;

-- ============================================================
-- 10. Trigger: Update order updated_at on status change
-- ============================================================
CREATE OR REPLACE FUNCTION update_order_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE TRIGGER order_updated_at
  BEFORE UPDATE ON orders
  FOR EACH ROW EXECUTE FUNCTION update_order_timestamp();

-- ============================================================
-- 11. Trigger: Update customer stats on new order
-- ============================================================
CREATE OR REPLACE FUNCTION update_customer_stats()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO customers (phone, name, city, pin_code, total_orders, total_spent, last_order_at, first_order_at)
  VALUES (
    NEW.ship_phone,
    NEW.ship_full_name,
    NEW.ship_city,
    NEW.ship_pin_code,
    1,
    NEW.total_amount,
    NEW.created_at,
    NEW.created_at
  )
  ON CONFLICT (phone) DO UPDATE SET
    name = EXCLUDED.name,
    city = EXCLUDED.city,
    pin_code = EXCLUDED.pin_code,
    total_orders = customers.total_orders + 1,
    total_spent = customers.total_spent + EXCLUDED.total_spent,
    last_order_at = EXCLUDED.last_order_at,
    updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE TRIGGER on_order_created
  AFTER INSERT ON orders
  FOR EACH ROW EXECUTE FUNCTION update_customer_stats();

-- ============================================================
-- 12. Seed Data: Products
-- ============================================================
INSERT INTO products (name, telugu_name, description, price, unit, image_url, category, in_stock, seasonal, is_hero, available_from_month, available_to_month, sort_order)
VALUES
  ('Pulasa Fish Curry', 'పులస చేపల పులుసు', 'Our signature dish. Wild-caught Pulasa from the Godavari, slow-cooked overnight in a clay pot with tamarind, gingelly oil, and traditional spices. The next day, it tastes even better.', 1099, 'per box (serves 2–3)', '', 'specialty', true, true, true, 7, 9, 1),
  ('Royyala Iguru (Prawn Masala)', 'రొయ్యల ఇగురు', 'Succulent Godavari prawns tossed in a fiery dry masala — onions, curry leaves, and a punch of guntur chilli. A true Konaseema classic.', 799, 'per box (serves 2)', '', 'curry', true, false, false, NULL, NULL, 2),
  ('Chepala Vepudu (Fish Fry)', 'చేపల వేపుడు', 'Crispy on the outside, flaky within. Fresh river fish marinated in red chilli and turmeric, shallow-fried in gingelly oil the Godavari way.', 649, 'per box (4 pcs)', '', 'fry', true, false, false, NULL, NULL, 3),
  ('Peethala Pulusu (Crab Curry)', 'పీతల పులుసు', 'Mud crabs from the Godavari estuary, simmered in a tangy tamarind gravy with mustard, fenugreek, and fresh curry leaves.', 899, 'per box (serves 2–3)', '', 'curry', false, false, false, NULL, NULL, 4)
ON CONFLICT DO NOTHING;

-- ============================================================
-- 13. Seed Data: PIN Codes
-- ============================================================
INSERT INTO pin_codes (pin, delivery_type, city, state, active)
VALUES
  ('500001', 'home', 'Hyderabad', 'Telangana', true),
  ('515001', 'rtc', 'Anantapur', 'Andhra Pradesh', true),
  ('517001', 'rtc', 'Tirupati', 'Andhra Pradesh', false),
  ('520001', 'home', 'Vijayawada', 'Andhra Pradesh', true),
  ('530001', 'home', 'Visakhapatnam', 'Andhra Pradesh', true),
  ('533001', 'home', 'Kakinada', 'Andhra Pradesh', true),
  ('533101', 'home', 'Rajahmundry', 'Andhra Pradesh', true),
  ('533201', 'home', 'Amalapuram', 'Andhra Pradesh', true),
  ('533216', 'home', 'Ubalanka (Konaseema)', 'Andhra Pradesh', true),
  ('534001', 'rtc', 'Eluru', 'Andhra Pradesh', true),
  ('535001', 'rtc', 'Vizianagaram', 'Andhra Pradesh', true),
  ('560001', 'rtc', 'Bengaluru', 'Karnataka', true)
ON CONFLICT DO NOTHING;
