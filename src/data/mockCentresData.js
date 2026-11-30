/**
 * ============================================================================
 * SUPOSHIT SYNTHETIC DEMO DATA – ADMINISTRATIVE CENTRES & JURISDICTIONS
 * ============================================================================
 * 
 * Notice: Synthetic administrative dataset for Anganwadi centres and catchment
 * zones. Used for data-driven centre selection in registration workflows.
 */

export const MOCK_STATES = [
  { id: 'UP', name: 'Uttar Pradesh' },
  { id: 'MP', name: 'Madhya Pradesh' },
  { id: 'BR', name: 'Bihar' },
];

export const MOCK_DISTRICTS = {
  UP: [
    { id: 'VAR', name: 'Varanasi' },
    { id: 'LKO', name: 'Lucknow' },
    { id: 'GKP', name: 'Gorakhpur' },
  ],
  MP: [
    { id: 'BPL', name: 'Bhopal' },
    { id: 'IND', name: 'Indore' },
  ],
  BR: [
    { id: 'PAT', name: 'Patna' },
  ],
};

export const MOCK_BLOCKS = {
  VAR: [
    { id: 'KVP', name: 'Kashi Vidyapeeth' },
    { id: 'PIN', name: 'Pindara' },
    { id: 'SEV', name: 'Sevapuri' },
  ],
  LKO: [
    { id: 'BAK', name: 'Bakshi Ka Talab' },
    { id: 'SAR', name: 'Sarojini Nagar' },
  ],
  GKP: [
    { id: 'BHA', name: 'Bhathat' },
  ],
};

export const MOCK_CENTRES = [
  {
    id: 'awc-04',
    code: 'AWC-UP-VAR-04',
    name: 'AWC-04 Rampur',
    village: 'Rampur',
    blockId: 'KVP',
    districtId: 'VAR',
    stateId: 'UP',
    workerName: 'Suman Devi',
  },
  {
    id: 'awc-02',
    code: 'AWC-UP-VAR-02',
    name: 'AWC-02 Shivpur',
    village: 'Shivpur',
    blockId: 'KVP',
    districtId: 'VAR',
    stateId: 'UP',
    workerName: 'Meera Yadav',
  },
  {
    id: 'awc-08',
    code: 'AWC-UP-VAR-08',
    name: 'AWC-08 Chitaipur',
    village: 'Chitaipur',
    blockId: 'KVP',
    districtId: 'VAR',
    stateId: 'UP',
    workerName: 'Anita Gupta',
  },
  {
    id: 'awc-12',
    code: 'AWC-UP-VAR-12',
    name: 'AWC-12 Pindara North',
    village: 'Pindara',
    blockId: 'PIN',
    districtId: 'VAR',
    stateId: 'UP',
    workerName: 'Sunita Patel',
  },
];

export const GUARDIAN_RELATIONSHIPS = [
  { value: 'Mother', label: 'Mother' },
  { value: 'Father', label: 'Father' },
  { value: 'Grandmother', label: 'Grandmother' },
  { value: 'Grandfather', label: 'Grandfather' },
  { value: 'Legal Guardian', label: 'Legal Guardian' },
  { value: 'Other Relative', label: 'Other Relative' },
];

export const MEASUREMENT_METHODS = [
  { value: 'recumbent_length', label: 'Recumbent Length (Lying Down – Infants < 2 yrs)' },
  { value: 'standing_height', label: 'Standing Height (Stadiometer – Children ≥ 2 yrs)' },
];
