// @peculiar/x509 resolves its parsers through tsyringe, which needs this polyfill loaded first.
import 'reflect-metadata'
import { AsnConvert } from '@peculiar/asn1-schema'
import {
  GeneralName,
  GeneralSubtree,
  GeneralSubtrees,
  id_ce_nameConstraints,
  NameConstraints
} from '@peculiar/asn1-x509'
import * as x509 from '@peculiar/x509'

/** Files kept in the certificates folder. */
export const FILES = {
  caCert: 'ca.pem',
  caKey: 'ca-key.pem',
  cert: 'localhost.pem',
  key: 'localhost-key.pem'
}

/** ECDSA P-256 with SHA-256, accepted by Chromium/WebView2 and Schannel. */
export const ALGORITHM = { name: 'ECDSA', namedCurve: 'P-256', hash: 'SHA-256' }

/**
 * The only names the CA may sign for. Windows and Chromium enforce these, so the trusted CA cannot
 * vouch for any other site even if its key leaks. @peculiar/x509 has no class for this extension.
 */
export const LOOPBACK_ONLY = new x509.Extension(
  id_ce_nameConstraints,
  true,
  AsnConvert.serialize(
    new NameConstraints({
      permittedSubtrees: new GeneralSubtrees([
        new GeneralSubtree({ base: new GeneralName({ dNSName: 'localhost' }) }),
        new GeneralSubtree({ base: new GeneralName({ iPAddress: '127.0.0.1/32' }) }),
        new GeneralSubtree({ base: new GeneralName({ iPAddress: '::1/128' }) })
      ])
    })
  )
)

/** One day, in milliseconds. */
export const DAY = 24 * 60 * 60 * 1000

/** Certificates are renewed when they expire within this window. */
export const RENEW_WITHIN = 30 * DAY

/** The CA lasts ten years so Windows asks the user to trust it rarely. */
export const CA_LIFETIME = 3650 * DAY

/** Leaves stay under the 398-day ceiling browsers enforce for server certificates. */
export const LEAF_LIFETIME = 365 * DAY
