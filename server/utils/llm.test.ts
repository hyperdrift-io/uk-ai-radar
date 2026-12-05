import { describe, it, expect, vi } from 'vitest'
import { AnalystExtractionSchema, StrategistAssessmentSchema } from './schemas'

const { create } = vi.hoisted(() => ({ create: vi.fn() }))
vi.mock('@anthropic-ai/sdk', () => ({
  default: class { messages = { create } },
}))
import { extractStructured } from './llm'

describe('structured extraction schema compatibility', () => {
  it('keeps the analyst tool schema and validates returned values', async () => {
    vi.stubEnv('ANTHROPIC_API_KEY', 'local-test-key')
    const input = { kind: 'grant', body: null, deadline: null, amount: null, summary: 'A test grant.' }
    create.mockResolvedValue({ content: [{ type: 'tool_use', input }] })
    const result = await extractStructured({ schema: AnalystExtractionSchema, system: 'Test', user: 'Test', toolName: 'analyse', toolDescription: 'Test' })
    expect(result).toEqual({ ...input, eligibility: [] })
    const schema = create.mock.calls.at(-1)![0].tools[0].input_schema
    expect(schema.type).toBe('object')
    expect(schema.additionalProperties).toBe(false)
    expect(schema.properties.kind.enum).toContain('grant')
    expect(schema.required).toContain('summary')
    expect(schema.required).not.toContain('eligibility')
    expect(JSON.stringify(schema)).not.toContain('$ref')
    expect(schema).not.toHaveProperty('$schema')
    vi.unstubAllEnvs()
  })

  it('retains strategist score limits and rejects invalid model output', async () => {
    create.mockResolvedValue({ content: [{ type: 'tool_use', input: { fitScore: 2, actionability: 0.8, angle: 'Test' } }] })
    await expect(extractStructured({ schema: StrategistAssessmentSchema, system: 'Test', user: 'Test', toolName: 'assess', toolDescription: 'Test' })).rejects.toThrow()
    const schema = create.mock.calls.at(-1)![0].tools[0].input_schema
    expect(schema.properties.fitScore.minimum).toBe(0)
    expect(schema.properties.fitScore.maximum).toBe(1)
  })
})
