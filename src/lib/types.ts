export type UserRole = "ADMIN" | "CASHIER";

export type ApiResponse<T> = {
  success: boolean;
  message: string | string[];
  data: T | null;
};

export type ApiPaginatedResponse<T> = ApiResponse<T[]> & {
  meta: PaginationMeta;
};

export type ApiError = {
  message: string;
  status?: number;
};

export type PaginatedResponse<T> = {
  data: T[];
  meta: PaginationMeta;
};

export type PaginationMeta = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
};

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Category = {
  id: string;
  name: string;
  createdAt: string;
  updatedAt: string;
};

export type Menu = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  isAvailable: boolean;
  categoryId: string;
  category: Category;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export type Settings = {
  id: string;
  taxEnabled: boolean;
  taxPercentage: number;
  updatedAt: string;
};

export type OrderStatus = "PENDING" | "COMPLETED" | "CANCELLED";

export type OrderItem = {
  id: string;
  orderId: string;
  menuId: string;
  menuNameSnapshot: string;
  priceSnapshot: number;
  quantity: number;
  subtotal: number;
  notes: string | null;
};

export type Order = {
  id: string;
  orderNumber: string;
  cashierId: string;
  cashier: User;
  subtotal: number;
  taxAmount: number;
  taxPercentageSnapshot: number;
  total: number;
  status: OrderStatus;
  items: OrderItem[];
  createdAt: string;
  updatedAt: string;
};

export type LoginResponse = {
  accessToken: string;
  user: User;
};

export type CreateOrderPayload = {
  items: Array<{
    menuId: string;
    quantity: number;
    notes?: string;
  }>;
};

export type FindOrdersQuery = {
  page?: number;
  limit?: number;
  createdAt?: string;
};
