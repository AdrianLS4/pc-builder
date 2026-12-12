import type { PCBuild } from '../entities.ts';
import type { CompatibilityRule } from '../ports.ts';
import type { CompatibilityIssue } from '../value-objects.ts';
import { getGraphicsCapability } from '../graphics-capability.ts';

export class GraphicsOutputRule implements CompatibilityRule {
  public readonly ruleName = 'GraphicsOutputRule';

  public evaluate(build: PCBuild): readonly CompatibilityIssue[] {
    if (!build.cpu || build.gpu) return [];
    const capability = getGraphicsCapability(build.cpu.name, build.cpu.specs.hasIntegratedGraphics);
    if (capability === 'integrated') return [];
    return [{
      code: 'MISSING_DEDICATED_GPU',
      severity: 'ERROR',
      message: capability === 'unverified'
        ? `No está confirmado que ${build.cpu.name} tenga gráficos integrados. Agregá una tarjeta gráfica dedicada para asegurar que el equipo dé imagen.`
        : `El procesador ${build.cpu.name} no tiene gráficos integrados. Es obligatorio agregar una tarjeta gráfica dedicada; sin ella el equipo no dará imagen.`,
      affectedCategories: ['CPU', 'GPU'],
    }];
  }
}
