import { mkdirSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

const files = [
  'model.blend',
  'assets/model.glb',
  'blender/recompress_glb.py',
  'index.html',
  'main.js',
  'README.md',
  'blender/build_clues.py',
  'blender/bake_labels.py',
  'blender/render_clues.py',
  'blender/textures',
  'docs/renders',
  'src',
  'package.json',
  'package-lock.json',
];
for (const file of files) {
  if (!existsSync(file)) {
    console.error('Missing', file);
    process.exit(1);
  }
}
mkdirSync('dist', { recursive: true });
const out = 'dist/NUTC-W18-project.zip';
const result = spawnSync('zip', ['-r', out, ...files], { stdio: 'inherit' });
if (result.status !== 0) process.exit(result.status ?? 1);
console.log('Wrote', out);
