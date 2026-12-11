import tls from 'node:tls';

/**
 * Opt-in (TRUST_SYSTEM_CA=true): add the operating system's trusted root CAs to
 * Node's TLS defaults. Needed on corporate networks where a proxy/antivirus
 * re-signs HTTPS traffic with a root that the OS trusts but Node's bundled CA
 * list does not. Browsers already use the OS store; this fixes APIRequestContext.
 *
 * Certificate verification stays fully enabled — this never sets
 * NODE_TLS_REJECT_UNAUTHORIZED or ignoreHTTPSErrors.
 */
export function trustSystemCertificateAuthorities(): void {
  const merged = new Set([...tls.getCACertificates('default'), ...tls.getCACertificates('system')]);
  tls.setDefaultCACertificates([...merged]);
}
