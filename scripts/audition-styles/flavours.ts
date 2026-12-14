// Item 64's audition: the styles' flavours (styles.ts's names, recipes.ts's recipes) as JSON for
// the other scripts.
// npx tsx flavours.ts OUT_DIR → OUT_DIR/flavours.json
import fs from 'fs';
import path from 'path';
import { STYLES } from '../../src/lib/styles/styles';
import { flavorById } from '../../src/lib/styles/recipes';
import { SONG_FORM_NAMES } from '../../src/lib/patterns/song';
const [out] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
fs.writeFileSync(path.join(out, 'flavours.json'), JSON.stringify(STYLES.flatMap((s) => s.flavors.map((n) => flavorById(n.id)!).map((f) => ({
	id: f.id, style: s.id, styleName: s.name, name: f.name, description: f.description, scale: f.recipe.scale, tempo: f.recipe.tempo, swing: f.recipe.swing,
	forms: f.recipe.forms.map((x) => SONG_FORM_NAMES[x]),
}))), null, 1));
