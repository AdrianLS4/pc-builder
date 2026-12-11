import type { PCBuild } from '../entities.ts';
import type { CompatibilityRule } from '../ports.ts';
import type { CompatibilityIssue } from '../value-objects.ts';

export class SocketCompatibilityRule implements CompatibilityRule {
  public readonly ruleName = 'SocketCompatibilityRule';

  public evaluate(build: PCBuild): readonly CompatibilityIssue[] {
    const issues: CompatibilityIssue[] = [];
    const { cpu, motherboard, cooler } = build;

    if (cpu && motherboard && cpu.specs.socket !== motherboard.specs.socket) {
      issues.push({
        code: 'SOCKET_MISMATCH_CPU_MOTHERBOARD',
        severity: 'ERROR',
        message: `Incompatibilidad física: El CPU ${cpu.name} (${cpu.specs.socket}) no encaja en la placa madre ${motherboard.name} (${motherboard.specs.socket}).`,
        affectedCategories: ['CPU', 'MOTHERBOARD'],
      });
    }

    if (cpu && cooler && !cooler.specs.supportedSockets.includes(cpu.specs.socket)) {
      issues.push({
        code: 'SOCKET_MISMATCH_CPU_COOLER',
        severity: 'ERROR',
        message: `El cooler ${cooler.name} no incluye anclajes compatibles con el socket ${cpu.specs.socket}.`,
        affectedCategories: ['CPU', 'COOLER'],
      });
    }

    if (cpu && !cpu.specs.includesCooler && !cooler) {
      issues.push({
        code: 'MISSING_CPU_COOLER',
        severity: 'WARNING',
        message: `El procesador ${cpu.name} no incluye disipador de fábrica. Necesitás agregar un Cooler dedicado.`,
        affectedCategories: ['CPU', 'COOLER'],
      });
    }

    return issues;
  }
}
