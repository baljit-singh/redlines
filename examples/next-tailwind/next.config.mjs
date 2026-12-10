// NEXT_DIST_DIR lets a production build go to its own folder,
// so it doesn't disturb a running dev server.
export default { distDir: process.env.NEXT_DIST_DIR || '.next' }
