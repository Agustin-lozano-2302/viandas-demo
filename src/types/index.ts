export type AdminRole = 'SUPER_ADMIN' | 'LOGISTICS' | 'KITCHEN'
export type DishCategory = 'MAIN' | 'DESSERT' | 'SNACK' | 'BEVERAGE' | (string & {})
export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'DELIVERED' | 'CANCELLED'
export type DeliveryStatus = 'EMBOLSADO' | 'ENTREGADO' | 'AUSENTE' | 'RECHAZADO'
export type NotificationStatus = 'SENT' | 'DELIVERED' | 'READ' | 'FAILED'

export interface AdminUser {
  id: string
  email: string
  role: AdminRole
  full_name: string
  created_at: string
}

export interface Company {
  id: string
  name: string
  slug: string
  company_code: string | null
  active: boolean
  created_at: string
}

export interface Employee {
  id: string
  company_id: string
  dni: string
  full_name: string
  email: string | null
  active: boolean
  created_at: string
}

export interface Dish {
  id: string
  name: string
  description: string | null
  photo_url: string | null
  price: number
  category: DishCategory
  allergen_tags: string[]
  kcal: number | null
  protein_g: number | null
  carbs_g: number | null
  fat_g: number | null
  protein_pct: number
  vegetables_pct: number
  carbs_pct: number
  inventory: number
  deleted_at: string | null
  created_at: string
}

export interface DailyMenu {
  id: string
  date: string
  dish_id: string
  created_at: string
  dish?: Dish
}

export interface LogisticsConfig {
  id: string
  day_of_week: number
  cutoff_time: string
  is_operational: boolean
}

export interface GlobalSettings {
  id: boolean
  booking_window_days: number
}

export interface Order {
  id: string
  employee_id: string
  daily_menu_id: string
  date: string
  status: OrderStatus
  packed_at: string | null
  delivery_status: DeliveryStatus | null
  dish_name: string | null
  dish_price: number | null
  created_at: string
}

export interface NotificationSettings {
  id: string
  enabled: boolean
  template_order_confirmed: string
  template_order_reminder: string
  template_order_delivered: string
  created_at: string
}

export interface NotificationLog {
  id: string
  employee_id: string | null
  template_name: string
  message: string
  phone: string | null
  status: NotificationStatus
  error_message: string | null
  sent_at: string
}
