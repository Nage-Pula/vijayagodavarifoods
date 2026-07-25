USE vijayagoda_db;

-- ==========================================
-- 1. SEED USERS & ADMIN/STAFF ROLES
-- ==========================================
-- Admin & Staff Users (Password hash is bcrypt hash for 'Hyd999$')
INSERT IGNORE INTO users (id, email, password_hash, name, phone, created_at) VALUES 
('adm-001-uuid-1111', 'vgpulasa@gmail.com', '$2a$10$Dh38QfXEMyont1Nc5FYbL.uZNoIvM7/Kekh0cFQkV6XQXK.2Ua8Da', 'Super Admin', '9676666354', NOW() - INTERVAL 30 DAY),
('adm-002-uuid-2222', 'abhilash3533@gmail.com', '$2a$10$Dh38QfXEMyont1Nc5FYbL.uZNoIvM7/Kekh0cFQkV6XQXK.2Ua8Da', 'Abhilash V', '9912639335', NOW() - INTERVAL 25 DAY),
('staff-001-uuid-3333', 'callagent1@gmail.com', '$2a$10$Dh38QfXEMyont1Nc5FYbL.uZNoIvM7/Kekh0cFQkV6XQXK.2Ua8Da', 'Kavitha (Call Center)', '9848012345', NOW() - INTERVAL 15 DAY),
('staff-002-uuid-4444', 'support@vijayagodavarifoods.com', '$2a$10$Dh38QfXEMyont1Nc5FYbL.uZNoIvM7/Kekh0cFQkV6XQXK.2Ua8Da', 'Srinivas Support', '9848098765', NOW() - INTERVAL 10 DAY),
('cust-user-001-uuid', 'ramesh.varma@gmail.com', '$2a$10$Dh38QfXEMyont1Nc5FYbL.uZNoIvM7/Kekh0cFQkV6XQXK.2Ua8Da', 'Ramesh Varma', '9876543210', NOW() - INTERVAL 12 DAY),
('cust-user-002-uuid', 'priya.reddy@yahoo.com', '$2a$10$Dh38QfXEMyont1Nc5FYbL.uZNoIvM7/Kekh0cFQkV6XQXK.2Ua8Da', 'Priya Reddy', '9988776655', NOW() - INTERVAL 8 DAY);

INSERT IGNORE INTO user_roles (id, user_id, role, granted_at) VALUES 
('role-001-uuid', 'adm-001-uuid-1111', 'admin', NOW() - INTERVAL 30 DAY),
('role-002-uuid', 'adm-002-uuid-2222', 'admin', NOW() - INTERVAL 25 DAY),
('role-003-uuid', 'staff-001-uuid-3333', 'call_agent', NOW() - INTERVAL 15 DAY),
('role-004-uuid', 'staff-002-uuid-4444', 'call_agent', NOW() - INTERVAL 10 DAY),
('role-005-uuid', 'cust-user-001-uuid', 'customer', NOW() - INTERVAL 12 DAY),
('role-006-uuid', 'cust-user-002-uuid', 'customer', NOW() - INTERVAL 8 DAY);

-- Sample User Addresses
INSERT IGNORE INTO addresses (id, user_id, full_name, phone, address_line, pin_code, city, state, is_primary) VALUES
('addr-001-uuid', 'cust-user-001-uuid', 'Ramesh Varma', '9876543210', 'Flat 302, Godavari Towers, Danavaipeta', '533101', 'Rajahmundry', 'Andhra Pradesh', 1),
('addr-002-uuid', 'cust-user-002-uuid', 'Priya Reddy', '9988776655', 'Villa 14, Konaseema Greens, Ubalanka Road', '533216', 'Ubalanka', 'Andhra Pradesh', 1);

-- ==========================================
-- 2. SEED PRODUCTS (FULL CATALOG)
-- ==========================================
INSERT IGNORE INTO products (id, name, telugu_name, description, price, unit, image_url, category, in_stock, seasonal, is_hero, available_from_month, available_to_month, sort_order) VALUES
('prod-001-pulasa', 'Pulasa Curry', 'పులస కూర', 'Our legendary monsoon special. Wild-caught Pulasa from the Godavari, slow-cooked in a clay pot with traditional Konaseema spices, tamarind, and gingelly oil. The older it sits, the better it tastes.', 1099.00, 'Per Box', '/assets/hero-curry.jpg', 'specialty', 1, 1, 1, 7, 9, 1),
('prod-002-prawn', 'Royyala Iguru', 'రొయ్యల ఇగురు', 'Fresh river prawns simmered in a thick coconut and red chilli masala. A Konaseema household classic.', 899.00, 'per 500g', '/assets/product-prawn.jpg', 'curry', 1, 0, 0, 1, 12, 2),
('prod-003-fishfry', 'Chepala Vepudu', 'చేపల వేపుడు', 'Crispy Godavari Korameenu slices marinated with curry leaves, garlic, and stone-ground spices. Shallow fried to golden perfection.', 749.00, 'per 500g', '/assets/product-fishfry.jpg', 'fry', 1, 0, 0, 1, 12, 3),
('prod-004-crab', 'Godavari Peetala Kura', 'గోదావరి పీతల కూర', 'Fresh Godavari mud crabs cooked in a spicy, aromatic gravy with poppy seeds, roasted coriander, and fresh coconut.', 949.00, 'per 500g', '/assets/product-crab.jpg', 'curry', 1, 0, 0, 1, 12, 4),
('prod-005-korameenu', 'Korameenu Pulusu', 'కొరమేను పులుసు', 'Authentic Godavari Murrel fish pulusu cooked with tangy tamarind, shallots, and green chillies in traditional clay pot style.', 849.00, 'per 500g', '/assets/product-fishfry.jpg', 'curry', 1, 0, 0, 1, 12, 5),
('prod-006-bommidaayala', 'Bommidaayala Pulusu', 'బొమ్మిడాయల పులుసు', 'Traditional freshwater eel fish pulusu renowned across Konaseema for its rich, spicy, and tangy broth.', 799.00, 'per 500g', '/assets/hero-curry.jpg', 'specialty', 1, 0, 0, 1, 12, 6),
('prod-007-royyala-vepudu', 'Royyala Vepudu', 'రొయ్యల వేపుడు', 'Succulent Godavari river prawns pan-fried with crushed garlic, roasted spices, and crisp curry leaves.', 899.00, 'per 500g', '/assets/product-prawn.jpg', 'fry', 1, 0, 0, 1, 12, 7),
('prod-008-pandugappa', 'Pandugappa Curry', 'పండుగుప్ప కూర', 'Fresh Sea Bass / Pandugappa simmered slowly in an aromatic Andhra spice blend with coconut and tomato gravy.', 999.00, 'per 500g', '/assets/product-crab.jpg', 'specialty', 1, 0, 0, 1, 12, 8),
('prod-009-vanjiram', 'Vanjiram Fry', 'వంజరం ఫ్రై', 'King fish (Vanjiram) steaks coated with stone-ground red chilli and garlic masala, shallow fried in cold-pressed oil.', 849.00, 'per 500g', '/assets/product-fishfry.jpg', 'fry', 1, 0, 0, 1, 12, 9),
('prod-010-gondara', 'Gondara Pulusu', 'గొండర పులుసు', 'Special seasonal freshwater delicacy cooked with country tomatoes, tamarind extract, and roasted cumin masala.', 749.00, 'per 500g', '/assets/hero-curry.jpg', 'specialty', 1, 1, 0, 7, 10, 10);

-- ==========================================
-- 3. SEED PIN CODES (ANDHRA & METRO RTC CARGO)
-- ==========================================
INSERT IGNORE INTO pin_codes (id, pin, delivery_type, city, state, active) VALUES
('pin-001', '533216', 'home', 'Ubalanka', 'Andhra Pradesh', 1),
('pin-002', '533201', 'home', 'Ravulapalem', 'Andhra Pradesh', 1),
('pin-003', '533101', 'home', 'Rajahmundry', 'Andhra Pradesh', 1),
('pin-004', '533001', 'home', 'Kakinada', 'Andhra Pradesh', 1),
('pin-005', '534001', 'home', 'Eluru', 'Andhra Pradesh', 1),
('pin-006', '520001', 'home', 'Vijayawada', 'Andhra Pradesh', 1),
('pin-007', '530001', 'home', 'Visakhapatnam', 'Andhra Pradesh', 1),
('pin-008', '522001', 'home', 'Guntur', 'Andhra Pradesh', 1),
('pin-009', '517501', 'home', 'Tirupati', 'Andhra Pradesh', 1),
('pin-010', '533255', 'home', 'Amalapuram', 'Andhra Pradesh', 1),
('pin-011', '500001', 'rtc', 'Hyderabad (MGBS RTC Cargo)', 'Telangana', 1),
('pin-012', '500081', 'rtc', 'Hyderabad (Madhapur RTC Cargo)', 'Telangana', 1),
('pin-013', '500072', 'rtc', 'Hyderabad (Kukatpally RTC Cargo)', 'Telangana', 1),
('pin-014', '560001', 'rtc', 'Bengaluru (Majestic RTC Cargo)', 'Karnataka', 1),
('pin-015', '560037', 'rtc', 'Bengaluru (Marathahalli RTC Cargo)', 'Karnataka', 1),
('pin-016', '600001', 'rtc', 'Chennai (Koyambedu RTC Cargo)', 'Tamil Nadu', 1);

-- ==========================================
-- 4. SEED CUSTOMERS (CRM DIRECTORY)
-- ==========================================
INSERT IGNORE INTO customers (id, phone, name, city, pin_code, total_orders, total_spent, last_order_at, first_order_at) VALUES
('cust-001', '9876543210', 'Ramesh Varma', 'Rajahmundry', '533101', 5, 4995.00, NOW() - INTERVAL 2 HOUR, NOW() - INTERVAL 12 DAY),
('cust-002', '9988776655', 'Priya Reddy', 'Ubalanka', '533216', 4, 3846.00, NOW() - INTERVAL 4 HOUR, NOW() - INTERVAL 10 DAY),
('cust-003', '9440123456', 'Lakshmi Narayana', 'Kakinada', '533001', 3, 2747.00, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 15 DAY),
('cust-004', '9848099887', 'Srinivas Goud', 'Hyderabad (MGBS RTC Cargo)', '500001', 6, 6294.00, NOW() - INTERVAL 3 HOUR, NOW() - INTERVAL 20 DAY),
('cust-005', '9949011223', 'Venkat Rao Chowdary', 'Vijayawada', '520001', 2, 1898.00, NOW() - INTERVAL 5 HOUR, NOW() - INTERVAL 7 DAY),
('cust-006', '9000112233', 'Anitha Sharma', 'Hyderabad (Madhapur RTC Cargo)', '500081', 4, 3796.00, NOW() - INTERVAL 6 HOUR, NOW() - INTERVAL 14 DAY),
('cust-007', '9123456780', 'Kiran Raju', 'Ravulapalem', '533201', 3, 2697.00, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 18 DAY),
('cust-008', '9393012345', 'Radha Krishna Murthy', 'Visakhapatnam', '530001', 5, 4745.00, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 22 DAY),
('cust-009', '9849112233', 'Harish Raju', 'Bengaluru (Majestic RTC Cargo)', '560001', 3, 3197.00, NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 25 DAY),
('cust-010', '9700112233', 'Divya Prasad', 'Amalapuram', '533255', 2, 1648.00, NOW() - INTERVAL 4 DAY, NOW() - INTERVAL 11 DAY),
('cust-011', '9666012345', 'Vara Prasad Rao', 'Eluru', '534001', 4, 3646.00, NOW() - INTERVAL 5 DAY, NOW() - INTERVAL 16 DAY),
('cust-012', '9555012345', 'Swathi Reddy', 'Hyderabad (Kukatpally RTC Cargo)', '500072', 3, 2847.00, NOW() - INTERVAL 1 DAY, NOW() - INTERVAL 9 DAY),
('cust-013', '9444012345', 'Naga Raju', 'Guntur', '522001', 2, 1748.00, NOW() - INTERVAL 6 DAY, NOW() - INTERVAL 13 DAY),
('cust-014', '9333012345', 'Chandrasekhar V', 'Chennai (Koyambedu RTC Cargo)', '600001', 3, 2997.00, NOW() - INTERVAL 2 DAY, NOW() - INTERVAL 19 DAY),
('cust-015', '9222012345', 'Bhavani Shankar', 'Rajahmundry', '533101', 4, 3896.00, NOW() - INTERVAL 1 HOUR, NOW() - INTERVAL 21 DAY);

-- ==========================================
-- 5. SEED ORDERS (REALISTIC TODAY & HISTORICAL)
-- ==========================================
-- Today's Pending Orders (For immediate processing in Admin Dashboard & Orders)
INSERT IGNORE INTO orders (id, user_id, ship_full_name, ship_phone, ship_address_line, ship_pin_code, ship_city, ship_state, delivery_type, total_amount, status, payment_status, source, notes, created_at) VALUES
('ord-20260714-001', 'cust-user-001-uuid', 'Ramesh Varma', '9876543210', 'Flat 302, Godavari Towers, Danavaipeta', '533101', 'Rajahmundry', 'Andhra Pradesh', 'home', 1998.00, 'pending', 'pending', 'website', 'Please send fresh catch from morning batch.', NOW() - INTERVAL 30 MINUTE),
('ord-20260714-002', NULL, 'Bhavani Shankar', '9222012345', 'D-No 4-2-1, Tilak Road, Near Market', '533101', 'Rajahmundry', 'Andhra Pradesh', 'home', 1099.00, 'pending', 'paid', 'whatsapp', 'Customer confirmed payment via GPay.', NOW() - INTERVAL 45 MINUTE),
('ord-20260714-003', NULL, 'Anitha Sharma', '9000112233', 'RTC Cargo Counter Madhapur Bus Depot', '500081', 'Hyderabad (Madhapur RTC Cargo)', 'Telangana', 'rtc', 1748.00, 'pending', 'paid', 'call_center', 'Must pack with extra thermocol ice box for evening RTC bus parcel.', NOW() - INTERVAL 1 HOUR),
('ord-20260714-004', 'cust-user-002-uuid', 'Priya Reddy', '9988776655', 'Villa 14, Konaseema Greens, Ubalanka Road', '533216', 'Ubalanka', 'Andhra Pradesh', 'home', 1848.00, 'pending', 'pending', 'website', NULL, NOW() - INTERVAL 90 MINUTE);

-- Today's Confirmed & Preparing Orders (For Admin Delivery Pipeline)
INSERT IGNORE INTO orders (id, user_id, ship_full_name, ship_phone, ship_address_line, ship_pin_code, ship_city, ship_state, delivery_type, total_amount, status, payment_status, source, notes, created_at) VALUES
('ord-20260714-005', NULL, 'Srinivas Goud', '9848099887', 'MGBS RTC Cargo Parcel Counter', '500001', 'Hyderabad (MGBS RTC Cargo)', 'Telangana', 'rtc', 2198.00, 'confirmed', 'paid', 'whatsapp', 'Dispatch on 4:00 PM Rajahmundry-Hyderabad Express bus.', NOW() - INTERVAL 2 HOUR),
('ord-20260714-006', NULL, 'Venkat Rao Chowdary', '9949011223', 'Flat 101, Krishna River View, Benz Circle', '520001', 'Vijayawada', 'Andhra Pradesh', 'home', 899.00, 'confirmed', 'paid', 'website', NULL, NOW() - INTERVAL 3 HOUR),
('ord-20260714-007', NULL, 'Swathi Reddy', '9555012345', 'Kukatpally RTC Cargo Counter', '500072', 'Hyderabad (Kukatpally RTC Cargo)', 'Telangana', 'rtc', 1648.00, 'preparing', 'paid', 'call_center', 'Claypot cooking in progress.', NOW() - INTERVAL 4 HOUR),
('ord-20260714-008', NULL, 'Lakshmi Narayana', '9440123456', '8-3-12, Subhash Road, Cinema Hall junction', '533001', 'Kakinada', 'Andhra Pradesh', 'home', 1099.00, 'preparing', 'paid', 'website', NULL, NOW() - INTERVAL 5 HOUR);

-- Today's Dispatched & Delivered Orders
INSERT IGNORE INTO orders (id, user_id, ship_full_name, ship_phone, ship_address_line, ship_pin_code, ship_city, ship_state, delivery_type, total_amount, status, payment_status, source, notes, created_at) VALUES
('ord-20260714-009', NULL, 'Radha Krishna Murthy', '9393012345', 'Dr. VS Krishna College Road, MVP Colony', '530001', 'Visakhapatnam', 'Andhra Pradesh', 'home', 1948.00, 'dispatched', 'paid', 'call_center', 'Dispatched via morning transport.', NOW() - INTERVAL 6 HOUR),
('ord-20260714-010', NULL, 'Harish Raju', '9849112233', 'Majestic Bus Stand RTC Cargo Point', '560001', 'Bengaluru (Majestic RTC Cargo)', 'Karnataka', 'rtc', 1099.00, 'dispatched', 'paid', 'whatsapp', 'Bus number AP 05 Z 1234.', NOW() - INTERVAL 7 HOUR),
('ord-20260714-011', 'cust-user-001-uuid', 'Ramesh Varma', '9876543210', 'Flat 302, Godavari Towers, Danavaipeta', '533101', 'Rajahmundry', 'Andhra Pradesh', 'home', 1099.00, 'delivered', 'paid', 'website', 'Delivered morning 10 AM.', NOW() - INTERVAL 8 HOUR);

-- Yesterday's Orders (Delivered / Dispatched)
INSERT IGNORE INTO orders (id, user_id, ship_full_name, ship_phone, ship_address_line, ship_pin_code, ship_city, ship_state, delivery_type, total_amount, status, payment_status, source, notes, created_at) VALUES
('ord-20260713-001', 'cust-user-002-uuid', 'Priya Reddy', '9988776655', 'Villa 14, Konaseema Greens, Ubalanka Road', '533216', 'Ubalanka', 'Andhra Pradesh', 'home', 1099.00, 'delivered', 'paid', 'website', NULL, NOW() - INTERVAL 1 DAY - INTERVAL 2 HOUR),
('ord-20260713-002', NULL, 'Kiran Raju', '9123456780', 'Main Bazaar, Near Mandapam', '533201', 'Ravulapalem', 'Andhra Pradesh', 'home', 899.00, 'delivered', 'paid', 'call_center', NULL, NOW() - INTERVAL 1 DAY - INTERVAL 4 HOUR),
('ord-20260713-003', NULL, 'Srinivas Goud', '9848099887', 'MGBS RTC Cargo Parcel Counter', '500001', 'Hyderabad (MGBS RTC Cargo)', 'Telangana', 'rtc', 1998.00, 'delivered', 'paid', 'whatsapp', 'Parcel collected by customer.', NOW() - INTERVAL 1 DAY - INTERVAL 5 HOUR),
('ord-20260713-004', NULL, 'Chandrasekhar V', '9333012345', 'Koyambedu Bus Stand RTC Parcel Point', '600001', 'Chennai (Koyambedu RTC Cargo)', 'Tamil Nadu', 'rtc', 999.00, 'delivered', 'paid', 'website', NULL, NOW() - INTERVAL 1 DAY - INTERVAL 6 HOUR);

-- Earlier Last 7 Days Orders
INSERT IGNORE INTO orders (id, user_id, ship_full_name, ship_phone, ship_address_line, ship_pin_code, ship_city, ship_state, delivery_type, total_amount, status, payment_status, source, notes, created_at) VALUES
('ord-20260712-001', NULL, 'Vara Prasad Rao', '9666012345', 'Sanivarapupeta, Near Railway Station', '534001', 'Eluru', 'Andhra Pradesh', 'home', 1748.00, 'delivered', 'paid', 'call_center', NULL, NOW() - INTERVAL 2 DAY),
('ord-20260711-001', NULL, 'Naga Raju', '9444012345', 'Brodipet 4th Line', '522001', 'Guntur', 'Andhra Pradesh', 'home', 899.00, 'delivered', 'paid', 'website', NULL, NOW() - INTERVAL 3 DAY),
('ord-20260710-001', 'cust-user-001-uuid', 'Ramesh Varma', '9876543210', 'Flat 302, Godavari Towers, Danavaipeta', '533101', 'Rajahmundry', 'Andhra Pradesh', 'home', 1898.00, 'delivered', 'paid', 'whatsapp', NULL, NOW() - INTERVAL 4 DAY),
('ord-20260709-001', NULL, 'Divya Prasad', '9700112233', 'High School Road, Near Clock Tower', '533255', 'Amalapuram', 'Andhra Pradesh', 'home', 749.00, 'delivered', 'paid', 'website', NULL, NOW() - INTERVAL 5 DAY),
('ord-20260708-001', NULL, 'Anitha Sharma', '9000112233', 'RTC Cargo Counter Madhapur Bus Depot', '500081', 'Hyderabad (Madhapur RTC Cargo)', 'Telangana', 'rtc', 2048.00, 'delivered', 'paid', 'call_center', NULL, NOW() - INTERVAL 6 DAY);

-- ==========================================
-- 6. SEED ORDER ITEMS
-- ==========================================
INSERT IGNORE INTO order_items (id, order_id, product_name, quantity) VALUES
-- ord-20260714-001 (Ramesh Varma today pending) -> Pulasa Curry x 1, Royyala Iguru x 1
('item-714-001a', 'ord-20260714-001', 'Pulasa Curry', 1),
('item-714-001b', 'ord-20260714-001', 'Royyala Iguru', 1),
-- ord-20260714-002 (Bhavani Shankar today pending) -> Pulasa Curry x 1
('item-714-002a', 'ord-20260714-002', 'Pulasa Curry', 1),
-- ord-20260714-003 (Anitha Sharma today pending) -> Royyala Iguru x 1, Korameenu Pulusu x 1
('item-714-003a', 'ord-20260714-003', 'Royyala Iguru', 1),
('item-714-003b', 'ord-20260714-003', 'Korameenu Pulusu', 1),
-- ord-20260714-004 (Priya Reddy today pending) -> Royyala Vepudu x 1, Godavari Peetala Kura x 1
('item-714-004a', 'ord-20260714-004', 'Royyala Vepudu', 1),
('item-714-004b', 'ord-20260714-004', 'Godavari Peetala Kura', 1),
-- ord-20260714-005 (Srinivas Goud today confirmed) -> Pulasa Curry x 2
('item-714-005a', 'ord-20260714-005', 'Pulasa Curry', 2),
-- ord-20260714-006 (Venkat Rao today confirmed) -> Royyala Iguru x 1
('item-714-006a', 'ord-20260714-006', 'Royyala Iguru', 1),
-- ord-20260714-007 (Swathi Reddy today preparing) -> Korameenu Pulusu x 1, Bommidaayala Pulusu x 1
('item-714-007a', 'ord-20260714-007', 'Korameenu Pulusu', 1),
('item-714-007b', 'ord-20260714-007', 'Bommidaayala Pulusu', 1),
-- ord-20260714-008 (Lakshmi Narayana today preparing) -> Pulasa Curry x 1
('item-714-008a', 'ord-20260714-008', 'Pulasa Curry', 1),
-- ord-20260714-009 (Radha Krishna today dispatched) -> Pandugappa Curry x 1, Godavari Peetala Kura x 1
('item-714-009a', 'ord-20260714-009', 'Pandugappa Curry', 1),
('item-714-009b', 'ord-20260714-009', 'Godavari Peetala Kura', 1),
-- ord-20260714-010 (Harish Raju today dispatched) -> Pulasa Curry x 1
('item-714-010a', 'ord-20260714-010', 'Pulasa Curry', 1),
-- ord-20260714-011 (Ramesh Varma today delivered) -> Pulasa Curry x 1
('item-714-011a', 'ord-20260714-011', 'Pulasa Curry', 1),
-- Yesterday's order items
('item-713-001a', 'ord-20260713-001', 'Pulasa Curry', 1),
('item-713-002a', 'ord-20260713-002', 'Royyala Iguru', 1),
('item-713-003a', 'ord-20260713-003', 'Pulasa Curry', 1),
('item-713-003b', 'ord-20260713-003', 'Royyala Iguru', 1),
('item-713-004a', 'ord-20260713-004', 'Pandugappa Curry', 1),
-- Last 7 days items
('item-712-001a', 'ord-20260712-001', 'Royyala Vepudu', 1),
('item-712-001b', 'ord-20260712-001', 'Vanjiram Fry', 1),
('item-711-001a', 'ord-20260711-001', 'Royyala Iguru', 1),
('item-710-001a', 'ord-20260710-001', 'Godavari Peetala Kura', 2),
('item-709-001a', 'ord-20260709-001', 'Gondara Pulusu', 1),
('item-708-001a', 'ord-20260708-001', 'Pulasa Curry', 1),
('item-708-001b', 'ord-20260708-001', 'Godavari Peetala Kura', 1);
