import type {
  EntityScope,
  Transaction,
  TransactionCategory,
} from '../types/finance';

export interface ClassificationResult {
  category: TransactionCategory;
  isInternalTransfer: boolean;
  needsReview: boolean;
}

export interface StatementParseResult {
  imported: Transaction[];
  duplicatesSkipped: number;
  format: 'ofx' | 'csv';
  warnings: string[];
}

export const SAMPLE_STATEMENT_CSV = [
  'Data;Descrição;Valor',
  '26/11/2026;PIX RECEBIDO NF-E 422 CLIENTE ORBITA;6800,00',
  '25/11/2026;PAGAMENTO DAS SIMPLES NACIONAL;-884,00',
  '24/11/2026;TRANSFERENCIA MESMA TITULARIDADE PRO-LABORE;-4500,00',
  '24/11/2026;ALUGUEL STUDIO COMERCIAL;-3200,00',
  '23/11/2026;AWS CLOUD SERVICES;-420,50',
  '22/11/2026;APLICACAO TESOURO SELIC;-1500,00',
  '21/11/2026;PIX ENVIADO JOAO CARLOS;-310,00',
  '20/11/2026;SUPERMERCADO EXTRA;-640,80',
].join('\n');

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function createDedupHash(
  date: string,
  amount: number,
  description: string
): string {
  const normDesc = normalizeText(description).slice(0, 48);
  return `${date}|${amount.toFixed(2)}|${normDesc}`;
}

export function classifyTransaction(
  description: string,
  amount: number,
  _accountScope: EntityScope
): ClassificationResult {
  const norm = normalizeText(description);

  const transferKeywords = [
    'mesma titularidade',
    'transferencia entre contas',
    'pro labore',
    'prolabore',
    'resgate',
    'aplicacao automatica',
  ];
  if (transferKeywords.some((kw) => norm.includes(kw))) {
    return {
      category: 'Transferência',
      isInternalTransfer: true,
      needsReview: false,
    };
  }

  const taxKeywords = [
    'das ',
    'das simples',
    'simples nacional',
    'darf',
    'irpf',
    'inss',
    'gps',
    'receita federal',
  ];
  if (taxKeywords.some((kw) => norm.includes(kw))) {
    return {
      category: 'Impostos',
      isInternalTransfer: false,
      needsReview: false,
    };
  }

  const investKeywords = [
    'tesouro',
    'cdb',
    'etf',
    'ivvb11',
    'corretora',
    'xp investimentos',
    'nuinvest',
    'aporte',
    'rdb',
    'aplicacao',
  ];
  if (investKeywords.some((kw) => norm.includes(kw))) {
    return {
      category: 'Investimentos',
      isInternalTransfer: false,
      needsReview: false,
    };
  }

  if (amount > 0) {
    const knownIncomeKeywords = ['nf e', 'nfe', 'nota fiscal', 'fatura', 'cliente', 'salario', 'consultoria'];
    const isGenericInbound =
      (norm.startsWith('pix recebido') || norm.startsWith('ted recebida')) &&
      !knownIncomeKeywords.some((kw) => norm.includes(kw));

    return {
      category: 'Receita',
      isInternalTransfer: false,
      needsReview: isGenericInbound,
    };
  }

  const fixedKeywords = [
    'aluguel',
    'condominio',
    'contador',
    'contabilidade',
    'aws',
    'figma',
    'adobe',
    'internet',
    'energia',
    'plano de saude',
    'unimed',
  ];
  if (fixedKeywords.some((kw) => norm.includes(kw))) {
    return {
      category: 'Fixos',
      isInternalTransfer: false,
      needsReview: false,
    };
  }

  const knownVariableKeywords = [
    'supermercado',
    'mercado',
    'ifood',
    'restaurante',
    'uber',
    '99',
    'farmacia',
    'padaria',
  ];
  if (knownVariableKeywords.some((kw) => norm.includes(kw))) {
    return {
      category: 'Variáveis',
      isInternalTransfer: false,
      needsReview: false,
    };
  }

  const ambiguousPrefixes = ['pix enviado', 'pix recebido', 'ted ', 'compra cartao'];
  const isAmbiguous =
    ambiguousPrefixes.some((p) => norm.includes(p)) || norm.length < 10;

  return {
    category: 'Variáveis',
    isInternalTransfer: false,
    needsReview: isAmbiguous,
  };
}

function parseBrazilianOrUsNumber(raw: string): number {
  const cleaned = raw.replace(/[R$\s]/g, '').trim();
  if (!cleaned) return Number.NaN;

  // Brazilian format: 1.234,56 or -640,80
  if (cleaned.includes(',')) {
    const normalized = cleaned.replace(/\./g, '').replace(',', '.');
    return Number(normalized);
  }
  return Number(cleaned);
}

function normalizeDateString(raw: string): string {
  const trimmed = raw.trim();
  // YYYYMMDD (OFX)
  const ofxMatch = /^(\d{4})(\d{2})(\d{2})/.exec(trimmed);
  if (ofxMatch) {
    return `${ofxMatch[1]}-${ofxMatch[2]}-${ofxMatch[3]}`;
  }
  // DD/MM/YYYY
  const brMatch = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(trimmed);
  if (brMatch) {
    return `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
  }
  // YYYY-MM-DD
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(trimmed);
  if (isoMatch) {
    return `${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}`;
  }
  return new Date().toISOString().slice(0, 10);
}

function extractOfxTag(block: string, tag: string): string {
  const regex = new RegExp(`<${tag}>([^<\\r\\n]+)`, 'i');
  const match = regex.exec(block);
  return match ? match[1].trim() : '';
}

function parseOfx(
  rawContent: string,
  accountId: string,
  accountScope: EntityScope,
  existingHashes: Set<string>
): StatementParseResult {
  const blocks = rawContent.split(/<STMTTRN>/i).slice(1);
  const imported: Transaction[] = [];
  const warnings: string[] = [];
  let duplicatesSkipped = 0;

  blocks.forEach((block, idx) => {
    const endIdx = block.search(/<\/STMTTRN>/i);
    const body = endIdx >= 0 ? block.slice(0, endIdx) : block;

    const rawDate = extractOfxTag(body, 'DTPOSTED');
    const rawAmount = extractOfxTag(body, 'TRNAMT');
    const memo = extractOfxTag(body, 'MEMO') || extractOfxTag(body, 'NAME') || 'Lançamento OFX';
    const fitId = extractOfxTag(body, 'FITID');

    const amount = parseBrazilianOrUsNumber(rawAmount);
    if (Number.isNaN(amount) || amount === 0) {
      warnings.push(`Linha OFX ${idx + 1} ignorada: valor inválido.`);
      return;
    }

    const date = normalizeDateString(rawDate);
    const dedupHash = fitId
      ? `ofx:${fitId}`
      : createDedupHash(date, amount, memo);

    if (existingHashes.has(dedupHash)) {
      duplicatesSkipped += 1;
      return;
    }
    existingHashes.add(dedupHash);

    const classified = classifyTransaction(memo, amount, accountScope);
    imported.push({
      id: `imp-ofx-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      date,
      description: memo,
      accountId,
      scope: accountScope,
      category: classified.category,
      amount,
      isInternalTransfer: classified.isInternalTransfer,
      needsReview: classified.needsReview,
      autoClassified: !classified.needsReview,
      dedupHash,
    });
  });

  if (blocks.length === 0) {
    warnings.push('Nenhuma tag <STMTTRN> encontrada no arquivo OFX.');
  }

  return {
    imported,
    duplicatesSkipped,
    format: 'ofx',
    warnings,
  };
}

function splitCsvLine(line: string, delimiter: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      inQuotes = !inQuotes;
    } else if (ch === delimiter && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result.map((cell) => cell.replace(/^"|"$/g, '').trim());
}

function parseCsv(
  rawContent: string,
  accountId: string,
  accountScope: EntityScope,
  existingHashes: Set<string>
): StatementParseResult {
  const lines = rawContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const imported: Transaction[] = [];
  const warnings: string[] = [];
  let duplicatesSkipped = 0;

  if (lines.length === 0) {
    return { imported, duplicatesSkipped, format: 'csv', warnings: ['Arquivo CSV vazio.'] };
  }

  const firstLine = lines[0];
  const semicolonCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const delimiter = semicolonCount >= commaCount ? ';' : ',';

  const headerCells = splitCsvLine(firstLine, delimiter).map((h) => normalizeText(h));
  const hasHeader =
    headerCells.some((h) => ['data', 'date', 'valor', 'amount', 'descricao', 'historico'].some((k) => h.includes(k)));

  let dateIdx = 0;
  let descIdx = 1;
  let amountIdx = 2;

  if (hasHeader) {
    const foundDate = headerCells.findIndex((h) => h.includes('data') || h.includes('date'));
    const foundDesc = headerCells.findIndex((h) =>
      ['descricao', 'historico', 'memo', 'estabelecimento', 'title', 'lancamento'].some((k) =>
        h.includes(k)
      )
    );
    const foundAmount = headerCells.findIndex((h) =>
      ['valor', 'amount', 'quantia', 'value'].some((k) => h.includes(k))
    );

    if (foundDate >= 0) dateIdx = foundDate;
    if (foundDesc >= 0) descIdx = foundDesc;
    if (foundAmount >= 0) amountIdx = foundAmount;
  }

  const dataLines = hasHeader ? lines.slice(1) : lines;

  dataLines.forEach((line, idx) => {
    const cols = splitCsvLine(line, delimiter);
    if (cols.length < 3) {
      warnings.push(`Linha ${idx + 1} ignorada: colunas insuficientes.`);
      return;
    }

    const rawDate = cols[dateIdx] ?? '';
    const description = cols[descIdx] || 'Lançamento CSV';
    const rawAmount = cols[amountIdx] ?? '';
    const amount = parseBrazilianOrUsNumber(rawAmount);

    if (Number.isNaN(amount) || amount === 0) {
      warnings.push(`Linha ${idx + 1} ignorada: valor inválido ("${rawAmount}").`);
      return;
    }

    const date = normalizeDateString(rawDate);
    const dedupHash = createDedupHash(date, amount, description);
    if (existingHashes.has(dedupHash)) {
      duplicatesSkipped += 1;
      return;
    }
    existingHashes.add(dedupHash);

    const classified = classifyTransaction(description, amount, accountScope);
    imported.push({
      id: `imp-csv-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
      date,
      description,
      accountId,
      scope: accountScope,
      category: classified.category,
      amount,
      isInternalTransfer: classified.isInternalTransfer,
      needsReview: classified.needsReview,
      autoClassified: !classified.needsReview,
      dedupHash,
    });
  });

  return {
    imported,
    duplicatesSkipped,
    format: 'csv',
    warnings,
  };
}

export function parseBankStatement(
  fileName: string,
  rawContent: string,
  accountId: string,
  accountScope: EntityScope,
  existingHashes: Set<string>
): StatementParseResult {
  const lower = fileName.toLowerCase();
  const isOfx =
    lower.endsWith('.ofx') ||
    lower.endsWith('.qfx') ||
    /<ofx>/i.test(rawContent) ||
    /<stmttrn>/i.test(rawContent);

  const hashCopy = new Set(existingHashes);
  if (isOfx) {
    return parseOfx(rawContent, accountId, accountScope, hashCopy);
  }
  return parseCsv(rawContent, accountId, accountScope, hashCopy);
}
