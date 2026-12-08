import { APIRequestContext, expect } from '@playwright/test'

export const API_URL = process.env.API_URL ?? 'http://localhost:5041'

export interface AuthResponse {
  userId: string
  email: string
  username: string
  displayName: string
  token: string
  refreshToken: string
  expiresAt: string
}

export interface TestUser {
  email: string
  username: string
  displayName: string
  password: string
}

export interface CardInfo {
  id: string
  name: string
  rarity: string
  position: string
}

let counter = 0
export function uniqueUser(prefix = 'e2e'): TestUser {
  const id = `${Date.now().toString(36)}${(counter++).toString(36)}${Math.random().toString(36).slice(2, 6)}`
  return {
    email: `${prefix}.${id}@e2e.test`,
    username: `${prefix}${id}`.slice(0, 20),
    displayName: `E2E ${id}`,
    password: 'Passw0rd!e2e',
  }
}

export class Api {
  constructor(private request: APIRequestContext) {}

  async register(user: TestUser): Promise<AuthResponse> {
    const res = await this.request.post(`${API_URL}/api/auth/register`, { data: user })
    expect(res.status(), await res.text()).toBe(201 === res.status() ? 201 : 200)
    return res.json()
  }

  async logout(refreshToken: string) {
    const res = await this.request.post(`${API_URL}/api/auth/logout`, { data: { refreshToken } })
    expect(res.ok()).toBeTruthy()
  }

  private headers(auth: AuthResponse) {
    return { Authorization: `Bearer ${auth.token}` }
  }

  // list catalog cards. No name = first page.
  async cards(auth: AuthResponse, params: Record<string, string | number> = {}): Promise<CardInfo[]> {
    const qs = new URLSearchParams({ pageSize: '50', ...Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])) })
    const res = await this.request.get(`${API_URL}/api/cards?${qs}`, { headers: this.headers(auth) })
    expect(res.ok()).toBeTruthy()
    const body = await res.json()
    return body.items ?? body.data ?? body
  }

  async addPrice(auth: AuthResponse, cardId: string, price: number) {
    const res = await this.request.post(`${API_URL}/api/cards/${cardId}/prices`, { headers: this.headers(auth), data: { price } })
    expect(res.ok(), await res.text()).toBeTruthy()
  }

  async addToWatchlist(auth: AuthResponse, cardId: string, targetBuyPrice: number, targetSellPrice: number) {
    const res = await this.request.post(`${API_URL}/api/watchlist`, {
      headers: this.headers(auth),
      data: { cardId, targetBuyPrice, targetSellPrice },
    })
    expect(res.ok(), await res.text()).toBeTruthy()
    return res.json()
  }

  async alerts(auth: AuthResponse): Promise<Array<{ id: string; kind: string; cardName: string; readAt: string | null }>> {
    const res = await this.request.get(`${API_URL}/api/alerts`, { headers: this.headers(auth) })
    expect(res.ok()).toBeTruthy()
    return res.json()
  }
}
