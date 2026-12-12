// Embeds the guide's diagrams into the deck.
import { readFileSync } from 'node:fs';

const diagrams = new URL('../src/assets/diagrams/', import.meta.url);

function embedDiagrams(md) {
	md.inline.ruler2.before('marpit_parse_image', 'embed_diagrams', ({ tokens }) => {
		for (const token of tokens) {
			if (token.type !== 'image') continue;
			const src = token.attrGet('src');
			const file = new URL(src, import.meta.url);
			if (!file.href.startsWith(diagrams.href) || !file.pathname.endsWith('.svg')) {
				throw new Error(`A slide shows only diagrams from the guide, not ${src}`);
			}
			token.attrSet('src', `data:image/svg+xml;base64,${readFileSync(file).toString('base64')}`);
		}
	});
}

export default ({ marp }) => marp.use(embedDiagrams);
