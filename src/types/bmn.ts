export interface BmnItem {
  id: string;
  kodeBarang: string;
  nup: string;
  namaBarang: string;
  jumlah: number;
  keterangan: string;
  fotoDataUrl?: string;
  fotoName?: string;
  lampirkanFoto: boolean;
}

export interface ProposalFormState {
  unitSelection: string;
  unitManual: string;
  tanggalSurat: string;
  mengetahuiJabatan: string;
  mengetahuiNama: string;
  mengetahuiNip: string;
  mengusulkanJabatan: string;
  mengusulkanNama: string;
  mengusulkanNip: string;
  ttdMengetahui: string | null;
  ttdMengusulkan: string | null;
  ttdMenyetujui: string | null;
  lampirkanFotoGlobal: boolean;
}

/**
 * DATA PEJABAT MENYETUJUI (TETAP / LOCKED - TENGAH BAWAH)
 * Ubah konstanta di bawah ini apabila terdapat pergantian resmi
 * pimpinan Balai Labkesmas Batam di masa mendatang.
 */
export const LOCKED_APPROVER = {
  jabatan: 'Plt. Kepala Balai Labkesmas Batam',
  nama: 'Zulhirdan Siregar, S.T., M.H.',
  nip: '197711152006041001',
} as const;

export const MANUAL_UNIT_VALUE = '__manual__';

export interface UnitOfficial {
  unit: string;
  jabatan: string;
  nama: string;
  nip: string;
}

/**
 * DAFTAR UNIT PENGUSUL & PEJABAT MENGETAHUI RESMI BALAI LABKESMAS BATAM
 * Saat user memilih Sub Bag / Timker / Instalasi, Jabatan, Nama, dan NIP
 * Pihak Mengetahui otomatis terisi sesuai daftar di bawah ini.
 */
export const UNIT_DIRECTORY: UnitOfficial[] = [
  {
    unit: 'Tim Kerja Program Layanan',
    jabatan: 'Ketua Tim Kerja Program Layanan',
    nama: 'Rencana, S.Si, M.Kes',
    nip: '197301232001121001',
  },
  {
    unit: 'Tim Kerja Mutu, Penguatan SDM dan Kemitraan',
    jabatan: 'Ketua Tim Kerja Mutu, Penguatan SDM dan Kemitraan',
    nama: 'Sri Handayani, S.Si, M.Sc',
    nip: '197801302009122002',
  },
  {
    unit: 'Tim Kerja Surveilans Penyakit, Faktor Risiko Kesehatan dan Kejadian Luar Biasa (KLB)',
    jabatan:
      'Ketua Tim Kerja Surveilans Penyakit, Faktor Risiko Kesehatan dan Kejadian Luar Biasa (KLB)',
    nama: 'Triana Wardhani, SKM.,MPH',
    nip: '197610252000032001',
  },
  {
    unit: 'Instalasi Sampling, Reagensia, dan Sterilisasi',
    jabatan: 'Ka. Inst. Sampling, Reagensia, dan Sterilisasi',
    nama: 'Zulhirdan Siregar, ST,M.H',
    nip: '197711152006041001',
  },
  {
    unit: 'Instalasi Patologi Klinik dan Immunologi',
    jabatan: 'Ka. Inst. Patologi Klinik dan Immunologi',
    nama: 'dr. Tiara Dwi Pratiwi',
    nip: '199112132018012000',
  },
  {
    unit: 'Instalasi Mikrobiologi dan Biomolekuler',
    jabatan: 'Ka. Inst. Mikrobiologi dan Biomolekuler',
    nama: 'Anita Sofia, S.Kes,M.Sc',
    nip: '198610202009122003',
  },
  {
    unit: 'Instalasi Kesehatan Lingkungan, Vektor dan Binatang Pembawa Penyakit',
    jabatan:
      'Ka. Inst. Kesehatan Lingkungan, Vektor dan Binatang Pembawa Penyakit',
    nama: 'Budi Prayitno, SKM, MKM',
    nip: '197802112002121004',
  },
  {
    unit: 'Instalasi Keselamatan dan Kesehatan Kerja (K3), Pengelolaan Limbah dan Biorepositori',
    jabatan:
      'Ka. Inst. Keselamatan dan Kesehatan Kerja (K3), Pengelolaan Limbah dan Biorepositori',
    nama: 'Imam Dzakirin, S.Kes',
    nip: '197309202006041008',
  },
  {
    unit: 'Instalasi Sarana dan Prasarana, Kalibrasi dan Pemanfaatan Teknologi Tepat Guna',
    jabatan:
      'Ka. Inst. Sarana dan Prasarana, Kalibrasi dan Pemanfaatan Teknologi Tepat Guna',
    nama: 'Muhammad. Rusdi',
    nip: '197505122005011004',
  },
  {
    unit: 'Tim Kerja Dukungan Manajemen',
    jabatan: 'Ketua Tim Kerja Dukungan Manajemen',
    nama: 'Firdaus Yustisia Sembiring, SKM . M.Kes',
    nip: '196910171995031001',
  },
];

export const UNIT_OPTIONS: string[] = UNIT_DIRECTORY.map((item) => item.unit);

export function findUnitOfficial(unitName: string): UnitOfficial | undefined {
  return UNIT_DIRECTORY.find((item) => item.unit === unitName);
}

export function suggestMengetahuiJabatan(unitName: string): string {
  const matched = findUnitOfficial(unitName);
  if (matched) return matched.jabatan;

  const trimmed = unitName.trim();
  if (!trimmed) return '';
  if (/^subbagian\s+/i.test(trimmed)) {
    return `Kepala ${trimmed}`;
  }
  if (/^sub\s*bag(?:ian)?\s+/i.test(trimmed)) {
    return `Kepala ${trimmed}`;
  }
  if (/^tim\s*kerja\s+/i.test(trimmed)) {
    return `Ketua ${trimmed}`;
  }
  if (/^timker\s+/i.test(trimmed)) {
    return `Ketua Tim Kerja ${trimmed.replace(/^timker\s+/i, '')}`;
  }
  if (/^instalasi\s+/i.test(trimmed)) {
    return `Ka. Inst. ${trimmed.replace(/^instalasi\s+/i, '')}`;
  }
  return `Ka. Inst. ${trimmed}`;
}

export const CONDITION_QUICK_OPTIONS: string[] = [
  'Rusak Berat',
  'Rusak Ringan / Tidak Efisien',
  'Kadaluarsa',
];

export function getTodayIsoDate(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function formatTanggalIndonesia(isoDate: string): string {
  if (!isoDate) return '............................';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const dateObj = new Date(year, month, day);
  if (Number.isNaN(dateObj.getTime())) return isoDate;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(dateObj);
}

export function createNewItemId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `bmn-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function getInitialDummyItems(): BmnItem[] {
  return [
    {
      id: 'dummy-1',
      kodeBarang: '3.07.01.01.003',
      nup: '1',
      namaBarang: 'Tensimeter Air Raksa / Sphygmomanometer',
      jumlah: 1,
      keterangan: 'Rusak Berat',
      lampirkanFoto: true,
    },
    {
      id: 'dummy-2',
      kodeBarang: '3.07.01.01.003',
      nup: '2',
      namaBarang: 'Tensimeter Air Raksa / Sphygmomanometer',
      jumlah: 1,
      keterangan: 'Rusak Berat',
      lampirkanFoto: true,
    },
    {
      id: 'dummy-3',
      kodeBarang: '3.07.01.01.003',
      nup: '3',
      namaBarang: 'Tensimeter Air Raksa / Sphygmomanometer',
      jumlah: 1,
      keterangan: 'Rusak Berat',
      lampirkanFoto: true,
    },
    {
      id: 'dummy-4',
      kodeBarang: '3.07.01.01.014',
      nup: '1',
      namaBarang: 'Timbangan Badan Dewasa',
      jumlah: 1,
      keterangan: 'Rusak Berat',
      lampirkanFoto: true,
    },
    {
      id: 'dummy-5',
      kodeBarang: '3.07.01.01.014',
      nup: '2',
      namaBarang: 'Timbangan Badan Dewasa',
      jumlah: 1,
      keterangan: 'Rusak Berat',
      lampirkanFoto: true,
    },
    {
      id: 'dummy-6',
      kodeBarang: '3.07.01.01.014',
      nup: '3',
      namaBarang: 'Timbangan Badan Dewasa',
      jumlah: 1,
      keterangan: 'Rusak Berat',
      lampirkanFoto: true,
    },
    {
      id: 'dummy-7',
      kodeBarang: '3.08.01.04.012',
      nup: '1',
      namaBarang: 'Glucose Analyzer',
      jumlah: 1,
      keterangan: 'Rusak Berat',
      lampirkanFoto: true,
    },
    {
      id: 'dummy-8',
      kodeBarang: '3.10.01.02.001',
      nup: '1',
      namaBarang: 'P.C Unit',
      jumlah: 1,
      keterangan: 'Rusak Ringan / Tidak Efisien',
      lampirkanFoto: true,
    },
  ];
}

export function getInitialFormState(): ProposalFormState {
  const defaultOfficial = UNIT_DIRECTORY[0];
  return {
    unitSelection: defaultOfficial.unit,
    unitManual: '',
    tanggalSurat: getTodayIsoDate(),
    mengetahuiJabatan: defaultOfficial.jabatan,
    mengetahuiNama: defaultOfficial.nama,
    mengetahuiNip: defaultOfficial.nip,
    mengusulkanJabatan: '',
    mengusulkanNama: '',
    mengusulkanNip: '',
    ttdMengetahui: null,
    ttdMengusulkan: null,
    ttdMenyetujui: null,
    lampirkanFotoGlobal: true,
  };
}
