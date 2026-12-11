import type { PCBuild } from '../entities.ts';
import type { CompatibilityRule } from '../ports.ts';
import type { CompatibilityIssue } from '../value-objects.ts';

export class PhysicalDimensionsRule implements CompatibilityRule {
  public readonly ruleName = 'PhysicalDimensionsRule';

  public evaluate(build: PCBuild): readonly CompatibilityIssue[] {
    const issues: CompatibilityIssue[] = [];
    const { motherboard, gpu, cooler, pcCase } = build;

    if (!pcCase) {
      return issues;
    }

    if (
      motherboard &&
      !pcCase.specs.supportedFormFactors.includes(motherboard.specs.formFactor)
    ) {
      issues.push({
        code: 'CASE_FORM_FACTOR_INCOMPATIBLE',
        severity: 'ERROR',
        message: `La placa madre ${motherboard.name} (${motherboard.specs.formFactor}) no entra en el gabinete ${pcCase.name} (soporta: ${pcCase.specs.supportedFormFactors.join(', ')}).`,
        affectedCategories: ['MOTHERBOARD', 'CASE'],
      });
    }

    if (gpu && gpu.specs.lengthMm > pcCase.specs.maxGpuLengthMm) {
      issues.push({
        code: 'GPU_TOO_LONG_FOR_CASE',
        severity: 'ERROR',
        message: `La tarjeta gráfica ${gpu.name} (${gpu.specs.lengthMm}mm) choca con el chasis del gabinete ${pcCase.name} (máximo permitido: ${pcCase.specs.maxGpuLengthMm}mm).`,
        affectedCategories: ['GPU', 'CASE'],
      });
    }

    if (
      cooler &&
      !cooler.specs.isLiquidAio &&
      cooler.specs.heightMm > pcCase.specs.maxCoolerHeightMm
    ) {
      issues.push({
        code: 'COOLER_TOO_TALL_FOR_CASE',
        severity: 'ERROR',
        message: `El disipador ${cooler.name} (${cooler.specs.heightMm}mm) no permite cerrar el panel lateral del gabinete ${pcCase.name} (máximo permitido: ${pcCase.specs.maxCoolerHeightMm}mm).`,
        affectedCategories: ['COOLER', 'CASE'],
      });
    }

    return issues;
  }
}
