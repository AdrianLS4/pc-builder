import type { PCBuild } from '../entities.ts';
import type { BuildValidationReport, CompatibilityRule } from '../ports.ts';
import { PhysicalDimensionsRule } from './dimensions.rule.ts';
import { PowerSupplyRule } from './power.rule.ts';
import { RamCompatibilityRule } from './ram.rule.ts';
import { SocketCompatibilityRule } from './socket.rule.ts';
import { GraphicsOutputRule } from './graphics.rule.ts';

export class GuardianAngelRuleEngine {
  private readonly rules: readonly CompatibilityRule[];

  public constructor(customRules?: readonly CompatibilityRule[]) {
    this.rules = customRules ?? [
      new SocketCompatibilityRule(),
      new GraphicsOutputRule(),
      new RamCompatibilityRule(),
      new PhysicalDimensionsRule(),
      new PowerSupplyRule(),
    ];
  }

  public validate(build: PCBuild): BuildValidationReport {
    const issues = this.rules.flatMap((rule) => rule.evaluate(build));
    const hasBlockingErrors = issues.some((issue) => issue.severity === 'ERROR');
    const power = PowerSupplyRule.calculatePowerBreakdown(build);
    const totalPriceUsd = this.calculateTotalPrice(build);

    return {
      isCompatible: !hasBlockingErrors,
      issues,
      power,
      totalPriceUsd,
    };
  }

  private calculateTotalPrice(build: PCBuild): number {
    let total = 0;
    if (build.cpu) total += build.cpu.priceUsd;
    if (build.motherboard) total += build.motherboard.priceUsd;
    if (build.gpu) total += build.gpu.priceUsd;
    if (build.psu) total += build.psu.priceUsd;
    if (build.pcCase) total += build.pcCase.priceUsd;
    if (build.cooler) total += build.cooler.priceUsd;

    if (build.ram) {
      for (const kit of build.ram) total += kit.priceUsd;
    }
    if (build.storage) {
      for (const drive of build.storage) total += drive.priceUsd;
    }

    return Number(total.toFixed(2));
  }
}
