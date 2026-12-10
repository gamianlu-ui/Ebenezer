// Gera public/logo-igreja.jpg a partir do base64 guardado em texto,
// para o ícone do app e o manifesto PWA. Roda no `prebuild` (npm run build).
// Só usa fs: sem dependências externas e sem binário versionado no Git.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const b64 = readFileSync(join(root, 'scripts', 'logo-base64.txt'), 'utf8').trim();
mkdirSync(join(root, 'public'), { recursive: true });
writeFileSync(join(root, 'public', 'logo-igreja.jpg'), Buffer.from(b64, 'base64'));
console.log('logo-igreja.jpg gerado em public/');
