/** PEM material the HTTPS server and the trust installer need. */
export interface HubCertificates {
  /** Private key of the localhost certificate. */
  key: string
  /** The localhost certificate, signed by the local CA. */
  cert: string
  /** The local CA certificate, the one Windows is asked to trust. */
  caCert: string
}

/** The PEM files read back from the certificates folder; an empty string stands for a missing one. */
export interface StoredCertificates {
  caCert: string
  caKey: string
  cert: string
  key: string
}
