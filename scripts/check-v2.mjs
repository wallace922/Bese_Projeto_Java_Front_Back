/**
 * check:v2 — Guardas automáticas para src/v2/**
 *
 * Verifica:
 * 1. Classes de paleta proibidas (§3.3 do PLANO_UI_V2.md), incluindo variantes com opacidade
 *    (ex.: text-white, text-white/50, bg-white, etc.)
 * 2. Uso de localStorage com chaves contendo cpf/cnpj (D-12, §11)
 * 3. Imports relativos de src/pages/** ou src/components/**
 *    (exceto PrivateRoute/AdminRoute e os helpers fiscais congelados de NpItemEditor,
 *    explicitamente importados pela v2 conforme PLANO_UI_V2.md §5.4)
 * 4. Raiz da v2: V2App deve importar ui-v2.css e renderizar dentro de .ui-v2
 *    (sem isso os tokens --ui-* e o ThemeProvider não funcionam)
 *
 * Execução: node scripts/check-v2.mjs
 * Saída: exit 0 se limpo, exit 1 se houver violações
 */

import { readdirSync, statSync, readFileSync } from 'fs';
import { join } from 'path';

const SCRIPT_DIR = new URL('.', import.meta.url).pathname;
const ROOT = join(SCRIPT_DIR, '..');
const SRC_V2 = join(ROOT, 'Front_Bese_Projeto', 'src', 'v2');

const VIOLATIONS = [];

// ── Classes proibidas (§3.3) ────────────────────────────────────────────────

// Prefixos de classes proibidas. A detecção captura o nome base antes de
// '/', ':', '.' ou fim de string, aceitando variantes com opacidade.
const FORBIDDEN_PREFIXES = [
  'text-white',
  'text-gray-',
  'text-stone-',
  'text-amber-',
  'text-emerald-',
  'text-red-',
  'text-sky-',
  'bg-black',
  'bg-white',
  'bg-stone-',
  'bg-amber-',
  'bg-military-',
  'border-white',
  'border-stone-',
];

// Regex: encontra classes Tailwind no formato class="..." ou className="..." ou class='
// Captura o conteúdo do atributo class/className.
const CLASS_ATTR_REGEX = /(?:class|className)=["']([^"']*)["']/g;

// Regex: divide classes por espaço e extrai o nome base (antes de /, :, .)
function extractBaseClasses(classString) {
  return classString.split(/\s+/).map(c => {
    // Remove variantes de opacidade (ex: /50), modificadores (ex: .md:), pseudo (ex: :hover)
    return c.replace(/[\/:].*$/, '');
  });
}

function checkForbiddenClasses(content, filePath) {
  let match;
  while ((match = CLASS_ATTR_REGEX.exec(content)) !== null) {
    const classString = match[1];
    const baseClasses = extractBaseClasses(classString);
    for (const base of baseClasses) {
      for (const prefix of FORBIDDEN_PREFIXES) {
        if (base.startsWith(prefix)) {
          VIOLATIONS.push({
            file: filePath.replace(ROOT, '.'),
            rule: 'classe proibida (§3.3)',
            detail: `classe '${base}' corresponde ao prefixo proibido '${prefix}'`,
          });
          break;
        }
      }
    }
  }
}

// ── localStorage com PII ────────────────────────────────────────────────────

const LOCALSTORAGE_REGEX = /localStorage\.(getItem|setItem|removeItem)\(["']([^"']*)["']/g;

function checkLocalStoragePII(content, filePath) {
  let match;
  while ((match = LOCALSTORAGE_REGEX.exec(content)) !== null) {
    const key = match[2];
    if (/cpf|cnpj/i.test(key)) {
      VIOLATIONS.push({
        file: filePath.replace(ROOT, '.'),
        rule: 'localStorage com PII (D-12, §11)',
        detail: `localStorage.${match[1]}('${key}') — chave contém cpf/cnpj`,
      });
    }
  }
}

// ── Imports proibidos ───────────────────────────────────────────────────────

// Detecta imports relativos de src/pages/** ou src/components/**
// Permitidos: PrivateRoute, AdminRoute, helpers fiscais congelados (§5.4)
// e qualquer arquivo que não esteja nessas pastas
const IMPORT_REGEX = /import\s+(?:[^"';\n]*\s+from\s+)?["'](\.\.\/|\.\/)[^"']*["']/g;

function isAllowedImport(importPath) {
  // Normaliza o caminho
  const normalized = importPath.replace(/^\.\.\//, '').replace(/^\.\//, '');
  // Permitido: PrivateRoute, AdminRoute (arquivos específicos) e os helpers
  // fiscais congelados que a v2 deve importar sem copiar (PLANO §5.4).
  if (normalized.includes('components/PrivateRoute') ||
      normalized.includes('components/AdminRoute') ||
      normalized.includes('components/NpItemEditor') ||
      normalized.includes('contexts/AuthContext') ||
      normalized.includes('contexts/ToastContext') ||
      normalized.includes('services/api') ||
      normalized.includes('lib/utils') ||
      normalized.includes('lib/logger') ||
      normalized.includes('types/index')) {
    return true;
  }
  // Proibido: src/pages/** ou src/components/** (exceto os permitidos acima)
  if (normalized.startsWith('pages/') || normalized.startsWith('components/')) {
    return false;
  }
  return true;
}

function checkForbiddenImports(content, filePath) {
  let match;
  while ((match = IMPORT_REGEX.exec(content)) !== null) {
    const importPath = match[1];
    if (!isAllowedImport(importPath)) {
      VIOLATIONS.push({
        file: filePath.replace(ROOT, '.'),
        rule: 'import proibido de src/pages/ ou src/components/',
        detail: `import '${importPath}'`,
      });
    }
  }
}

// ── Raiz da v2 (tokens/tema) ────────────────────────────────────────────────

function checkV2Root() {
  const v2App = join(SRC_V2, 'V2App.tsx');
  const content = readFileSync(v2App, 'utf8');

  if (!/import\s+['"]\.\/styles\/ui-v2\.css['"]/.test(content)) {
    VIOLATIONS.push({
      file: v2App.replace(ROOT, '.'),
      rule: 'V2App deve importar ./styles/ui-v2.css',
      detail: 'os tokens --ui-* não são carregados sem esse import',
    });
  }

  if (!/className="ui-v2"/.test(content)) {
    VIOLATIONS.push({
      file: v2App.replace(ROOT, '.'),
      rule: 'V2App deve renderizar dentro de .ui-v2',
      detail: 'os tokens e o ThemeProvider dependem da classe .ui-v2',
    });
  }
}

// ── Varredura de arquivos ───────────────────────────────────────────────────

const ALLOWED_EXTENSIONS = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.css']);

function walkDir(dir) {
  const results = [];
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkDir(fullPath));
    } else if (ALLOWED_EXTENSIONS.has(entry.name.slice(entry.name.lastIndexOf('.')))) {
      results.push(fullPath);
    }
  }
  return results;
}

function main() {
  if (!statSync(SRC_V2).isDirectory()) {
    console.error(`Diretório não encontrado: ${SRC_V2}`);
    process.exit(1);
  }

  const files = walkDir(SRC_V2);

  for (const file of files) {
    const content = readFileSync(file, 'utf8');
    checkForbiddenClasses(content, file);
    checkLocalStoragePII(content, file);
    checkForbiddenImports(content, file);
  }

  checkV2Root();

  if (VIOLATIONS.length > 0) {
    console.error(`\n❌ check:v2 falhou — ${VIOLATIONS.length} violação(ões) encontrada(s):\n`);
    for (const v of VIOLATIONS) {
      console.error(`  ${v.file}`);
      console.error(`    ${v.rule}: ${v.detail}`);
    }
    console.error('');
    process.exit(1);
  }

  console.log(`✅ check:v2 passou — ${files} arquivo(s) verificado(s), 0 violação(ões).`);
  process.exit(0);
}

main();
