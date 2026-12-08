import { test as base, expect, Page } from '@playwright/test'
import { Api, AuthResponse, CardInfo, TestUser, uniqueUser } from './api'

// same format as src/lib/session.ts writes to localStorage['fc.session']
export function sessionFrom(auth: AuthResponse) {
  return {
    token: auth.token,
    refreshToken: auth.refreshToken,
    expiresAt: auth.expiresAt,
    remember: true,
    user: { id: auth.userId, email: auth.email, username: auth.username, displayName: auth.displayName },
  }
}

export async function injectSession(page: Page, session: ReturnType<typeof sessionFrom>) {
  await page.addInitScript((s) => {
    // only inject if there is no session yet (allows the front to renew/clear without being overwritten)
    if (!localStorage.getItem('fc.session')) localStorage.setItem('fc.session', JSON.stringify(s))
  }, session)
}

type Fixtures = {
  api: Api
  // new user, created via API, already authenticated in the browser (localStorage)
  user: { creds: TestUser; auth: AuthResponse }
  // catalog cards with guaranteed initial price.
  cards: CardInfo[]
  // no session: user created via API, but the browser is NOT logged in (E2E-01)
  freshUser: { creds: TestUser; auth: AuthResponse }
}

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => use(new Api(request)),

  freshUser: async ({ api }, use) => {
    const creds = uniqueUser()
    const auth = await api.register(creds)
    await use({ creds, auth })
  },

  user: async ({ api, page }, use) => {
    const creds = uniqueUser()
    const auth = await api.register(creds)
    await injectSession(page, sessionFrom(auth))
    await use({ creds, auth })
  },

  cards: async ({ api, freshUser }, use) => {
    const list = await api.cards(freshUser.auth)
    expect(list.length, 'catálogo vazio: rode o seed da API').toBeGreaterThanOrEqual(3)
    await use(list)
  },
})

// exclusive cards for this test: base per spec + offset per worker (avoids global price collision)
export function cardsFor(cards: CardInfo[], base: number, count: number): CardInfo[] {
  const start = base + test.info().parallelIndex * count
  return cards.slice(start, start + count)
}

export { expect }

// RNF06: no horizontal scroll on the page.
export async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, 'rolagem horizontal na página').toBeLessThanOrEqual(0)
}

export const isMobile = (viewport: { width: number } | null | undefined) => !!viewport && viewport.width <= 400
