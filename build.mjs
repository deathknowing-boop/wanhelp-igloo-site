// 打包：main.js + hero.js + geo.js + 用到的 three 模块 → dist/（压缩、按需裁剪、Worker 单独入口）
// 用法：node build.mjs   （改完 main.js / hero.js / geo.js 后跑一次再提交）
// esbuild 不在本仓库安装，默认借用本机 broom-rush 项目的；也可设 ESBUILD=/path/to/esbuild 包目录
import { createRequire } from 'module';
import path from 'path';
import { fileURLToPath } from 'url';
const require = createRequire(import.meta.url);
const esbuild = require(process.env.ESBUILD || '/Volumes/工作盘/project/broom-rush/node_modules/esbuild');
const root = path.dirname(fileURLToPath(import.meta.url));
const vendor = path.join(root, 'vendor/three');
const resolver = {
  name: 'wh-resolve',
  setup(b) {
    b.onResolve({ filter: /^three$/ }, () => ({ path: path.join(vendor, 'three.module.js') }));
    b.onResolve({ filter: /^three\/addons\// }, a => ({ path: path.join(vendor, a.path.slice('three/'.length)) }));
    b.onResolve({ filter: /\?v=/ }, a => ({ path: path.resolve(a.resolveDir, a.path.replace(/\?.*$/, '')) }));   // 源码里的 ?v= 缓存参数
  },
};
const r = await esbuild.build({
  entryPoints: { main: path.join(root, 'main.js'), 'geo-worker': path.join(root, 'geo-worker.js') },
  outdir: path.join(root, 'dist'), bundle: true, splitting: true, format: 'esm', minify: true, target: 'es2022',
  chunkNames: 'chunk-[hash]', legalComments: 'none', metafile: true, plugins: [resolver], logLevel: 'warning',
});
for (const [f, o] of Object.entries(r.metafile.outputs)) console.log(path.relative(root, f), (o.bytes / 1024).toFixed(0) + 'K');

// 后处理：入口按内容加版本号，index.html 的 modulepreload 列表自动刷新
import fs from 'fs';
import crypto from 'crypto';
const dist = path.join(root, 'dist');
const h = f => crypto.createHash('md5').update(fs.readFileSync(path.join(dist, f))).digest('hex').slice(0, 8);
const mainPath = path.join(dist, 'main.js');
fs.writeFileSync(mainPath, fs.readFileSync(mainPath, 'utf8').replace(/geo-worker\.js\?v=\w+/, 'geo-worker.js?v=' + h('geo-worker.js')));
const mv = h('main.js');
const chunks = fs.readdirSync(dist).filter(f => f.startsWith('chunk-'));
const idx = path.join(root, 'index.html');
let html = fs.readFileSync(idx, 'utf8').replace(/<link rel="modulepreload"[^>]*>\n/g, '');
html = html.replace('</head>', [`main.js?v=${mv}`, ...chunks].map(f => `<link rel="modulepreload" href="./dist/${f}">\n`).join('') + '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 32 32%22%3E%3Crect width=%2232%22 height=%2232%22 rx=%228%22 fill=%22%23ff7a1a%22/%3E%3Ctext x=%2216%22 y=%2223%22 font-size=%2219%22 text-anchor=%22middle%22 fill=%22%23111%22 font-family=%22Arial%22 font-weight=%22bold%22%3EW%3C/text%3E%3C/svg%3E">\n</head>'.replace(/^/, ''));
html = html.replace(/<link rel="icon"[^>]*>\n(?=[\s\S]*<link rel="icon")/, '');
html = html.replace(/\.\/dist\/main\.js\?v=\w+"><\/script>/, `./dist/main.js?v=${mv}"></script>`);
fs.writeFileSync(idx, html);
console.log('index.html → main.js?v=' + mv + ', preload', chunks.length, 'chunks');
