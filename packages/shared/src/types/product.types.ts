// Product & Consumption Types
export interface Product {
  id: string
  name: string
  nameEn?: string
  description?: string
  price: number
  unit: string
  category: string
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface Consumption {
  id: string
  bookingId: string
  productId: string
  product?: Product
  quantity: number
  unitPrice: number
  totalPrice: number
  createdAt: string
}
