import { Page, expect } from '@playwright/test'

export class TradesPage {
  constructor(private page: Page) {}

  async goto() { await this.page.goto('/trades') }
  get formError() { return this.page.getByTestId('form-error') }

  async tab(id: 'completed' | 'open' | 'all') { await this.page.getByTestId(`trades-tab-${id}`).click() }

  // registers a trade via the "New trade" form.
  async register(side: 'buy' | 'sell', cardName: string, price: number, quantity: number) {
    await this.page.getByTestId('trades-new-button').click()
    const form = this.page.getByTestId('trade-form')
    await form.getByTestId(`trade-side-${side}`).click()
    await form.getByTestId('card-picker-input').fill(cardName)
    await form.getByTestId('card-picker-option').filter({ hasText: cardName }).first().click()
    await form.getByTestId('trade-price-input').fill(String(price))
    await form.getByTestId('trade-quantity-input').fill(String(quantity))
    await form.getByTestId('trade-submit').click()
  }

  rowsOfType(type: 'buy' | 'sell') { return this.page.locator(`[data-testid="trade-row"][data-trade-type="${type}"]`) }
  position(name: string) { return this.page.locator(`[data-testid="position-row"][data-card-name="${name}"]`) }

  async deleteFirst(type: 'buy' | 'sell') {
    this.page.once('dialog', (d) => d.accept())
    await this.rowsOfType(type).first().getByTestId('trade-delete').click()
  }
}
