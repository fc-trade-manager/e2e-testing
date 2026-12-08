import { test, expect, expectNoHorizontalScroll, cardsFor } from '../fixtures/test'
import { AlertsPage } from '../pages/alerts.page'
import { WatchlistPage } from '../pages/watchlist.page'
import { Layout } from '../pages/layout.page'

// requires the API in test mode: PriceAlert__CheckIntervalSeconds=5 and PriceSimulation__Enabled=false
test.describe('E2E-04 Price alert', () => {
  test('empty list, alert for price below the target, mark as read, no duplicate', async ({ page, user, api, cards }) => {
    const [card] = cardsFor(cards, 20, 1)
    const alerts = new AlertsPage(page)
    const watch = new WatchlistPage(page)
    const layout = new Layout(page)

    // initial empty state
    await alerts.goto()
    await expect(alerts.empty).toBeVisible()
    await expectNoHorizontalScroll(page)

    // current price above the buy target, then add to watchlist via UI
    await api.addPrice(user.auth, card.id, 50_000)
    await watch.goto()
    await watch.add(card.name, 40_000, 90_000)
    await expect(watch.row(card.name)).toBeVisible()

    // price below the buy target (via API)
    await api.addPrice(user.auth, card.id, 35_000)

    // the job runs every 5 s; poll up to 30 s
    await expect
      .poll(async () => (await api.alerts(user.auth)).filter((a) => a.cardName === card.name).length, { timeout: 30_000, intervals: [1_000] })
      .toBe(1)

    await alerts.goto()
    const item = alerts.forCard(card.name)
    await expect(item).toHaveCount(1)
    await expect(item).toHaveAttribute('data-alert-kind', 'buy')
    await expect(item).toHaveAttribute('data-read', 'false')
    await expect(item.getByTestId('alert-price')).toHaveText('35,000')
    await expect(layout.unreadBadge).toHaveText('1')

    // mark as read removes the highlight
    await item.getByTestId('alert-mark-read').click()
    await expect(item).toHaveAttribute('data-read', 'true')
    await expect(layout.unreadBadge).toHaveCount(0)
    await alerts.tab('unread')
    await expect(alerts.empty).toBeVisible()

    // no duplicate: wait for another job cycle and check that it remains 1
    await expect
      .poll(async () => (await api.alerts(user.auth)).filter((a) => a.cardName === card.name).length, { timeout: 12_000, intervals: [2_000] })
      .toBe(1)
    await page.reload()
    await alerts.tab('all')
    await expect(alerts.forCard(card.name)).toHaveCount(1)
  })
})
