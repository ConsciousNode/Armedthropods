// Provenance: Armedthropods audit loader (Kehai Interim, 2026-12-10, MIT). Loads <script id="ar-core"> from an HTML
// file (argv or $AR, default ../index.html) the same way the delivered ar-tests.js does: vm.runInNewContext.
const fs = require('fs'), vm = require('vm'), path = require('path');
function load(file) {
  const html = fs.readFileSync(file || process.env.AR || path.join(__dirname, '../index.html'), 'utf8');
  const src = html.match(/<script\s+id=["']ar-core["'][^>]*>([\s\S]*?)<\/script>/)[1];
  const sb = { globalThis: {} }; vm.runInNewContext(src, sb);
  return { core: sb.globalThis.ARCore || sb.ARCore, src, html };
}
module.exports = load;
