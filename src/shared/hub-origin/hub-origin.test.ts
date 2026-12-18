import { describe, expect, it } from 'vitest'
import { pointAtHub } from './hub-origin'
import { HUB_ACCESS, HUB_ORIGIN, HUB_PORT, LOCAL_ACCESS, SERVER_API } from './hub-origin.constants'

describe('hub origin', () => {
  it('stays off the ports development servers use by default', () => {
    expect(HUB_PORT).toBe(41730)
    expect(HUB_ORIGIN).toBe('https://localhost:41730')
  })
})

describe('the two accesses', () => {
  it('are the trusted HTTPS one on the hub port and the untrusted plain-HTTP one on a port of its own', () => {
    expect(HUB_ACCESS).toEqual({ scheme: 'https', port: HUB_PORT, trusted: true })
    expect(LOCAL_ACCESS.scheme).toBe('http')
    expect(LOCAL_ACCESS.trusted).toBe(false)
    expect(LOCAL_ACCESS.port).toBe(41732)
    expect(LOCAL_ACCESS.port).not.toBe(HUB_PORT)
    // LanguageTool's server listens on 41731.
    expect(LOCAL_ACCESS.port).not.toBe(41731)
  })
})

describe('pointAtHub', () => {
  it('moves every URL of the former origin, localhost:3000, to the hub origin', () => {
    const former =
      '<SupportUrl DefaultValue="https://localhost:3000"/><AppDomain>https://localhost:3000</AppDomain>' +
      '<SourceLocation DefaultValue="https://localhost:3000/m/x/taskpane.html"/>'

    expect(pointAtHub(former)).toBe(former.replaceAll('https://localhost:3000', 'https://localhost:41730'))
  })

  it('leaves a host or port that only starts with the former origin alone', () => {
    const other =
      '<AppDomain>https://localhost:30001</AppDomain><AppDomain>https://localhost:3000.example</AppDomain>'

    expect(pointAtHub(other)).toBe(other)
  })

  it('leaves a manifest already on the hub origin unchanged', () => {
    const current = '<SourceLocation DefaultValue="https://localhost:41730/m/x/taskpane.html"/>'

    expect(pointAtHub(current)).toBe(current)
  })
})

describe('the APIs a server provides', () => {
  it('names the local access beside v1, so a module that needs it is refused by a server without it', () => {
    expect(SERVER_API).toEqual(['v1', 'local-v1'])
  })
})
