import { describe, expect, it } from 'vitest';
import {
  DEFAULT_FISCAL_PROFILE,
  DEFAULT_WHAT_IF_PARAMS,
  DEMO_WORKSPACE_STATE,
} from '../../data/mockFinancialData';
import { runMonteCarloProjection } from '../scenarioSimulator';

describe('scenarioSimulator', () => {
  it('is deterministic across runs and orders P10 <= P50 <= P90', () => {
    const input = {
      freeLiquidity: 60000,
      history: DEMO_WORKSPACE_STATE.historicalMonths,
      receivables: DEMO_WORKSPACE_STATE.receivables,
      commitments: DEMO_WORKSPACE_STATE.commitments,
      profile: DEFAULT_FISCAL_PROFILE,
      whatIf: DEFAULT_WHAT_IF_PARAMS,
      monthsAhead: 6,
      iterations: 500,
    };

    const runA = runMonteCarloProjection(input);
    const runB = runMonteCarloProjection(input);

    expect(runA.simulatedEndBalance).toBe(runB.simulatedEndBalance);
    expect(runA.points.length).toBe(12); // 6 historical + 6 projected

    const projected = runA.points.filter((p) => p.kind === 'projected');
    expect(projected.length).toBe(6);
    for (const pt of projected) {
      expect(pt.p10).not.toBeNull();
      expect(pt.projectedBalance).not.toBeNull();
      expect(pt.p90).not.toBeNull();
      expect(pt.p10!).toBeLessThanOrEqual(pt.projectedBalance!);
      expect(pt.projectedBalance!).toBeLessThanOrEqual(pt.p90!);
    }
  });

  it('detects breachMonth under severe negative income + sabbatical shock', () => {
    const stress = runMonteCarloProjection({
      freeLiquidity: 20000,
      history: DEMO_WORKSPACE_STATE.historicalMonths,
      receivables: [],
      commitments: DEMO_WORKSPACE_STATE.commitments,
      profile: DEFAULT_FISCAL_PROFILE,
      whatIf: {
        ...DEFAULT_WHAT_IF_PARAMS,
        events: [
          {
            id: 'sab-1',
            label: 'Sabático Total',
            kind: 'sabbatical',
            monthlyAmount: 0,
            startMonth: 1,
            endMonth: 5,
          },
        ],
      },
      monthsAhead: 6,
      iterations: 500,
    });

    expect(stress.breachMonth).not.toBeNull();
    expect(stress.endBalanceDelta).toBeLessThan(0);
  });

  it('increases simulated end balance when monthly contribution delta is positive', () => {
    const base = runMonteCarloProjection({
      freeLiquidity: 60000,
      history: DEMO_WORKSPACE_STATE.historicalMonths,
      receivables: DEMO_WORKSPACE_STATE.receivables,
      commitments: DEMO_WORKSPACE_STATE.commitments,
      profile: DEFAULT_FISCAL_PROFILE,
      whatIf: DEFAULT_WHAT_IF_PARAMS,
    });

    const boosted = runMonteCarloProjection({
      freeLiquidity: 60000,
      history: DEMO_WORKSPACE_STATE.historicalMonths,
      receivables: DEMO_WORKSPACE_STATE.receivables,
      commitments: DEMO_WORKSPACE_STATE.commitments,
      profile: DEFAULT_FISCAL_PROFILE,
      whatIf: {
        ...DEFAULT_WHAT_IF_PARAMS,
        monthlyContributionDelta: 1000,
      },
    });

    expect(boosted.simulatedEndBalance).toBeGreaterThan(base.simulatedEndBalance);
  });
});
