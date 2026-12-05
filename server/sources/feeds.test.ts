import { describe, it, expect, vi } from 'vitest'
import { createHash } from 'node:crypto'

const { politeFetch } = vi.hoisted(() => ({ politeFetch: vi.fn() }))
vi.mock('../utils/fetch', () => ({ politeFetch }))
vi.mock('../utils/cache', () => ({
  recordAndDiff: () => ({ changed: true }),
  hashContent: (text: string) => createHash('sha256').update(text).digest('hex'),
}))
import { scoutGovUk } from './govuk'
import { scoutUkri } from './ukri'

describe('patched XML parser feed compatibility', () => {
  it('reads Atom attributes, text and multiple entries', async () => {
    politeFetch.mockResolvedValue('<feed><entry><title>AI &amp; research</title><link href="https://www.gov.uk/ai"/><updated>2026-12-01T00:00:00Z</updated><summary>Useful funding</summary></entry><entry><title>Outside</title><link href="https://example.com/"/></entry></feed>')
    const result = await scoutGovUk()
    expect(result.items).toHaveLength(3)
    expect(result.items[0]).toMatchObject({ title: 'AI & research', sourceUrl: 'https://www.gov.uk/ai', snippet: 'Useful funding' })
  })

  it('reads a single RSS entry, CDATA and publication date', async () => {
    politeFetch.mockResolvedValue('<rss><channel><item><title>Research &amp; innovation</title><link>https://www.ukri.org/opportunity/test/</link><pubDate>Tue, 01 Dec 2026 00:00:00 GMT</pubDate><description><![CDATA[<p>Apply for funding</p>]]></description></item></channel></rss>')
    const result = await scoutUkri()
    expect(result.items).toHaveLength(1)
    expect(result.items[0]).toMatchObject({ title: 'Research & innovation', publishedAt: '2026-12-01T00:00:00.000Z', snippet: 'Apply for funding' })
  })
})
