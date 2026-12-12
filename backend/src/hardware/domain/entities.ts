import type {
  BuildAiEvaluation,
  ComponentCategory,
  CpuSocket,
  MotherboardFormFactor,
  RamStandard,
  StorageInterface,
} from './value-objects.ts';

export interface BaseComponent {
  readonly id: string;
  readonly sku: string;
  readonly name: string;
  readonly brand: string;
  readonly priceUsd: number;
  readonly stock: number;
  readonly imageUrl?: string;
}

export interface CpuSpecs {
  readonly category: 'CPU';
  readonly socket: CpuSocket;
  readonly tdpWatts: number;
  readonly supportedRam: readonly RamStandard[];
  readonly includesCooler: boolean;
  readonly hasIntegratedGraphics?: boolean;
}

export interface MotherboardSpecs {
  readonly category: 'MOTHERBOARD';
  readonly socket: CpuSocket;
  readonly formFactor: MotherboardFormFactor;
  readonly ramStandard: RamStandard;
  readonly ramSlots: number;
  readonly maxRamGb: number;
  readonly m2Slots: number;
  readonly sataPorts: number;
  readonly tdpWatts: number;
}

export interface RamSpecs {
  readonly category: 'RAM';
  readonly standard: RamStandard;
  readonly modulesCount: number;
  readonly capacityPerModuleGb: number;
  readonly speedMhz: number;
  readonly tdpWatts: number;
}

export interface GpuSpecs {
  readonly category: 'GPU';
  readonly vramGb: number;
  readonly tdpWatts: number;
  readonly lengthMm: number;
  readonly recommendedPsuWatts: number;
}

export interface StorageSpecs {
  readonly category: 'STORAGE';
  readonly interfaceType: StorageInterface;
  readonly capacityGb: number;
  readonly tdpWatts: number;
}

export interface PsuSpecs {
  readonly category: 'PSU';
  readonly wattage: number;
  readonly efficiencyRating: '80+ White' | '80+ Bronze' | '80+ Gold' | '80+ Platinum' | '80+ Titanium';
  readonly modular: boolean;
}

export interface CaseSpecs {
  readonly category: 'CASE';
  readonly supportedFormFactors: readonly MotherboardFormFactor[];
  readonly maxGpuLengthMm: number;
  readonly maxCoolerHeightMm: number;
}

export interface CoolerSpecs {
  readonly category: 'COOLER';
  readonly supportedSockets: readonly CpuSocket[];
  readonly heightMm: number;
  readonly maxTdpCapacityWatts: number;
  readonly isLiquidAio: boolean;
  readonly tdpWatts: number;
}

export type ComponentSpecs =
  | CpuSpecs
  | MotherboardSpecs
  | RamSpecs
  | GpuSpecs
  | StorageSpecs
  | PsuSpecs
  | CaseSpecs
  | CoolerSpecs;

export type HardwareComponent<TSpecs extends ComponentSpecs = ComponentSpecs> = BaseComponent & {
  readonly specs: TSpecs;
};

export interface PCBuild {
  readonly id?: string;
  readonly name: string;
  readonly ownerId?: string;
  readonly includeAssemblyService?: boolean;
  readonly priceBuildEnsamble?: number | null;
  readonly targetBudgetUsd?: number | null;
  readonly cpu?: HardwareComponent<CpuSpecs>;
  readonly motherboard?: HardwareComponent<MotherboardSpecs>;
  readonly ram?: readonly HardwareComponent<RamSpecs>[];
  readonly gpu?: HardwareComponent<GpuSpecs>;
  readonly storage?: readonly HardwareComponent<StorageSpecs>[];
  readonly psu?: HardwareComponent<PsuSpecs>;
  readonly pcCase?: HardwareComponent<CaseSpecs>;
  readonly cooler?: HardwareComponent<CoolerSpecs>;
}

export interface SharedBuild {
  readonly shareCode: string;
  readonly build: PCBuild;
  readonly totalPriceUsd: number;
  readonly priceBuildEnsamble?: number | null;
  readonly isCompatible: boolean;
  readonly aiEvaluation?: BuildAiEvaluation;
  readonly createdAt: Date;
  readonly updatedAt?: Date;
}
