import { openDB, DBSchema, IDBPDatabase } from 'idb';

export interface User {
  id?: number;
  username: string;
  namaLengkap: string;
  role: 'superuser' | 'officer';
  passwordHash: string;
  aktif: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Patient {
  noRM: string;
  namaPasien: string;
  episodeNo: string;
  ward: string;
  roomName: string;
  roomType: string;
  bedCode: string;
  dpjp: string;
  dob: string;
  agama: string;
  sexDesc: string;
  admissionDate: string;
  dischargeDate: string | null;
  medicalDischarge: string | null;
  payor: string;
  statusBPJS: string;
  diagnosaMasuk: string;
  diagnosakUtama: string;
  diagnosaTambahan: string;
  alertVIP: string;
  noHpPJ?: string;
  status: 'aktif' | 'pulang' | 'pulang_pending';
  sumberData?: 'manual' | 'trakcare';
  bookmarked: boolean;
  createdAt: number;
  updatedAt: number;
}

export interface Episode {
  id?: number;
  noRM: string;
  episodeNo: string;
  namaPasien: string;
  admissionDate: string;
  dischargeDate: string | null;
  status: 'aktif' | 'pulang';
  archivedAt: number;
}

export interface Pending {
  id: string;
  noRM: string;
  episodeNo: string;
  namaPasien: string;
  ruangan: string;
  kelas: string;
  dpjp: string;
  payor: string;
  kategori: string;
  isiPending: string;
  prioritas: 'normal' | 'urgent' | 'critical';
  status: 'pending' | 'diproses' | 'selesai';
  deadline: string | null;
  fotoBase64?: string;
  shift: 'pagi' | 'sore' | 'malam';
  userId: number;
  userName: string;
  komentar: Array<{
    text: string;
    userId: number;
    userName: string;
    timestamp: number;
  }>;
  auditLog: Array<{
    action: string;
    userId: number;
    userName: string;
    timestamp: number;
  }>;
  createdAt: number;
  updatedAt: number;
}

export interface JustInfo {
  id: string;
  noRM: string;
  episodeNo: string;
  isi: string;
  shift: string;
  userId: number;
  userName: string;
  createdAt: number;
}

export interface OperanShift {
  id: string;
  tanggal: string;
  shiftSerah: string;
  shiftTerima: string;
  userSerahId: number;
  userSerahNama: string;
  userTerimaId: number;
  userTerimaNama: string;
  jamOperan: string;
  totalPasien: number;
  totalPending: number;
  totalPendingSelesai: number;
  totalPendingBerlanjut: number;
  ringkasanPending: any[];
  pdfBase64: string;
  createdAt: number;
}

export interface ImportLog {
  id?: number;
  tanggal: string;
  userNama: string;
  totalRows: number;
  newPatients: number;
  updatedPatients: number;
  archivedPatients: number;
  errors: string[];
  createdAt: number;
}

export interface ActivityLog {
  id?: number;
  userId: number;
  userName: string;
  action: string;
  entityType: string;
  entityId: string | number;
  detail: string;
  timestamp: number;
}

export interface Setting {
  key: string;
  value: any;
}

// ── Sync Log ──────────────────────────────────────────────────────────────────

export interface SyncLog {
  id?: number;
  tanggal: string;
  jam: string;
  newPatients: number;
  updatedPatients: number;
  dischargedPatients: number;
  errors: number;
  duration: number;
  createdAt: number;
}

// ── Master Tarif ──────────────────────────────────────────────────────────────

export interface MasterTarif {
  id?: number;
  nama: string;
  rumahSakit: string;
  jenisTarif: string;
  tanggalBerlaku: string;
  tanggalImport: string;
  jumlahItem: number;
  status: 'aktif' | 'nonaktif';
  importedBy: string;
  createdAt: number;
}

export interface MasterTarifItem {
  id?: number;
  masterTarifId: number;
  hospitals: string;
  jenisTarif: string;
  fromDateTarif: string;
  itpRowId: string;
  orderItem: string;
  orderItemCode: string;
  kelasTarif: string;
  price: number;
}

// ── Estimasi Biaya Rawat ──────────────────────────────────────────────────────

export interface EstimasiItem {
  id: string;
  kategori: string;
  namaItem: string;
  qty: number;
  harga: number;
  hargaOverride: boolean;
  matchStatus: 'exact' | 'alias' | 'fuzzy' | 'unmapped' | 'manual';
  matchedName: string;
  masterTarifItemId?: number;
}

export interface EstimasiBiaya {
  id: string;
  noRM: string;
  episodeNo: string;
  namaPasien: string;
  namaFileCP: string;
  kelasTarif: string;
  kelasPerawatan: string;
  diagnosa: string;
  lamaRawat: number;
  items: EstimasiItem[];
  bulkObatTotal: number;
  obatDetailItems: Array<{ kategori: string; namaItem: string; qty: number }>;
  adminOverrideValue?: number;
  adminOverrideBy?: string;
  totalSebelumAdmin: number;
  biayaAdmin: number;
  biayaMaterai: number;
  grandTotal: number;
  uploadedBy: string;
  uploadedAt: number;
  createdAt: number;
  updatedAt: number;
}

// ── DB Schema ─────────────────────────────────────────────────────────────────

interface EMCDBSchema extends DBSchema {
  users: {
    key: number;
    value: User;
  };
  patients: {
    key: string;
    value: Patient;
  };
  episodes: {
    key: number;
    value: Episode;
    indexes: {
      'noRM': string;
      'episodeNo': string;
    };
  };
  pendings: {
    key: string;
    value: Pending;
    indexes: {
      'noRM': string;
      'episodeNo': string;
      'status': string;
    };
  };
  justInfos: {
    key: string;
    value: JustInfo;
    indexes: {
      'noRM': string;
    };
  };
  operanShifts: {
    key: string;
    value: OperanShift;
    indexes: {
      'tanggal': string;
    };
  };
  importLogs: {
    key: number;
    value: ImportLog;
  };
  activityLogs: {
    key: number;
    value: ActivityLog;
  };
  settings: {
    key: string;
    value: Setting;
  };
  // v2 stores
  masterTarifs: {
    key: number;
    value: MasterTarif;
  };
  masterTarifItems: {
    key: number;
    value: MasterTarifItem;
    indexes: {
      'masterTarifId': number;
    };
  };
  // v3 stores
  estimasiBiaya: {
    key: string;
    value: EstimasiBiaya;
    indexes: {
      'noRM': string;
    };
  };
  // v4 stores
  syncLogs: {
    key: number;
    value: SyncLog;
  };
}

let dbPromise: Promise<IDBPDatabase<EMCDBSchema>> | null = null;

export const initDB = () => {
  if (!dbPromise) {
    dbPromise = openDB<EMCDBSchema>('emc_admission_db', 4, {
      upgrade(db) {
        // v1 stores
        if (!db.objectStoreNames.contains('users')) {
          db.createObjectStore('users', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('patients')) {
          db.createObjectStore('patients', { keyPath: 'noRM' });
        }
        if (!db.objectStoreNames.contains('episodes')) {
          const epStore = db.createObjectStore('episodes', { keyPath: 'id', autoIncrement: true });
          epStore.createIndex('noRM', 'noRM');
          epStore.createIndex('episodeNo', 'episodeNo');
        }
        if (!db.objectStoreNames.contains('pendings')) {
          const pendStore = db.createObjectStore('pendings', { keyPath: 'id' });
          pendStore.createIndex('noRM', 'noRM');
          pendStore.createIndex('episodeNo', 'episodeNo');
          pendStore.createIndex('status', 'status');
        }
        if (!db.objectStoreNames.contains('justInfos')) {
          const jiStore = db.createObjectStore('justInfos', { keyPath: 'id' });
          jiStore.createIndex('noRM', 'noRM');
        }
        if (!db.objectStoreNames.contains('operanShifts')) {
          const osStore = db.createObjectStore('operanShifts', { keyPath: 'id' });
          osStore.createIndex('tanggal', 'tanggal');
        }
        if (!db.objectStoreNames.contains('importLogs')) {
          db.createObjectStore('importLogs', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('activityLogs')) {
          db.createObjectStore('activityLogs', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'key' });
        }
        // v2 stores
        if (!db.objectStoreNames.contains('masterTarifs')) {
          db.createObjectStore('masterTarifs', { keyPath: 'id', autoIncrement: true });
        }
        if (!db.objectStoreNames.contains('masterTarifItems')) {
          const mtiStore = db.createObjectStore('masterTarifItems', { keyPath: 'id', autoIncrement: true });
          mtiStore.createIndex('masterTarifId', 'masterTarifId');
        }
        // v3 stores
        if (!db.objectStoreNames.contains('estimasiBiaya')) {
          const ebStore = db.createObjectStore('estimasiBiaya', { keyPath: 'id' });
          ebStore.createIndex('noRM', 'noRM');
        }
        // v4 stores
        if (!db.objectStoreNames.contains('syncLogs')) {
          db.createObjectStore('syncLogs', { keyPath: 'id', autoIncrement: true });
        }
      },
    });
  }
  return dbPromise;
};

export const getDB = async () => {
  return await initDB();
};
