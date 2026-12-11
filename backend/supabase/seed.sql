-- ============================================================================
-- SEED DATA: REAL-WORLD HARDWARE CATALOG FOR LOCAL TESTING
-- ============================================================================

insert into public.hardware_components (sku, name, brand, category, price_usd, stock, specs)
values
  (
    'AMD-R7-7800X3D',
    'AMD Ryzen 7 7800X3D',
    'AMD',
    'CPU',
    399.99,
    12,
    '{
      "category": "CPU",
      "socket": "AM5",
      "tdpWatts": 120,
      "supportedRam": ["DDR5"],
      "includesCooler": false,
      "hasIntegratedGraphics": true
    }'::jsonb
  ),
  (
    'INTEL-I5-14600K',
    'Intel Core i5-14600K',
    'Intel',
    'CPU',
    299.99,
    15,
    '{
      "category": "CPU",
      "socket": "LGA1700",
      "tdpWatts": 181,
      "supportedRam": ["DDR4", "DDR5"],
      "includesCooler": false,
      "hasIntegratedGraphics": true
    }'::jsonb
  ),
  (
    'MSI-B650-TOMAHAWK',
    'MSI MAG B650 Tomahawk WiFi',
    'MSI',
    'MOTHERBOARD',
    219.99,
    8,
    '{
      "category": "MOTHERBOARD",
      "socket": "AM5",
      "formFactor": "ATX",
      "ramStandard": "DDR5",
      "ramSlots": 4,
      "maxRamGb": 192,
      "m2Slots": 3,
      "sataPorts": 6,
      "tdpWatts": 55
    }'::jsonb
  ),
  (
    'ASUS-B760I-STRIX',
    'ASUS ROG Strix B760-I Gaming WiFi',
    'ASUS',
    'MOTHERBOARD',
    214.99,
    5,
    '{
      "category": "MOTHERBOARD",
      "socket": "LGA1700",
      "formFactor": "Mini-ITX",
      "ramStandard": "DDR5",
      "ramSlots": 2,
      "maxRamGb": 96,
      "m2Slots": 2,
      "sataPorts": 4,
      "tdpWatts": 45
    }'::jsonb
  ),
  (
    'COR-DDR5-32GB-6000',
    'Corsair Vengeance 32GB (2x16GB) DDR5-6000 CL30',
    'Corsair',
    'RAM',
    114.99,
    20,
    '{
      "category": "RAM",
      "standard": "DDR5",
      "modulesCount": 2,
      "capacityPerModuleGb": 16,
      "speedMhz": 6000,
      "tdpWatts": 10
    }'::jsonb
  ),
  (
    'ASUS-RTX4080S-TUF',
    'ASUS TUF Gaming GeForce RTX 4080 Super 16GB',
    'ASUS',
    'GPU',
    1049.99,
    4,
    '{
      "category": "GPU",
      "vramGb": 16,
      "tdpWatts": 320,
      "lengthMm": 348,
      "recommendedPsuWatts": 750
    }'::jsonb
  ),
  (
    'SAM-990PRO-2TB',
    'Samsung 990 PRO 2TB NVMe PCIe 4.0',
    'Samsung',
    'STORAGE',
    169.99,
    25,
    '{
      "category": "STORAGE",
      "interfaceType": "NVMe_PCIe_4",
      "capacityGb": 2000,
      "tdpWatts": 8
    }'::jsonb
  ),
  (
    'COR-RM850E-ATX3',
    'Corsair RM850e 850W 80+ Gold ATX 3.0',
    'Corsair',
    'PSU',
    119.99,
    14,
    '{
      "category": "PSU",
      "wattage": 850,
      "efficiencyRating": "80+ Gold",
      "modular": true
    }'::jsonb
  ),
  (
    'NZXT-H7-FLOW',
    'NZXT H7 Flow ATX Mid Tower',
    'NZXT',
    'CASE',
    129.99,
    9,
    '{
      "category": "CASE",
      "supportedFormFactors": ["Mini-ITX", "Micro-ATX", "ATX", "E-ATX"],
      "maxGpuLengthMm": 400,
      "maxCoolerHeightMm": 185
    }'::jsonb
  ),
  (
    'TR-PA120-SE',
    'Thermalright Peerless Assassin 120 SE',
    'Thermalright',
    'COOLER',
    35.90,
    30,
    '{
      "category": "COOLER",
      "supportedSockets": ["AM4", "AM5", "LGA1200", "LGA1700"],
      "heightMm": 155,
      "maxTdpCapacityWatts": 245,
      "isLiquidAio": false,
      "tdpWatts": 5
    }'::jsonb
  )
on conflict (sku) do update set
  price_usd = excluded.price_usd,
  stock = excluded.stock,
  specs = excluded.specs;
