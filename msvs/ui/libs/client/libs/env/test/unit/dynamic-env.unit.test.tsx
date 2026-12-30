describe('dynamic-env', () => {
  it('exports object with default values', async () => {
    await import('../../src/dynamic-env.js')

    expect(window.env).toEqual({
      API_BASE_URL: 'TO_BE_REPLACED_BY_SERVER_AT_RUNTIME',
      EMAIL_ADDRESS: 'TO_BE_REPLACED_BY_SERVER_AT_RUNTIME',
      GITHUB_LINK: 'TO_BE_REPLACED_BY_SERVER_AT_RUNTIME',
      WEB_SOCKET_PING_INTERVAL_SECONDS: 'TO_BE_REPLACED_BY_SERVER_AT_RUNTIME',
    })
  })
})
