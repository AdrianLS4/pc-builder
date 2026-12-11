import type { PCBuild } from '../entities.ts';
import type { CompatibilityRule } from '../ports.ts';
import type { CompatibilityIssue } from '../value-objects.ts';

export class RamCompatibilityRule implements CompatibilityRule {
  public readonly ruleName = 'RamCompatibilityRule';

  public evaluate(build: PCBuild): readonly CompatibilityIssue[] {
    const issues: CompatibilityIssue[] = [];
    const { cpu, motherboard, ram } = build;

    if (!ram || ram.length === 0) {
      return issues;
    }

    let totalModules = 0;
    let totalCapacityGb = 0;

    for (const kit of ram) {
      totalModules += kit.specs.modulesCount;
      totalCapacityGb += kit.specs.modulesCount * kit.specs.capacityPerModuleGb;

      if (motherboard && kit.specs.standard !== motherboard.specs.ramStandard) {
        issues.push({
          code: 'RAM_STANDARD_MISMATCH_MOTHERBOARD',
          severity: 'ERROR',
          message: `La memoria ${kit.name} (${kit.specs.standard}) es físicamente incompatible con la placa madre ${motherboard.name} (${motherboard.specs.ramStandard}).`,
          affectedCategories: ['RAM', 'MOTHERBOARD'],
        });
      }

      if (cpu && !cpu.specs.supportedRam.includes(kit.specs.standard)) {
        issues.push({
          code: 'RAM_STANDARD_MISMATCH_CPU',
          severity: 'ERROR',
          message: `El controlador de memoria del CPU ${cpu.name} no soporta memorias ${kit.specs.standard}.`,
          affectedCategories: ['RAM', 'CPU'],
        });
      }
    }

    if (motherboard && totalModules > motherboard.specs.ramSlots) {
      issues.push({
        code: 'RAM_SLOTS_EXCEEDED',
        severity: 'ERROR',
        message: `Seleccionaste ${totalModules} módulos de RAM pero la placa madre ${motherboard.name} solo posee ${motherboard.specs.ramSlots} ranuras DIMM.`,
        affectedCategories: ['RAM', 'MOTHERBOARD'],
      });
    }

    if (motherboard && totalCapacityGb > motherboard.specs.maxRamGb) {
      issues.push({
        code: 'RAM_CAPACITY_EXCEEDED',
        severity: 'ERROR',
        message: `El total de ${totalCapacityGb}GB de RAM supera el máximo soportado por la placa madre (${motherboard.specs.maxRamGb}GB).`,
        affectedCategories: ['RAM', 'MOTHERBOARD'],
      });
    }

    return issues;
  }
}
