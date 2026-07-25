export interface Product {
  id: string
  name: string
  telugu_name: string | null
  description: string
  price: number
  unit: string
  image_url: string
  category: 'specialty' | 'curry' | 'fry'
  in_stock: boolean
  seasonal: boolean
  is_hero: boolean
  is_hidden: boolean
  available_from_month: number | null
  available_to_month: number | null
  sort_order: number
  created_at: string
  updated_at: string
}

export interface CartItem {
  product: Product
  quantity: number
}

export interface Address {
  id: string
  user_id: string
  full_name: string
  phone: string
  address_line: string
  pin_code: string
  city: string
  state: string
  is_primary: boolean
  created_at: string
}

export interface Order {
  id: string
  user_id: string
  address_id: string
  ship_full_name: string
  ship_phone: string
  ship_address_line: string
  ship_pin_code: string
  ship_city: string
  ship_state: string
  delivery_type: 'home' | 'rtc'
  total_amount: number
  status: 'pending' | 'confirmed' | 'preparing' | 'dispatched' | 'delivered'
  payment_status: 'pending' | 'paid'
  notes: string | null
  source: 'website' | 'whatsapp' | 'call_center'
  created_at: string
  updated_at: string
}

export interface OrderItem {
  id?: string
  order_id: string
  product_name: string
  quantity: number
  price?: number
  product_id?: string
}

export interface Customer {
  id: string
  phone: string
  name: string
  city: string
  pin_code: string
  total_orders: number
  total_spent: number
  last_order_at: string | null
  first_order_at: string | null
  created_at: string
  updated_at: string
}

export interface Profile {
  id: string
  name: string | null
  phone: string | null
  created_at: string
  updated_at: string
}

export interface PinCode {
  id: string
  pin: string
  delivery_type: 'home' | 'rtc'
  city: string
  state: string
  active: boolean
  created_at: string
}

export interface UserRole {
  role: 'customer' | 'admin'
}

export interface StaffMember {
  user_id: string
  email: string
  name: string
  role: string
  granted_at: string
}
