import { Page, expect } from '@playwright/test'

export class MarketPage {
  constructor(private page: Page) {}

  async goto() { await this.page.goto('/market') }
  get rows() { return this.page.getByTestId('market-row') }
  get empty() { return this.page.getByTestId('empty-state') }

  async search(term: string) { await this.page.getByTestId('market-search').fill(term) }
  async filterRarity(value: string) { await this.page.getByTestId('market-rarity').selectOption(value) }
  async filterPosition(value: string) { await this.page.getByTestId('market-position').selectOption(value) }

  row(name: string) { return this.page.locator(`[data-testid="market-row"][data-card-name="${name}"]`) }

  async expectEmpty() {
    await expect(this.empty).toBeVisible()
    await expect(this.rows).toHaveCount(0)
  }
}
