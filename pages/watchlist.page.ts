import { Page, expect } from '@playwright/test'

export class WatchlistPage {
  constructor(private page: Page) {}

  async goto() { await this.page.goto('/watchlist') }
  get rows() { return this.page.getByTestId('watchlist-row') }
  row(name: string) { return this.page.locator(`[data-testid="watchlist-row"][data-card-name="${name}"]`) }
  get empty() { return this.page.getByTestId('empty-state') }
  get formError() { return this.page.getByTestId('form-error') }

  // opens the form, chooses the card via the picker, and submits the targets.
  async add(cardName: string, buy: number, sell: number) {
    await this.page.getByTestId('watchlist-add-button').click()
    const form = this.page.getByTestId('targets-form')
    await form.getByTestId('card-picker-input').fill(cardName)
    await form.getByTestId('card-picker-option').filter({ hasText: cardName }).first().click()
    await form.getByTestId('targets-buy-input').fill(String(buy))
    await form.getByTestId('targets-sell-input').fill(String(sell))
    await form.getByTestId('targets-submit').click()
  }

  async sortBy(value: 'name' | 'price' | 'change') {
    await this.page.getByTestId('watchlist-sort').selectOption(value)
  }

  // names in the order they appear in the table.
  async names(): Promise<string[]> {
    return this.rows.evaluateAll((els) => els.map((e) => e.getAttribute('data-card-name') ?? ''))
  }
}
