// Item 69's audition: the styles' and flavours' names, for the page: npx tsx names.ts DIR (DIR/names.json)
import { STYLES } from '../../src/lib/styles/styles';
const out: Record<string, string> = {};
for (const s of STYLES) for (const f of s.flavors) out[f.id] = s.flavors.length > 1 || f.name !== s.name ? `${s.name} (${f.name})` : s.name;
require('fs').writeFileSync(require('path').join(process.argv[2] ?? '.', 'names.json'), JSON.stringify({ flavours: out, styles: STYLES.map((s) => ({ id: s.id, name: s.name, flavors: s.flavors })) }, null, 1));
console.log(out);
