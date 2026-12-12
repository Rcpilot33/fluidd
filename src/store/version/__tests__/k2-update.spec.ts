import { getters } from '../getters'

describe('Cartographer K2 Git updates', () => {
  it.each([
    ['new-revision', 1, true],
    ['installed', 1, false],
    ['new-revision', 0, false]
  ] as const)('checks remote hash %s with %i commits behind', (hash, count, expected) => {
    const cartographer = {
      configured_type: 'git_repo',
      version: 'v1.11.0+k2.1',
      remote_version: 'v1.11.0+k2.2',
      current_hash: 'installed',
      remote_hash: hash,
      commits_behind_count: count
    } as Moonraker.UpdateManager.GitRepo
    const status = { version_info: { cartographer } }
    expect(getters.hasUpdate({ status, responses: [] })('cartographer')).toBe(expected)
  })
})
