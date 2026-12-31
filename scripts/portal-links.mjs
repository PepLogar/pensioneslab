// The portal is one directory above Pensiones Lab on Hostinger.
// Only the three declared anchor destinations may leave the package.
const links = new Set(['../', '../simuladores.html', '../demarquialab/']);
export function portalLink(file, html, match) {
  if (!file.endsWith('.html') || !links.has(match[1]) || !match[0].startsWith('href=')) return false;
  const prefix = html.slice(html.lastIndexOf('<', match.index), match.index);
  return /^<a\s[^<>]*$/i.test(prefix);
}

export function standaloneLinks(html, base) {
  return html.replace(/\bhref=["']([^"']+)["']/g, (attr, ref, index) =>
    portalLink('index.html', html, { 0: attr, 1: ref, index }) ?
      'href="' + new URL(ref, base).href + '"' : attr);
}
