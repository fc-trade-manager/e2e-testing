import { test, expect, expectNoHorizontalScroll, cardsFor } from '../fixtures/test'
import { TradesPage } from '../pages/trades.page'
import { DashboardPage } from '../pages/dashboard.page'

// purchases: 1 unit at 10,000 and 1 unit at 20,000 (average cost 15,000). Sale: 1 unit at 30,000.
test.describe('E2E-03 Trades and dashboard', () => {
  test('2 purchases, 1 sale, invalid sale, delete purchase, and dashboard', async ({ page, user, cards, isMobile }) => {
    const [card] = cardsFor(cards, 10, 1)
    const trades = new TradesPage(page)
    const dash = new DashboardPage(page)

    // dashboard empty state (RNF07)
    await dash.goto()
    await expect(dash.totalProfit).toContainText('0')
    await expect(page.getByTestId('dashboard-open-positions').getByTestId('empty-state')).toBeVisible()

    await trades.goto()
    // 2 purchases: 1 unit at 10,000 and 1 unit at 20,000 => average cost 15,000
    await trades.register('buy', card.name, 10_000, 1)
    await expect(trades.rowsOfType('buy')).toHaveCount(0) // tab "Completed" still empty
    await trades.tab('all')
    await expect(trades.rowsOfType('buy')).toHaveCount(1)
    await trades.register('buy', card.name, 20_000, 1)
    await expect(trades.rowsOfType('buy')).toHaveCount(2)

    // invalid sale: more than owned (2 in inventory)
    await trades.register('sell', card.name, 30_000, 5)
    await expect(trades.formError).toBeVisible()
    await expect(trades.rowsOfType('sell')).toHaveCount(0)
    await page.getByTestId('trade-cancel').click()

    // valid sale: 1 unit at 30,000 => fee 5% = 1,500; net 28,500; profit 28,500 − 15,000 = 13,500
    await trades.register('sell', card.name, 30_000, 1)
    await expect(trades.rowsOfType('sell')).toHaveCount(1)
    await trades.tab('completed')
    const sale = page.locator('[data-testid="trade-row"][data-trade-type="sell"]')
    await expect(sale.getByTestId('trade-profit')).toContainText('13,500')

    // open position: 1 unit remains at an average cost of 15,000
    await trades.tab('open')
    await expect(trades.position(card.name).getByTestId('position-qty')).toHaveText('1')
    await expect(trades.position(card.name).getByTestId('position-avg-buy')).toHaveText('15,000')

    // deletes a purchase (the "all" list is sorted from newest to oldest)
    await trades.tab('all')
    await trades.deleteFirst('buy')
    await expect(trades.rowsOfType('buy')).toHaveCount(1)

    // dashboard reflects profit and open position (values recalculated by the backend)
    await dash.goto()
    await expect(dash.totalProfit).not.toContainText('No sales yet')
    await expect(dash.openPositions).toBeVisible()
    await expect(page.getByTestId('dashboard-recent-trades')).toBeVisible()
    if (isMobile) {
      test.info().annotations.push({ type: 'known-issue', description: 'Rolagem horizontal em 360 px (front ainda não responsivo)' })
    } else {
      await expectNoHorizontalScroll(page)
    }
  })
})
