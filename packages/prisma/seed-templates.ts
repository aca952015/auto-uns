import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const templates = [
  {
    name: '常减压蒸馏装置',
    code: 'distillation-unit-v1',
    industry: 'petrochemical',
    unitType: 'DISTILLATION',
    description: '原油常减压蒸馏装置，包括加热炉、常压塔、减压塔、换热器等核心设备',
    status: 'ACTIVE' as const,
    equipmentSchemas: [
      {
        type: 'Heater',
        codePrefix: 'F',
        description: '加热炉',
        expectedAttributes: ['fuelType', 'heatLoad', 'tubeMaterial', 'furnaceType'],
      },
      {
        type: 'DistillationColumn',
        codePrefix: 'C',
        description: '蒸馏塔',
        expectedAttributes: ['trayCount', 'diameter', 'height', 'trayType', 'pressure'],
      },
      {
        type: 'Pump',
        codePrefix: 'P',
        description: '离心泵',
        expectedAttributes: ['flowRate', 'head', 'power', 'pumpType'],
      },
      {
        type: 'HeatExchanger',
        codePrefix: 'E',
        description: '换热器',
        expectedAttributes: ['heatTransferArea', 'shellSideFluid', 'tubeSideFluid', 'designPressure'],
      },
      {
        type: 'Condenser',
        codePrefix: 'E',
        description: '冷凝器',
        expectedAttributes: ['coolingMedium', 'heatDuty', 'designPressure'],
      },
      {
        type: 'Reboiler',
        codePrefix: 'E',
        description: '再沸器',
        expectedAttributes: ['heatDuty', 'heatingMedium', 'designPressure'],
      },
    ],
    namingConventions: {
      pattern: '^[A-Z]-\\d{4}$',
      description: '设备类型代码 + 4位数字编号，如 E-1201、P-1301',
      examples: ['E-1201', 'P-1301', 'C-1101', 'F-1001'],
      rules: [
        '第一位字母表示设备类型：E=换热器/冷凝器/再沸器, P=泵, C=塔/容器, F=加热炉',
        '第二位为分隔符"-"',
        '后四位数字：前两位为单元编号，后两位为序列号',
      ],
    },
    hierarchyRules: {
      levels: ['ENTERPRISE', 'SITE', 'AREA', 'UNIT', 'EQUIPMENT_MODULE', 'CONTROL_MODULE'],
      expectedDepth: 5,
      rootTypes: ['ENTERPRISE', 'SITE'],
      leafTypes: ['EQUIPMENT_MODULE', 'CONTROL_MODULE'],
    },
    fewShotExamples: [
      {
        documentSnippet: '常压塔 C-1101，塔径 3.2m，塔高 48m，浮阀塔盘 45 层，设计压力 0.35MPa',
        extracted: {
          entityType: 'EQUIPMENT_MODULE',
          name: '常压塔',
          equipmentId: 'C-1101',
          attributes: {
            diameter: '3.2m',
            height: '48m',
            trayCount: '45',
            trayType: '浮阀塔盘',
            pressure: '0.35MPa',
          },
        },
      },
      {
        documentSnippet: '原油泵 P-1301A/B，流量 850m³/h，扬程 180m，电机功率 560kW',
        extracted: {
          entityType: 'EQUIPMENT_MODULE',
          name: '原油泵',
          equipmentId: 'P-1301A',
          attributes: {
            flowRate: '850m³/h',
            head: '180m',
            power: '560kW',
            pumpType: '离心泵',
          },
        },
      },
    ],
  },
  {
    name: '催化裂化装置',
    code: 'fcc-unit-v1',
    industry: 'petrochemical',
    unitType: 'FCC',
    description: '重油催化裂化装置（FCC），包括反应器、再生器、分馏塔、主风机等',
    status: 'ACTIVE' as const,
    equipmentSchemas: [
      {
        type: 'Reactor',
        codePrefix: 'R',
        description: '反应器',
        expectedAttributes: ['reactorType', 'catalystType', 'designTemp', 'designPressure', 'riserDiameter'],
      },
      {
        type: 'Regenerator',
        codePrefix: 'R',
        description: '再生器',
        expectedAttributes: ['regenerationTemp', 'catalystHoldup', 'airDistribution'],
      },
      {
        type: 'Fractionator',
        codePrefix: 'C',
        description: '分馏塔',
        expectedAttributes: ['trayCount', 'diameter', 'pressure', 'drawStages'],
      },
      {
        type: 'Compressor',
        codePrefix: 'K',
        description: '压缩机/主风机',
        expectedAttributes: ['capacity', 'dischargePressure', 'power', 'compressorType'],
      },
      {
        type: 'AirBlower',
        codePrefix: 'C',
        description: '主风机',
        expectedAttributes: ['flowRate', 'pressureRise', 'power'],
      },
      {
        type: 'CatalystHopper',
        codePrefix: 'V',
        description: '催化剂罐',
        expectedAttributes: ['volume', 'catalystType', 'designPressure'],
      },
    ],
    namingConventions: {
      pattern: '^[A-Z]-\\d{4}$',
      description: '设备类型代码 + 4位数字编号',
      examples: ['R-2101', 'R-2201', 'C-2301', 'K-2401'],
      rules: [
        'R=反应器/再生器, C=塔/主风机, K=压缩机, V=容器/罐, E=换热器, P=泵',
        '前两位数字为单元编号（21=反应再生，23=分馏）',
        '后两位为序列号',
      ],
    },
    hierarchyRules: {
      levels: ['ENTERPRISE', 'SITE', 'AREA', 'UNIT', 'EQUIPMENT_MODULE', 'CONTROL_MODULE'],
      expectedDepth: 5,
      rootTypes: ['ENTERPRISE', 'SITE'],
      leafTypes: ['EQUIPMENT_MODULE', 'CONTROL_MODULE'],
    },
    fewShotExamples: [
      {
        documentSnippet: '提升管反应器 R-2101，直径 1.4m，高度 35m，反应温度 510°C，反应压力 0.28MPa',
        extracted: {
          entityType: 'EQUIPMENT_MODULE',
          name: '提升管反应器',
          equipmentId: 'R-2101',
          attributes: {
            riserDiameter: '1.4m',
            height: '35m',
            designTemp: '510°C',
            designPressure: '0.28MPa',
            reactorType: '提升管',
          },
        },
      },
      {
        documentSnippet: '主风机 K-2401，风量 3500Nm³/min，出口压力 0.38MPa，轴功率 4500kW',
        extracted: {
          entityType: 'EQUIPMENT_MODULE',
          name: '主风机',
          equipmentId: 'K-2401',
          attributes: {
            capacity: '3500Nm³/min',
            dischargePressure: '0.38MPa',
            power: '4500kW',
            compressorType: '轴流式',
          },
        },
      },
    ],
  },
  {
    name: '加氢裂化装置',
    code: 'hydrocracking-unit-v1',
    industry: 'petrochemical',
    unitType: 'HYDROCRACKING',
    description: '加氢裂化装置，高压临氢环境下的重质油裂化工艺',
    status: 'DRAFT' as const,
    equipmentSchemas: [
      {
        type: 'Reactor',
        codePrefix: 'R',
        description: '加氢反应器',
        expectedAttributes: ['reactorType', 'designPressure', 'designTemp', 'catalystBedCount', 'material'],
      },
      {
        type: 'Heater',
        codePrefix: 'F',
        description: '加热炉',
        expectedAttributes: ['heatLoad', 'tubeMaterial', 'designPressure'],
      },
      {
        type: 'Separator',
        codePrefix: 'V',
        description: '高压分离器',
        expectedAttributes: ['designPressure', 'designTemp', 'volume', 'separatorType'],
      },
      {
        type: 'Compressor',
        codePrefix: 'K',
        description: '循环氢压缩机',
        expectedAttributes: ['capacity', 'dischargePressure', 'power', 'compressorType'],
      },
      {
        type: 'HeatExchanger',
        codePrefix: 'E',
        description: '换热器',
        expectedAttributes: ['heatTransferArea', 'designPressure', 'designTemp'],
      },
      {
        type: 'HighPressurePump',
        codePrefix: 'P',
        description: '高压进料泵',
        expectedAttributes: ['flowRate', 'dischargePressure', 'power', 'pumpType'],
      },
    ],
    namingConventions: {
      pattern: '^[A-Z]-\\d{4}$',
      description: '设备类型代码 + 4位数字编号',
      examples: ['R-3101', 'K-3201', 'P-3301', 'V-3401'],
      rules: [
        'R=反应器, K=压缩机, P=泵, V=分离器/容器, E=换热器, F=加热炉',
        '前两位为单元编号，后两位为序列号',
      ],
    },
    hierarchyRules: {
      levels: ['ENTERPRISE', 'SITE', 'AREA', 'UNIT', 'EQUIPMENT_MODULE', 'CONTROL_MODULE'],
      expectedDepth: 5,
      rootTypes: ['ENTERPRISE', 'SITE'],
      leafTypes: ['EQUIPMENT_MODULE', 'CONTROL_MODULE'],
    },
    fewShotExamples: [
      {
        documentSnippet: '加氢裂化反应器 R-3101，设计压力 18.5MPa，设计温度 450°C，三层催化剂床层',
        extracted: {
          entityType: 'EQUIPMENT_MODULE',
          name: '加氢裂化反应器',
          equipmentId: 'R-3101',
          attributes: {
            designPressure: '18.5MPa',
            designTemp: '450°C',
            catalystBedCount: '3',
            reactorType: '固定床',
            material: '2.25Cr-1Mo',
          },
        },
      },
    ],
  },
  {
    name: '乙烯裂解装置',
    code: 'ethylene-cracker-v1',
    industry: 'petrochemical',
    unitType: 'ETHYLENE_CRACKING',
    description: '蒸汽裂解制乙烯装置，包括裂解炉、急冷塔、压缩机组、冷箱等',
    status: 'DRAFT' as const,
    equipmentSchemas: [
      {
        type: 'CrackingFurnace',
        codePrefix: 'F',
        description: '裂解炉',
        expectedAttributes: ['capacity', 'coilOutletTemp', 'coilMaterial', 'furnaceType', 'ethyleneYield'],
      },
      {
        type: 'QuenchTower',
        codePrefix: 'C',
        description: '急冷塔',
        expectedAttributes: ['diameter', 'height', 'pressure', 'quenchMedium'],
      },
      {
        type: 'Compressor',
        codePrefix: 'K',
        description: '裂解气压缩机',
        expectedAttributes: ['stages', 'dischargePressure', 'power', 'capacity'],
      },
      {
        type: 'ColdBox',
        codePrefix: 'E',
        description: '冷箱',
        expectedAttributes: ['coldEndTemp', 'heatDuty', 'designPressure'],
      },
      {
        type: 'Demethanizer',
        codePrefix: 'C',
        description: '脱甲烷塔',
        expectedAttributes: ['trayCount', 'diameter', 'pressure', 'topTemp'],
      },
      {
        type: 'Deethanizer',
        codePrefix: 'C',
        description: '脱乙烷塔',
        expectedAttributes: ['trayCount', 'diameter', 'pressure', 'topTemp'],
      },
    ],
    namingConventions: {
      pattern: '^[A-Z]-\\d{4}$',
      description: '设备类型代码 + 4位数字编号',
      examples: ['F-4101', 'K-4201', 'C-4301', 'E-4401'],
      rules: [
        'F=裂解炉/加热炉, K=压缩机, C=塔, E=冷箱/换热器, P=泵, V=容器',
        '前两位为单元编号（41=裂解，42=压缩，43=分离）',
        '后两位为序列号',
      ],
    },
    hierarchyRules: {
      levels: ['ENTERPRISE', 'SITE', 'AREA', 'UNIT', 'EQUIPMENT_MODULE', 'CONTROL_MODULE'],
      expectedDepth: 5,
      rootTypes: ['ENTERPRISE', 'SITE'],
      leafTypes: ['EQUIPMENT_MODULE', 'CONTROL_MODULE'],
    },
    fewShotExamples: [
      {
        documentSnippet: 'CBL 裂解炉 F-4101，年产乙烯 15 万吨，炉管出口温度 840°C，SRT-VI 型炉管',
        extracted: {
          entityType: 'EQUIPMENT_MODULE',
          name: 'CBL裂解炉',
          equipmentId: 'F-4101',
          attributes: {
            capacity: '15万吨/年',
            coilOutletTemp: '840°C',
            coilMaterial: 'HP-Mod',
            furnaceType: 'CBL',
            ethyleneYield: '33%',
          },
        },
      },
    ],
  },
];

async function main() {
  console.log('Start seeding unit templates...');

  for (const t of templates) {
    const existing = await prisma.unitTemplate.findUnique({
      where: { code: t.code },
    });

    if (existing) {
      console.log(`Template ${t.code} already exists, skipping.`);
      continue;
    }

    await prisma.unitTemplate.create({
      data: {
        name: t.name,
        code: t.code,
        industry: t.industry,
        unitType: t.unitType,
        description: t.description,
        status: t.status,
        equipmentSchemas: t.equipmentSchemas,
        namingConventions: t.namingConventions,
        hierarchyRules: t.hierarchyRules,
        fewShotExamples: t.fewShotExamples,
      },
    });

    console.log(`Created template: ${t.name} (${t.code})`);
  }

  console.log('Seeding finished.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
