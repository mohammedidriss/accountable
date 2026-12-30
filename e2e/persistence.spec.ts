import { copyFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { dialog, names } from './helpers/app'
import { OWN_APP, startOwnApp } from './helpers/ownApp'
import { expect, runCommand, test } from './helpers/test'

const database = join(mkdtempSync(join(tmpdir(), 'accountable-e2e-own-')), 'test.db')
let stop: () => Promise<void> = async () => {}
test.afterAll(() => stop())

const savedTo = (output: string) => /Backup saved: (.+)/.exec(output)![1]!.trim()

test('data survives a restart, and reset, clear and restore work', async ({ page }) => {
  test.setTimeout(90_000)
  const restart = async (whileStopped = () => {}) => {
    await page.goto('about:blank')
    await stop()
    whileStopped()
    stop = await startOwnApp(database)
  }

  await test.step('a change is still there after a restart', async () => {
    await restart()
    await page.goto(`${OWN_APP}/organizations`)
    await expect(names(page)).toHaveCount(12)
    await page.getByRole('button', { name: 'Add organization' }).click()
    await dialog(page).getByLabel('Name').fill('Zephyr Tools')
    await dialog(page).getByRole('button', { name: 'Add organization' }).click()
    await expect(names(page)).toHaveCount(13)

    await restart()
    await page.goto(`${OWN_APP}/organizations`)
    await expect(names(page).last()).toHaveText('Zephyr Tools')
  })

  let backup = ''
  await test.step('reset, with the app open', async () => {
    backup = savedTo(runCommand('seed', database))
    await page.reload()
    await expect(names(page)).toHaveCount(12)
    await expect(names(page).filter({ hasText: 'Zephyr' })).toHaveCount(0)
  })

  await test.step('clear, with the app open, leaves every screen empty but usable', async () => {
    runCommand('clear', database)
    await page.goto(OWN_APP)
    await expect(page.getByRole('region', { name: 'Follow-ups' })).toContainText('Nothing due')
    for (const section of ['Organizations', 'Contacts', 'Deals']) {
      await page.getByRole('link', { name: section }).click()
      await expect(page.getByRole('main')).toContainText(`No ${section.toLowerCase()} yet`)
    }
    await page.getByRole('link', { name: 'Pipeline' }).click()
    await expect(page.getByRole('button', { name: /^Add a deal in/ })).toHaveCount(6)

    await restart()
    await page.goto(`${OWN_APP}/deals`)
    await expect(page.getByRole('main')).toContainText('No deals yet')
  })

  await test.step('put the backup back, by the steps in docs/STATUS.md', async () => {
    await restart(() => {
      for (const end of ['', '-wal', '-shm']) rmSync(database + end, { force: true })
      copyFileSync(backup, database)
    })
    await page.goto(`${OWN_APP}/organizations`)
    await expect(names(page)).toHaveCount(13)
    await expect(names(page).last()).toHaveText('Zephyr Tools')
  })
})
