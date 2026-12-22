import axios, { AxiosError } from "axios";
import { clearSession, getToken } from "@/lib/auth";
import type {
  ApiError,
  ApiPaginatedResponse,
  ApiResponse,
  Category,
  CreateOrderPayload,
  FindOrdersQuery,
  LoginResponse,
  Menu,
  Order,
  OrderStatus,
  Settings,
  User,
  UserRole,
} from "@/lib/types";

const baseURL = process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:5001";

export const apiClient = axios.create({
  baseURL,
  timeout: 12000,
});

apiClient.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<ApiResponse<null>>) => {
    if (error.response?.status === 401) clearSession();
    return Promise.reject(toApiError(error));
  },
);

function toApiError(error: AxiosError<ApiResponse<null>>): ApiError {
  const message = error.response?.data?.message ?? error.message;
  return {
    message: Array.isArray(message) ? message.join(". ") : message,
    status: error.response?.status,
  };
}

async function unwrap<T>(request: Promise<{ data: ApiResponse<T> }>) {
  const response = await request;
  return response.data.data as T;
}

async function unwrapPaginated<T>(request: Promise<{ data: ApiPaginatedResponse<T> }>) {
  const response = await request;
  return {
    data: response.data.data ?? [],
    meta: response.data.meta ?? {
      page: 1,
      limit: 10,
      total: 0,
      totalPages: 1,
    },
  };
}

export const authApi = {
  login: (payload: { email: string; password: string }) =>
    unwrap<LoginResponse>(apiClient.post("/auth/login", payload)),
};

export const categoriesApi = {
  list: () => unwrap<Category[]>(apiClient.get("/categories")),
  create: (payload: { name: string }) =>
    unwrap<Category>(apiClient.post("/categories", payload)),
  update: (id: string, payload: { name?: string }) =>
    unwrap<Category>(apiClient.patch(`/categories/${id}`, payload)),
  remove: (id: string) =>
    unwrap<{ id: string }>(apiClient.delete(`/categories/${id}`)),
};

export const menusApi = {
  uploadImage: async (id: string, file: File) => {
    const body = new FormData();
    body.append("file", file);
    await apiClient.post(`/menus/${id}/image`, body, { timeout: 60000 });
  },
  list: (page = 1, categoryId?: string, signal?: AbortSignal, search?: string) =>
    unwrapPaginated<Menu>(apiClient.get("/menus", { params: { page, categoryId, search }, signal })),
  create: (payload: {
    name: string;
    description?: string;
    price: number;
    imageUrl?: string;
    isAvailable?: boolean;
    categoryId: string;
  }) => unwrap<Menu>(apiClient.post("/menus", payload)),
  update: (
    id: string,
    payload: Partial<{
      name: string;
      description: string;
      price: number;
      imageUrl: string;
      isAvailable: boolean;
      categoryId: string;
    }>,
  ) => unwrap<Menu>(apiClient.patch(`/menus/${id}`, payload)),
  remove: (id: string) =>
    unwrap<{ id: string }>(apiClient.delete(`/menus/${id}`)),
};

export const ordersApi = {
  pendingCount: () =>
    unwrap<{ count: number }>(apiClient.get("/orders/pending/count")),
  list: (params?: FindOrdersQuery) =>
    unwrapPaginated<Order>(apiClient.get("/orders", { params })),
  create: (payload: CreateOrderPayload) =>
    unwrap<Order>(apiClient.post("/orders", payload)),
  updateStatus: (id: string, status: OrderStatus) =>
    unwrap<Order>(apiClient.patch(`/orders/${id}/status`, { status })),
};

export const settingsApi = {
  get: () => unwrap<Settings>(apiClient.get("/settings")),
  update: (payload: { taxEnabled?: boolean; taxPercentage?: number }) =>
    unwrap<Settings>(apiClient.patch("/settings", payload)),
};

export const usersApi = {
  list: () => unwrap<User[]>(apiClient.get("/users")),
  create: (payload: {
    name: string;
    email: string;
    password: string;
    role?: UserRole;
  }) => unwrap<User>(apiClient.post("/users", payload)),
  update: (
    id: string,
    payload: Partial<{
      name: string;
      email: string;
      password: string;
      role: UserRole;
    }>,
  ) => unwrap<User>(apiClient.patch(`/users/${id}`, payload)),
};
