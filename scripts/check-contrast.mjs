/**
 * check:contrast — Valida contraste WCAG AA (≥ 4.5:1) para tokens da v2.
 *
 * Lê os tokens de cores de Front_Bese_Projeto/src/v2/styles/ui-v2.css
 * e valida pares texto/fundo para ambos os temas (claro e escuro).
 *
 * Execução: node scripts/check-contrast.mjs
 * Saída: exit 0 se todos os pares ≥ 4.5:1, exit 1 caso contrário.
 */

import { readFileSync } from 'fs';

const CSS_PATH = new URL(
  '../Front_Bese_Projeto/src/v2/styles/ui-v2.css',
  import.meta.url
).pathname;

const MIN_CONTRAST = 4.5;

// ── Parsing de tokens CSS ───────────────────────────────────────────────────

const css = readFileSync(CSS_PATH, 'utf8');

function extractTokens(themeSelector) {
  const lines = css.split('\n');
  let inBlock = false;
  let braceDepth = 0;
  const tokens = {};

  for (const line of lines) {
    const trimmed = line.trim();

    // Detecta início de um bloco de tema
    if (!inBlock && trimmed.startsWith(themeSelector) && trimmed.includes('{')) {
      inBlock = true;
      // Conta chaves abertas nesta linha
      braceDepth = (trimmed.match(/\{/g) || []).length - (trimmed.match(/\}/g) || []).length;
      continue;
    }

    if (inBlock) {
      // Atualiza profundidade de chaves
      braceDepth += (line.match(/\{/g) || []).length;
      braceDepth -= (line.match(/\}/g) || []).length;

      // Sai do bloco quando as chaves são fechadas
      if (braceDepth <= 0) break;

      // Extrai token --ui-*
      const m = line.match(/--ui-([a-zA-Z-]+)\s*:\s*([^;]+);/);
      if (m) {
        const name = m[1];
        const value = m[2].trim();
        const rgbMatch = value.match(/(\d+)\s+(\d+)\s+(\d+)/);
        if (rgbMatch) {
          tokens[name] = {
            r: parseInt(rgbMatch[1], 10),
            g: parseInt(rgbMatch[2], 10),
            b: parseInt(rgbMatch[3], 10),
          };
        }
      }
    }
  }

  return Object.keys(tokens).length > 0 ? tokens : null;
}

const light = extractTokens('.ui-v2');
const dark = extractTokens('.ui-v2[data-theme="dark"]');

if (!light || !dark) {
  console.error('❌ check:contrast — não foi possível extrair tokens de ui-v2.css');
  process.exit(1);
}

// ── Cálculo de contraste WCAG ───────────────────────────────────────────────

function toLinear(channel) {
  const c = channel / 255;
  return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

function luminance(color) {
  const r = toLinear(color.r);
  const g = toLinear(color.g);
  const b = toLinear(color.b);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(fg, bg) {
  const l1 = luminance(fg);
  const l2 = luminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

// ── Pares a validar ─────────────────────────────────────────────────────────

// [texto, fundo, descrição]
// Nota: 'primary' como texto sobre bg/surface é intencionalmente excluído
// (T-20: ui-primary é cor de fundo de botões, não de texto)
const pairsLight = [
  ['text', 'bg', 'texto principal sobre fundo'],
  ['text', 'surface', 'texto principal sobre superfície'],
  ['muted', 'bg', 'texto secundário sobre fundo'],
  ['muted', 'surface', 'texto secundário sobre superfície'],
  ['on-primary', 'primary', 'texto sobre botão primário'],
  ['primary-soft-text', 'primary-soft', 'texto soft sobre fundo soft'],
  ['success', 'success-soft', 'sucesso sobre fundo soft'],
  ['success', 'bg', 'sucesso sobre fundo'],
  ['warning', 'warning-soft', 'aviso sobre fundo soft'],
  ['warning', 'bg', 'aviso sobre fundo'],
  ['danger', 'danger-soft', 'perigo sobre fundo soft'],
  ['danger', 'bg', 'perigo sobre fundo'],
  ['info', 'info-soft', 'info sobre fundo soft'],
  ['info', 'bg', 'info sobre fundo'],
  ['link', 'bg', 'link sobre fundo'],
  ['link', 'surface', 'link sobre superfície'],
];

const pairsDark = [
  ['text', 'bg', 'texto principal sobre fundo'],
  ['text', 'surface', 'texto principal sobre superfície'],
  ['muted', 'bg', 'texto secundário sobre fundo'],
  ['muted', 'surface', 'texto secundário sobre superfície'],
  ['on-primary', 'primary', 'texto sobre botão primário'],
  ['primary-soft-text', 'primary-soft', 'texto soft sobre fundo soft'],
  ['success', 'success-soft', 'sucesso sobre fundo soft'],
  ['success', 'bg', 'sucesso sobre fundo'],
  ['warning', 'warning-soft', 'aviso sobre fundo soft'],
  ['warning', 'bg', 'aviso sobre fundo'],
  ['danger', 'danger-soft', 'perigo sobre fundo soft'],
  ['danger', 'bg', 'perigo sobre fundo'],
  ['info', 'info-soft', 'info sobre fundo soft'],
  ['info', 'bg', 'info sobre fundo'],
  ['link', 'bg', 'link sobre fundo'],
  ['link', 'surface', 'link sobre superfície'],
  ['on-danger', 'danger-solid', 'texto sobre botão perigoso sólido (escuro)'],
];

const violations = [];

function checkPairs(themeName, tokens, pairList) {
  for (const [fgToken, bgToken, desc] of pairList) {
    const fg = tokens[fgToken];
    const bg = tokens[bgToken];
    if (!fg || !bg) {
      violations.push(`${themeName}: token ausente '${fgToken}' ou '${bgToken}'`);
      continue;
    }
    const c = contrast(fg, bg);
    const ok = c >= MIN_CONTRAST;
    if (!ok) {
      violations.push(
        `${themeName}: ${desc} — ${fgToken} sobre ${bgToken} = ${c.toFixed(2)}:1 (< 4.5:1)`
      );
    } else {
      console.log(`  ✓ ${themeName}: ${desc} = ${c.toFixed(2)}:1`);
    }
  }
}

console.log(`\n🔍 check:contrast — validando pares ≥ ${MIN_CONTRAST}:1 (WCAG AA)\n`);

console.log('--- Tema Claro ---');
checkPairs('claro', light, pairsLight);

console.log('\n--- Tema Escuro ---');
checkPairs('escuro', dark, pairsDark);

console.log('');

if (violations.length > 0) {
  console.error(`❌ check:contrast falhou — ${violations.length} par(es) abaixo do mínimo:\n`);
  for (const v of violations) {
    console.error(`  ✗ ${v}`);
  }
  console.error('');
  process.exit(1);
}

const total = pairsLight.length + pairsDark.length;
console.log(`✅ check:contrast passou — ${total} par(es) validado(s), todos ≥ ${MIN_CONTRAST}:1.`);
process.exit(0);
