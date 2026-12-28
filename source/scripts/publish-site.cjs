// Copy the built bundle.html to ../site/index.html and add the app icon links.
// The links are added here, after bundling, because Parcel and html-inline
// would otherwise rewrite or inline them. Run from source/ after a build:
//   node scripts/publish-site.cjs
// Pass a file to use instead of bundle.html.
const fs = require('fs');
const path = require('path');

const input = path.resolve(process.argv[2] || path.join(__dirname, '..', 'bundle.html'));
const output = path.join(__dirname, '..', '..', 'site', 'index.html');

const TAGS = [
  '<link rel="icon" href="app-icons/favicon.ico" sizes="48x48">',
  '<link rel="icon" href="app-icons/favicon.svg" type="image/svg+xml">',
  '<link rel="icon" href="app-icons/favicon-32x32.png" type="image/png" sizes="32x32">',
  '<link rel="apple-touch-icon" href="app-icons/apple-touch-icon.png">',
  '<link rel="manifest" href="app-icons/site.webmanifest">',
  '<meta name="theme-color" content="#1B3A22">',
].join('\n');

let html = fs.readFileSync(input, 'utf8');
if (!html.includes(TAGS)) {
  const viewport = html.match(/<meta name="?viewport"?[^>]*>/);
  if (!viewport) throw new Error('No viewport meta tag found in ' + input);
  const at = viewport.index + viewport[0].length;
  html = html.slice(0, at) + '\n' + TAGS + '\n' + html.slice(at);
}
fs.writeFileSync(output, html);
console.log('Wrote ' + output);
