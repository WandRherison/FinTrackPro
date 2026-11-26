import { describe, expect, it } from 'vitest';
import {
  classifyTransaction,
  parseBankStatement,
  SAMPLE_STATEMENT_CSV,
} from '../ofxCsvParser';

describe('ofxCsvParser', () => {
  it('parses Brazilian semicolon CSV and deduplicates on second import', () => {
    const existing = new Set<string>();
    const first = parseBankStatement(
      'extrato.csv',
      SAMPLE_STATEMENT_CSV,
      'acc-cora-pj',
      'pj',
      existing
    );

    expect(first.format).toBe('csv');
    expect(first.imported.length).toBe(8);
    expect(first.duplicatesSkipped).toBe(0);

    const transfer = first.imported.find((t) =>
      t.description.includes('PRO-LABORE')
    );
    expect(transfer?.isInternalTransfer).toBe(true);
    expect(transfer?.category).toBe('Transferência');

    const ambiguous = first.imported.find((t) =>
      t.description.includes('JOAO CARLOS')
    );
    expect(ambiguous?.needsReview).toBe(true);

    const populatedHashes = new Set(first.imported.map((t) => t.dedupHash));
    const second = parseBankStatement(
      'extrato.csv',
      SAMPLE_STATEMENT_CSV,
      'acc-cora-pj',
      'pj',
      populatedHashes
    );
    expect(second.imported.length).toBe(0);
    expect(second.duplicatesSkipped).toBe(8);
  });

  it('parses OFX STMTTRN blocks with FITID deduplication', () => {
    const ofxSample = `
<OFX>
  <BANKMSGSRSV1>
    <STMTTRN>
      <TRNTYPE>CREDIT
      <DTPOSTED>20261125120000
      <TRNAMT>7500.00
      <FITID>FIT-1001
      <MEMO>NF-E 501 CLIENTE ALPHA
    </STMTTRN>
    <STMTTRN>
      <TRNTYPE>DEBIT
      <DTPOSTED>20261124120000
      <TRNAMT>-920.50
      <FITID>FIT-1002
      <MEMO>PAGAMENTO DAS SIMPLES NACIONAL
    </STMTTRN>
  </BANKMSGSRSV1>
</OFX>`;

    const res = parseBankStatement(
      'banco.ofx',
      ofxSample,
      'acc-cora-pj',
      'pj',
      new Set()
    );

    expect(res.format).toBe('ofx');
    expect(res.imported.length).toBe(2);
    expect(res.imported[0].date).toBe('2026-11-25');
    expect(res.imported[0].category).toBe('Receita');
    expect(res.imported[1].category).toBe('Impostos');
    expect(res.imported[1].amount).toBe(-920.5);
  });

  it('flags generic Pix descriptions for reconciliation review', () => {
    const res = classifyTransaction('PIX ENVIADO FULANO', -250, 'pf');
    expect(res.needsReview).toBe(true);
  });
});
