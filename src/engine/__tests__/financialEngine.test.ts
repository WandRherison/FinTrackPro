import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FISCAL_PROFILE,
  DEFAULT_WHAT_IF_PARAMS,
  DEMO_WORKSPACE_STATE,
} from '../../data/mockFinancialData';
import {
  calculateEfficiencyMatrix,
  calculateEqualizedProLabore,
  calculateLiquiditySummary,
  calculateRunway,
  calculateTaxEstimate,
} from '../financialEngine';

describe('financialEngine', () => {
  it('calculates MEI fixed DAS and flags 80% annual limit alert', () => {
    const res = calculateTaxEstimate(6500, 0, 0, {
      ...DEFAULT_FISCAL_PROFILE,
      regime: 'mei',
      meiMonthlyDas: 81.9,
      meiAnnualLimit: 81000,
    });

    expect(res.totalTax).toBe(82);
    expect(res.meiLimitUtilizationPercent).toBeGreaterThanOrEqual(80);
    expect(res.alerts.length).toBe(1);
  });

  it('calculates Simples Nacional tax and Fator R 28% pro-labore', () => {
    const res = calculateTaxEstimate(10000, 0, 0, {
      ...DEFAULT_FISCAL_PROFILE,
      regime: 'simples_nacional',
      simplesRatePercent: 10,
      factorREnabled: true,
    });

    // 10% of 10000 = 1000; 28% pro-labore = 2800; 11% INSS = 308 -> 1308
    expect(res.factorRProLabore).toBe(2800);
    expect(res.totalTax).toBe(1308);
    expect(res.alerts.length).toBe(1);
  });

  it('calculates PF Autonomo progressive IRPF + INSS accurately', () => {
    const res = calculateTaxEstimate(0, 6000, 1000, {
      ...DEFAULT_FISCAL_PROFILE,
      regime: 'pf_autonomo',
    });

    // Taxable base = 5000 (> 4664.68 -> 27.5% - 896 = 479) + INSS (20% of 6000 = 1200) -> 1679
    expect(res.totalTax).toBe(1679);
  });

  it('excludes Tax Lockbox and illiquid assets from free liquidity', () => {
    const liq = calculateLiquiditySummary(DEMO_WORKSPACE_STATE.accounts, 4000, 1000);
    // immediatePF = 8600 + 35000 = 43600
    // immediatePJ = 24800 -> freePJ = 24800 - 4000 - 1000 = 19800
    // freeLiquidity = 43600 + 19800 = 63400
    expect(liq.immediatePF).toBe(43600);
    expect(liq.immediatePJ).toBe(24800);
    expect(liq.freeLiquidity).toBe(63400);
    expect(liq.creditCardInvoiceTotal).toBe(3420);
  });

  it('increases runway in survival mode compared to normal mode', () => {
    const normal = calculateRunway(
      DEMO_WORKSPACE_STATE.accounts,
      DEMO_WORKSPACE_STATE.historicalMonths,
      DEMO_WORKSPACE_STATE.commitments,
      DEFAULT_FISCAL_PROFILE,
      DEFAULT_WHAT_IF_PARAMS,
      'normal'
    );
    const survival = calculateRunway(
      DEMO_WORKSPACE_STATE.accounts,
      DEMO_WORKSPACE_STATE.historicalMonths,
      DEMO_WORKSPACE_STATE.commitments,
      DEFAULT_FISCAL_PROFILE,
      DEFAULT_WHAT_IF_PARAMS,
      'survival'
    );

    expect(survival.months).toBeGreaterThan(normal.months);
    expect(survival.safeMonthlyCost).toBeLessThan(normal.safeMonthlyCost);
  });

  it('computes equalized pro-labore below mean net income when volatility exists', () => {
    const eq = calculateEqualizedProLabore(
      DEMO_WORKSPACE_STATE.historicalMonths,
      DEFAULT_FISCAL_PROFILE
    );
    expect(eq.stdDev).toBeGreaterThan(0);
    expect(eq.safeProLabore).toBeLessThanOrEqual(eq.meanNetIncome);
  });

  it('excludes internal transfers from 50/30/20 efficiency matrix', () => {
    const matrix = calculateEfficiencyMatrix(
      DEMO_WORKSPACE_STATE.transactions,
      DEMO_WORKSPACE_STATE.historicalMonths,
      DEFAULT_FISCAL_PROFILE,
      DEFAULT_WHAT_IF_PARAMS
    );

    const fixed = matrix.find((c) => c.id === 'fixed');
    // Only Aluguel (-3200) + AWS (-680) = 3880 (the -6500 internal transfer must NOT count)
    expect(fixed?.actualAmount).toBe(3880);
  });
});
