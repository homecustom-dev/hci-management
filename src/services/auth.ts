import api, { getCsrfCookie } from "./api";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface Area {
  id: number;
  code: string;
  name: string;
}

export interface Branch {
  id: number;
  area_id: number;
  code: string;
  name: string;
}

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  is_active: boolean;

  area_id: number | null;
  branch_id: number | null;

  area?: Area | null;
  branch?: Branch | null;

  roles: string[];
  permissions: string[];

  created_at?: string;
}

export interface LoginResponse {
  message: string;
  user: AuthUser;
}

export interface MeResponse {
  user: AuthUser;
}

export async function login(
  payload: LoginPayload
) {
  await getCsrfCookie();

  return api.post<LoginResponse>(
    "/login",
    payload
  );
}

export async function getCurrentUser(): Promise<AuthUser> {
  const response = await api.get<MeResponse>("/me");

  return response.data.user;
}

export async function logout() {
  return api.post("/logout");
}