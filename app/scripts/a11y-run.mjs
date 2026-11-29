// Accessibility check (axe-core, WCAG 2.2 AA tags) on the pinned page list. Bot UA so nothing is counted.
import { chromium } from 'playwright'
import { AxeBuilder } from '@axe-core/playwright'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PAGES_PATH } from './a11y-judge.mjs'

const HERE = path.dirname(fileURLToPath(import.meta.url))

export function loadA11yPages() {
  const text = fs.readFileSync(PAGES_PATH, 'utf8')
  return { text, spec: JSON.parse(text) }
}

function nodeTarget(node) {
  return (node?.target || []).join(' ')
}

function record(report, result, pageUrl, viewport, style) {
  for (const v of result.violations) {
    const nodeImpacts = (v.nodes || []).map((n) => n.impact)
    const impact = ['critical', 'serious', 'moderate', 'minor'].find((name) => name === v.impact || nodeImpacts.includes(name)) || v.impact || 'unknown'
    const sample = v.nodes?.[0]
    report.violations.push({
      id: v.id,
      impact,
      help: v.help,
      page: pageUrl,
      viewport,
      nodes: v.nodes?.length || 0,
      target: nodeTarget(sample),
    })
    report.violationTypes += 1
    if (style === 'desktop') {
      const extra = sample?.any?.[0]?.message ? ` | ${sample.any[0].message.slice(0, 140)}` : ''
      console.log(`   [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${nodeTarget(sample)}${extra}`)
    } else if (style === 'mobile') {
      console.log(`FAIL ${pageUrl} @375 [${v.impact}] ${v.id} (${v.nodes.length}) e.g. ${nodeTarget(sample)}`)
    } else if (style === 'menu') {
      console.log(`FAIL menu-open ${v.id}`)
    } else if (style === 'signed-in') {
      const extra = sample?.any?.[0]?.message ? ` | ${sample.any[0].message.slice(0, 140)}` : ''
      console.log(`   [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length}) e.g. ${nodeTarget(sample)}${extra}`)
    }
  }
}

function readCredentials() {
  const credPath = path.join(HERE, '..', '.local-admin-credentials')
  if (!fs.existsSync(credPath)) {
    throw new Error('The local admin credentials file is missing, so the signed-in pages were not checked.')
  }
  return Object.fromEntries(fs.readFileSync(credPath, 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/s).slice(0, 2)))
}

export async function runA11y({ announce = true } = {}) {
  const { spec } = loadA11yPages()
  const pages = spec.pages.concat(process.env.TBI_WEIGHT_EXPLORER ? ['/method/explore'] : [])
  const report = {
    violations: [],
    reflow: [],
    errors: [],
    violationTypes: 0,
    menuOpened: false,
    noindex: false,
    pagesChecked: 0,
  }
  const browser = await chromium.launch()
  try {
    const ctx = await browser.newContext({ userAgent: spec.userAgent })
    for (const u of pages) {
      const page = await ctx.newPage()
      try {
        const response = await page.goto(spec.base + u, { waitUntil: 'networkidle', timeout: 60000 })
        if (u === '/' && response) report.noindex = /noindex/i.test(response.headers()['x-robots-tag'] || '')
        const result = await new AxeBuilder({ page }).withTags(spec.tags).analyze()
        console.log(`${result.violations.length ? 'FAIL' : 'ok  '} ${u}`)
        record(report, result, u, 'desktop', 'desktop')
        report.pagesChecked += 1
      } catch (err) {
        report.errors.push({ page: u, viewport: 'desktop', message: String(err.message || err) })
        report.violationTypes += 1
        console.log(`FAIL ${u} could not be checked`)
      }
      await page.close()
    }

    const mobile = await browser.newContext({
      userAgent: spec.userAgent,
      viewport: { width: spec.mobileWidth, height: 800 },
    })
    for (const u of pages) {
      const page = await mobile.newPage()
      try {
        await page.goto(spec.base + u, { waitUntil: 'networkidle', timeout: 60000 })
        const width = await page.evaluate(() => document.documentElement.scrollWidth)
        if (width > spec.mobileWidth) {
          report.reflow.push({ page: u, width })
          report.violationTypes += 1
          console.log(`FAIL ${u} reflow: page is ${width}px wide at ${spec.mobileWidth}px`)
        }
        const result = await new AxeBuilder({ page }).withTags(spec.tags).analyze()
        record(report, result, u, '375', 'mobile')
        if (u === '/') {
          await page.click('.menu-btn')
          const visible = await page.isVisible('#main-nav a[href="/method"]')
          report.menuOpened = visible === true
          if (!visible) {
            report.violationTypes += 1
            console.log('FAIL mobile menu does not open')
          }
          const open = await new AxeBuilder({ page }).analyze()
          record(report, open, u, '375-menu', 'menu')
        }
        report.pagesChecked += 1
      } catch (err) {
        report.errors.push({ page: u, viewport: '375', message: String(err.message || err) })
        report.violationTypes += 1
        console.log(`FAIL ${u} @375 could not be checked`)
      }
      await page.close()
    }
    await mobile.close()
    if (announce) console.log('reflow + axe at 375px checked')

    const cred = readCredentials()
    const login = await ctx.newPage()
    await login.goto(spec.base + '/login', { waitUntil: 'networkidle', timeout: 60000 })
    await login.fill('[name=email]', cred.email)
    await login.fill('[name=password]', cred.password)
    await login.click('button:has-text("Sign in")')
    await login.waitForTimeout(1500)
    await login.close()
    for (const u of spec.signedIn) {
      const page = await ctx.newPage()
      try {
        await page.goto(spec.base + u, { waitUntil: 'networkidle', timeout: 60000 })
        const result = await new AxeBuilder({ page }).withTags(spec.tags).analyze()
        console.log(`${result.violations.length ? 'FAIL' : 'ok  '} ${u} (signed in)`)
        record(report, result, u, 'signed-in', 'signed-in')
        report.pagesChecked += 1
      } catch (err) {
        report.errors.push({ page: u, viewport: 'signed-in', message: String(err.message || err) })
        report.violationTypes += 1
        console.log(`FAIL ${u} (signed in) could not be checked`)
      }
      await page.close()
    }
    await ctx.close()
  } finally {
    await browser.close()
  }
  if (announce) console.log(report.violationTypes ? `a11y: ${report.violationTypes} violation types` : 'a11y: no violations')
  return report
}
