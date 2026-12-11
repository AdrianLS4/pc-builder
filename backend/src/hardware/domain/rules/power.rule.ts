import type { PCBuild } from '../entities.ts';
import type { CompatibilityRule } from '../ports.ts';
import type { CompatibilityIssue, PowerBreakdown } from '../value-objects.ts';

const HEADROOM_SAFETY_MULTIPLIER = 1.25; // 25% transient spike headroom

export class PowerSupplyRule implements CompatibilityRule {
  public readonly ruleName = 'PowerSupplyRule';

  public static calculatePowerBreakdown(build: PCBuild): PowerBreakdown {
    let baseTdpWatts = 0;

    if (build.cpu) baseTdpWatts += build.cpu.specs.tdpWatts;
    if (build.motherboard) baseTdpWatts += build.motherboard.specs.tdpWatts;
    if (build.gpu) baseTdpWatts += build.gpu.specs.tdpWatts;
    if (build.cooler) baseTdpWatts += build.cooler.specs.tdpWatts;

    if (build.ram) {
      for (const kit of build.ram) {
        baseTdpWatts += kit.specs.tdpWatts;
      }
    }

    if (build.storage) {
      for (const drive of build.storage) {
        baseTdpWatts += drive.specs.tdpWatts;
      }
    }

    const calculatedRecommended = Math.ceil((baseTdpWatts * HEADROOM_SAFETY_MULTIPLIER) / 50) * 50;
    const gpuRecommended = build.gpu?.specs.recommendedPsuWatts ?? 0;
    const recommendedPsuWatts = Math.max(calculatedRecommended, gpuRecommended);

    const currentPsuWatts = build.psu?.specs.wattage ?? null;
    const headroomPercentage =
      currentPsuWatts !== null && baseTdpWatts > 0
        ? Math.round(((currentPsuWatts - baseTdpWatts) / currentPsuWatts) * 100)
        : null;

    return {
      baseTdpWatts,
      recommendedPsuWatts,
      currentPsuWatts,
      headroomPercentage,
    };
  }

  public evaluate(build: PCBuild): readonly CompatibilityIssue[] {
    const issues: CompatibilityIssue[] = [];
    const breakdown = PowerSupplyRule.calculatePowerBreakdown(build);

    if (!build.psu) {
      return issues;
    }

    if (build.psu.specs.wattage < breakdown.baseTdpWatts) {
      issues.push({
        code: 'PSU_INSUFFICIENT_WATTAGE',
        severity: 'ERROR',
        message: `Peligro eléctrico: El consumo base del equipo (${breakdown.baseTdpWatts}W) supera la capacidad total de la fuente ${build.psu.name} (${build.psu.specs.wattage}W).`,
        affectedCategories: ['PSU', 'CPU', 'GPU'],
      });
    } else if (build.psu.specs.wattage < breakdown.recommendedPsuWatts) {
      issues.push({
        code: 'PSU_LOW_HEADROOM',
        severity: 'WARNING',
        message: `Margen energético ajustado: La fuente ${build.psu.name} (${build.psu.specs.wattage}W) queda por debajo de los ${breakdown.recommendedPsuWatts}W recomendados para absorber picos transitorios.`,
        affectedCategories: ['PSU', 'GPU'],
      });
    }

    return issues;
  }
}
