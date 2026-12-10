/**
 * The safety switch: decides whether the inspector is allowed to run.
 *
 * It only runs on your own computer (localhost, 127.0.0.1, or a *.local name),
 * so it can never show up for visitors on a live website — unless you pass
 * { force: true } on purpose.
 */
export function shouldRun(hostname: string, opts: { force?: boolean }): boolean {
  if (opts.force) return true
  return hostname === 'localhost' || hostname === '127.0.0.1' || hostname.endsWith('.local')
}
