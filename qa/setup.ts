// Playwright global setup (framework-owned): prepares the references for the fidelity tests.
// Normalises each design/reference/{page}--{viewport}.png to 1x and crops one image per section
// into <cache>/reference/, where the fidelity projects look for their expected screenshots.
import { copyFileSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import sharp from 'sharp';
import { loadTargets, paths, refName } from './config.mjs';

export default async function setup() {
  // Only fidelity runs compare against references; other modes must not fail on them.
  const mode = process.env.QA_MODE;
  if (mode && mode !== 'fidelity' && mode !== 'calibrate') return;

  const targets = loadTargets();
  if (!targets) return;

  const out = join(paths.cache, 'reference');
  rmSync(out, { recursive: true, force: true });
  mkdirSync(out, { recursive: true });

  const crops: string[] = [];
  const missing: string[] = [];
  const name = (file: string) => relative(process.cwd(), file);

  for (const page of targets.pages) {
    for (const viewportId of page.viewports ?? Object.keys(targets.viewports)) {
      const { width } = targets.viewports[viewportId];
      const source = join(targets.referenceDir, refName(page.id, viewportId));
      if (!existsSync(source)) {
        missing.push(name(source));
        continue;
      }

      const meta = await sharp(source).metadata();
      const target = join(out, refName(page.id, viewportId));
      if (meta.width === width) {
        copyFileSync(source, target);
      } else if (meta.width && meta.width % width === 0) {
        await sharp(source).resize({ width, kernel: 'lanczos3' }).png().toFile(target);
      } else {
        throw new Error(
          `${name(source)} is ${meta.width}px wide. Expected ${width}px (the ${viewportId} viewport) ` +
            `or an integer multiple such as ${width * 2}px. Re-export it at the artboard width.`,
        );
      }

      const { height = 0 } = await sharp(target).metadata();
      for (const section of page.sections) {
        const box = section.box?.[viewportId];
        if (!box) continue;
        if (box.y < 0 || box.y + box.height > height) {
          throw new Error(
            `${page.id}/${section.id} (${viewportId}): box y ${box.y} + height ${box.height} is outside ` +
              `the ${height}px reference ${name(source)}. Run npm run qa:references or fix the box.`,
          );
        }
        const crop = join(out, refName(page.id, viewportId, section.id));
        await sharp(target)
          .extract({ left: 0, top: Math.round(box.y), width, height: Math.round(box.height) })
          .png()
          .toFile(crop);
        crops.push(name(crop));
      }
    }
  }

  writeFileSync(
    join(out, 'manifest.json'),
    JSON.stringify({ generatedAt: new Date().toISOString(), crops, missing }, null, 2) + '\n',
  );
}
