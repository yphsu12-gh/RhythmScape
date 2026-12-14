// 建置：esbuild 打包 React/TS → Tailwind v4 編譯 → 內嵌成單一 HTML（dist/index.html）
import * as esbuild from 'esbuild';
import { compile } from 'tailwindcss';
import fs from 'node:fs';
import path from 'node:path';

const root = path.dirname(new URL(import.meta.url).pathname);
const r = (...p) => path.join(root, ...p);

const js = await esbuild.build({
  entryPoints: [r('src/main.tsx')],
  bundle: true, minify: process.env.DEV ? false : true, write: false, format: 'iife', target: 'es2019',
  jsx: 'automatic', define: { 'process.env.NODE_ENV': '"production"' }, legalComments: 'none',
});

// Tailwind：從原始碼擷取候選 class，交給 Tailwind 編譯器
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const src = walk(r('src')).filter((f) => /\.(tsx?|css)$/.test(f)).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const candidates = new Set(src.match(/[^\s"'`{}<>()=,;]+/g) ?? []);
const twDir = path.dirname(fs.realpathSync(r('node_modules/tailwindcss/package.json')));
const compiler = await compile(fs.readFileSync(r('src/styles.css'), 'utf8'), {
  base: root,
  loadStylesheet: async (id, base) => {
    const file = id === 'tailwindcss' ? path.join(twDir, 'index.css') : id.startsWith('tailwindcss/') ? path.join(twDir, id.slice(12) + (id.endsWith('.css') ? '' : '.css')) : path.resolve(base, id);
    return { path: file, base: path.dirname(file), content: fs.readFileSync(file, 'utf8') };
  },
});
let css = compiler.build([...candidates]);
css = (await esbuild.transform(css, { loader: 'css', minify: true })).code;

const jsCode = js.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const html = fs.readFileSync(r('index.template.html'), 'utf8')
  .replace('/*__CSS__*/', () => css)
  .replace('/*__JS__*/', () => jsCode);
// 輸出到 docs/（GitHub Pages 可直接從 docs 資料夾發佈），並複製 public/ 的圖示、manifest 與 sw.js
const out = r(process.env.OUT_DIR || 'docs');
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.cpSync(r('public'), out, { recursive: true });
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('built ' + out + '/index.html', (html.length / 1024).toFixed(0) + ' KB', 'css', (css.length/1024).toFixed(0)+' KB');
