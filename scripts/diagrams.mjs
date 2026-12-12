// Renders each D2 specification in src/assets/diagrams to an SVG beside it,
// and removes every SVG without a specification.
// With --check, it changes nothing and fails where it would change a file.
import { readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { D2 } from '@d2lang/d2';

const check = process.argv.includes('--check');
const dir = new URL('../src/assets/diagrams/', import.meta.url);
const files = new Set(await readdir(dir));
const specs = [...files].filter((name) => name.endsWith('.d2')).sort();
const svgs = [...files].filter((name) => name.endsWith('.svg')).sort();
const d2 = new D2();

try {
	for (const svgName of svgs) {
		const specName = svgName.replace(/\.svg$/, '.d2');
		if (!files.has(specName)) {
			if (check) throw new Error(`Orphaned diagram: ${svgName}`);
			await unlink(new URL(svgName, dir));
		}
	}
	for (const specName of specs) {
		const svgName = specName.replace(/\.d2$/, '.svg');
		if (!files.has(svgName)) {
			if (check) throw new Error(`Missing diagram: ${svgName}`);
		}
		const spec = (await readFile(new URL(specName, dir), 'utf8')).replaceAll('\r\n', '\n');
		const currentSvg = files.has(svgName) ? await readFile(new URL(svgName, dir), 'utf8') : undefined;
		const newSvg = await d2.renderSVG({ fs: { [specName]: spec }, inputPath: specName });
		if (currentSvg !== newSvg) {
			if (check) throw new Error(`Out-of-date diagram: ${svgName}`);
			await writeFile(new URL(svgName, dir), newSvg);
		}
	}
} finally {
	await d2.dispose();
}
