import { test } from 'node:test'
import assert from 'node:assert'
import { readFileSync } from 'node:fs'

const skill = name => readFileSync(new URL(`../plugins/stepupwork/skills/${name}/SKILL.md`, import.meta.url), 'utf8')
const LIMIT = JSON.parse(readFileSync(new URL('../thin-client.json', import.meta.url), 'utf8')).limits.skillChars

test('hey-jen lists every choice in full with its letter, never shortened', () => {
  const s = skill('hey-jen')
  assert.match(s, /each choice on its own line, its letter first, in full, never shortened/)
})

test('hey-jen says which choice Jen suggests when the hub says so', () => {
  assert.match(skill('hey-jen'), /Say which Jen suggests when the tool says/)
})

test('hey-jen does not pass a cut text off as whole: it points at the workshop', () => {
  assert.match(skill('hey-jen'), /If any text ends in "…", say the full question is in the workshop and give its link/)
})

test('both skills take the tools from either connection, the plugin server or the claude.ai connector', () => {
  for (const name of ['hey-jen', 'deliver-ticket']) {
    const s = skill(name)
    assert.match(s, /plugin's `?stepupwork`? server|plugin's server/, name)
    assert.match(s, /claude\.ai connector/, name)
  }
})

test('the skills stay under the thin client’s limit', () => {
  for (const name of ['hey-jen', 'deliver-ticket']) assert.ok(skill(name).length <= LIMIT, `${name}: ${skill(name).length}`)
})

test('hey-jen triggers on hey, ask and tell Jen', () => {
  const description = skill('hey-jen').match(/^description: (.*)$/m)[1]
  for (const phrase of ['"hey Jen"', '"ask Jen"', '"tell Jen"']) assert.ok(description.includes(phrase), phrase)
})

test('hey-jen routes each ask to its listed calls', () => {
  const s = skill('hey-jen')
  assert.match(s, /Next work: my_status, then ready_work/)
  assert.match(s, /needs_you\..*answer_need/s)
  assert.match(s, /A ticket or train: ticket, train, landing_status/)
})

test('hey-jen relays and quotes Jen, never speaks as her', () => {
  assert.match(skill('hey-jen'), /never speak as Jen, and quote Jen's words as Jen's/)
})

// A free message to Jen, both ways: with ask_jen listed it is called; without it the person is told Jen can't take messages yet.
const freeMessage = s => s.split('\n').find(line => line.startsWith('- Anything else:'))

test('a free message to Jen calls ask_jen when the workshop lists it', () => {
  const line = freeMessage(skill('hey-jen'))
  assert.ok(line, 'the skill has an "Anything else" route')
  assert.match(line, /ask_jen if listed/)
  assert.match(line, /"working".*jen_thread/)
})

test('a free message to Jen, with no ask_jen listed, says Jen can\'t take messages from here yet', () => {
  const line = freeMessage(skill('hey-jen'))
  assert.match(line, /If not, say Jen can't take messages from here yet; give the workshop link\./)
  assert.ok(line.indexOf('ask_jen if listed') < line.indexOf("If not, say Jen can't"), 'the fallback comes after the ask_jen check')
})
