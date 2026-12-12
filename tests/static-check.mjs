// Teste estático: lê arquivos como texto e só faz parse do JS (vm.Script compila, não executa).
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';
let failures = 0;
const check = (name, ok) => { console.log((ok ? 'ok' : 'FALHOU') + ' - ' + name); if (!ok) failures++; };
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8');
function parseScripts(html, label) {
  const blocks = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]);
  blocks.forEach((code, i) => { try { new vm.Script(code); check(label + ' script ' + i + ' parse', true); } catch (e) { check(label + ' script ' + i + ' parse: ' + e.message, false); } });
}
function parseJsFile(path) { try { new vm.Script(read(path)); check(path + ' parse', true); } catch (e) { check(path + ' parse: ' + e.message, false); } }

const html = read('index.html'); const js = read('script.js'); const vercelRaw = read('vercel.json');
parseScripts(html, 'index.html'); parseJsFile('script.js');
check('vercel.json é JSON válido', (() => { try { JSON.parse(vercelRaw); return true; } catch { return false; } })());
check('formulário rotulado como demonstração', html.includes('Formulário de demonstração') && html.includes('SIMULAR ENVIO'));
check('nenhuma promessa de envio/criptografia', !html.includes('Criptografando') && !js.includes('criptografada e enviada'));
check('aviso de que nada é enviado', js.includes('nenhum dado foi enviado'));
check('sem nonce placeholder', !html.includes('NONCE') && !vercelRaw.includes('NONCE'));
check('sem report para endpoint inexistente', !vercelRaw.includes('csp-report') && !vercelRaw.includes('Report-Only'));
check('sem cache immutable de 1 ano', !vercelRaw.includes('immutable') && !vercelRaw.includes('31536000'));
check('redirect /index.html corrigido', vercelRaw.includes('"destination": "/"') && !vercelRaw.includes('$1'));
check('sem links href="#"', !html.includes('href="#"'));
check('sem proteções decorativas (CSRF/honeypot no cliente)', !js.includes('CSRF') && !html.includes('csrfToken'));
check('Matrix respeita prefers-reduced-motion', js.includes("matchMedia('(prefers-reduced-motion: reduce)')"));
check('CSP sem unsafe-inline em script-src', html.includes("script-src 'self';"));

if (failures) { console.error(failures + ' falha(s)'); process.exit(1); }
console.log('Todos os testes estáticos passaram.');
