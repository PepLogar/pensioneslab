import test from 'node:test';
import assert from 'node:assert/strict';
import { portalLink, standaloneLinks } from '../scripts/portal-links.mjs';

test('Solo salen del ZIP los tres enlaces de navegación del portal', () => {
  const nav = '<a href="../">Inicio</a><a href="../simuladores.html">Lista</a><a href="../demarquialab/">Lab</a>';
  const rest = '<script src="../"></script><link href="../"><a href="../otra.html">Otro</a><a href="ayuda.html">Ayuda</a>';
  const html=nav+rest;
  const refs=[...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/g)];
  const check = (p,m) => portalLink(p,html,m);
  assert.deepEqual(refs.map(m=>check('index.html',m)),[true,true,true,false,false,false,false]);
  assert.ok(refs.every(m=>!check('assets/module.js',m)));
  assert.equal(standaloneLinks(html,'https://demarquia.org/pensioneslab/'),
    nav.replaceAll('../','https://demarquia.org/')+rest);
});
