const DEVICES = Object.freeze([
  {
    productId: 'track-battery-01',
    productSn: 'WD-BAT-240018',
    innerSn: 'WD-LOGGER-88241',
    modelId: 'track-model-01',
    outerModelName: 'SM-C1000V-G3',
    softwareVersion: '472.109',
    hardwareVersion: 'VHW1.5',
    plantId: 'p02',
    plantName: 'Silvio Bräuer',
    isBelong: true,
    displayComStatus: true,
    comStatus: 1,
    subType: 1,
    subTypeName: 'Sub-Master BMS',
  },
  {
    productId: 'track-inverter-01',
    productSn: 'WD-INV-20-0714',
    innerSn: 'WD-LOGGER-44709',
    modelId: 'track-model-02',
    outerModelName: 'CISION-30KW-100A',
    softwareVersion: 'V440.104',
    hardwareVersion: 'VHW2.1',
    plantId: 'p25',
    plantName: 'Wärmeverbund Nord',
    isBelong: true,
    displayComStatus: true,
    comStatus: 0,
    subType: 20,
    subTypeName: 'Inverter',
  },
  {
    productId: 'track-heater-01',
    productSn: 'WD-WM-180293',
    innerSn: 'WD-LOGGER-19306',
    modelId: 'track-model-03',
    outerModelName: 'WattMate S',
    softwareVersion: 'V26.16.15.15',
    hardwareVersion: 'VHW1.2',
    plantId: '',
    plantName: '',
    isBelong: false,
    displayComStatus: false,
    comStatus: null,
    subType: 2,
    subTypeName: 'Heater',
  },
  {
    productId: 'track-battery-02',
    productSn: 'WD-BAT-EXTERNAL-22',
    innerSn: 'WD-LOGGER-EXTERNAL-22',
    modelId: 'track-model-04',
    outerModelName: 'SM-800V-2.3kWh GEN3',
    softwareVersion: null,
    hardwareVersion: 'VHW1.0',
    plantId: 'external-plant-01',
    plantName: 'External installation',
    isBelong: false,
    displayComStatus: true,
    comStatus: 2,
    subType: 1,
    subTypeName: 'Sub-Master BMS',
  },
]);

function searchableValues(record) {
  return [record.productSn, record.innerSn]
    .map(value => String(value || '').toLocaleLowerCase());
}

export function createStubDeviceTrackStore() {
  return Object.freeze({
    search(keyword) {
      const query = String(keyword || '').trim().toLocaleLowerCase();
      if (!query) return Object.freeze([]);
      return Object.freeze(
        DEVICES.filter(record =>
          searchableValues(record).some(value => value.includes(query))
        ).map(record => Object.freeze({...record})),
      );
    },
  });
}
