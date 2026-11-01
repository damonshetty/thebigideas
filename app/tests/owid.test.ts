import { test } from 'node:test'
import assert from 'node:assert/strict'
import { owidChartUrl } from '../src/lib/owid'
test('OWID embeds are allow-listed to ourworldindata.org/grapher', () => {
  assert.equal(owidChartUrl('https://ourworldindata.org/grapher/life-expectancy?tab=chart&country=GBR&x=<script>'), 'https://ourworldindata.org/grapher/life-expectancy?tab=chart&country=GBR')
  for (const bad of ['http://ourworldindata.org/grapher/x', 'https://evil.ourworldindata.org/grapher/x', 'https://ourworldindata.org.evil.test/grapher/x', 'https://ourworldindata.org:8443/grapher/x',
    'https://u:p@ourworldindata.org/grapher/x', 'https://ourworldindata.org/explorers/co2', 'https://ourworldindata.org/grapher/../admin', 'javascript:alert(1)', 'https://example.test/grapher/x', 42])
    assert.equal(owidChartUrl(bad), null, String(bad))
})
