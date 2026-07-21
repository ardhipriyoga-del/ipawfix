import * as XLSX from 'xlsx';
import { getDB } from './db';

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Safely parse a field that should be an array.
 *  Excel flattens arrays to JSON strings; empty arrays become undefined cells. */
const parseArr = (val: any): any[] => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string' && val.trim().startsWith('[')) {
    try { return JSON.parse(val); } catch (_) {}
  }
  return [];
};

/** Safely parse a field that should be an object/array (stored as JSON string). */
const parseJson = (val: any, fallback: any = null): any => {
  if (val === null || val === undefined) return fallback;
  if (typeof val === 'object') return val;
  if (typeof val === 'string') {
    try { return JSON.parse(val); } catch (_) {}
  }
  return fallback;
};

// ── Backup ─────────────────────────────────────────────────────────────────────

export const backupData = async () => {
  const db = await getDB();
  const workbook = XLSX.utils.book_new();

  // Fetch all stores in parallel
  const [
    users, patients, episodes, pendings,
    justInfos, operanShifts, importLogs, activityLogs, settings,
    masterTarifs, masterTarifItems, estimasiBiaya, syncLogs,
  ] = await Promise.all([
    db.getAll('users'),
    db.getAll('patients'),
    db.getAll('episodes'),
    db.getAll('pendings'),
    db.getAll('justInfos'),
    db.getAll('operanShifts'),
    db.getAll('importLogs'),
    db.getAll('activityLogs'),
    db.getAll('settings'),
    db.getAll('masterTarifs'),
    db.getAll('masterTarifItems'),
    db.getAll('estimasiBiaya'),
    db.getAll('syncLogs'),
  ]);

  // ── AppInfo sheet (checksum + metadata) ────────────────────────────────────
  const appInfo = [
    { key: 'AppName',    value: 'IP Admission Workspace' },
    { key: 'Version',    value: '4.0.0' },
    { key: 'BackupDate', value: new Date().toISOString() },
    { key: 'Checksum',   value: 'IPAW_VALID' },
  ];
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(appInfo), 'AppInfo');

  // ── Core operational stores ────────────────────────────────────────────────
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(settings),     'Settings');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(users),         'Users');

  // Patients split by status (including pulang_pending as sheet tersendiri)
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(
    patients.filter(p => p.status === 'aktif')),          'PatientsAktif');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(
    patients.filter(p => p.status === 'pulang')),         'PatientsPulang');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(
    patients.filter(p => p.status === 'pulang_pending')), 'PatientsPulangPending');

  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(episodes),      'Episodes');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(pendings.map(p => ({
    ...p,
    komentar:         JSON.stringify(p.komentar         ?? []),
    auditLog:         JSON.stringify(p.auditLog         ?? []),
  }))),                                                                            'Pendings');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(justInfos),     'JustInfos');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(operanShifts.map(o => ({
    ...o,
    ringkasanPending: JSON.stringify(o.ringkasanPending ?? []),
  }))),                                                                            'OperanShifts');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(importLogs.map(l => ({
    ...l,
    errors: JSON.stringify(l.errors ?? []),
  }))),                                                                            'ImportLogs');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(activityLogs),  'ActivityLogs');

  // ── Master Tarif (v2) ──────────────────────────────────────────────────────
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(masterTarifs),     'MasterTarifs');
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(masterTarifItems), 'MasterTarifItems');

  // ── Estimasi Biaya (v3) ────────────────────────────────────────────────────
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(estimasiBiaya.map(e => ({
    ...e,
    items:           JSON.stringify(e.items ?? []),
    obatDetailItems: JSON.stringify(e.obatDetailItems ?? []),
  }))),                                                                            'EstimasiBiaya');

  // ── Sync Logs (v4) ─────────────────────────────────────────────────────────
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(syncLogs),      'SyncLogs');

  const filename = `IPAW_Backup_${new Date().toISOString().replace(/[:.]/g, '-')}.xlsx`;
  XLSX.writeFile(workbook, filename);
};

// ── Restore ────────────────────────────────────────────────────────────────────

export const restoreData = async (file: File) => {
  return new Promise<void>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const workbook = XLSX.read(data, { type: 'array' });

        // ── Validate ─────────────────────────────────────────────────────────
        if (!workbook.SheetNames.includes('AppInfo')) {
          throw new Error('File backup tidak valid: sheet AppInfo tidak ditemukan.');
        }
        const appInfoSheet = XLSX.utils.sheet_to_json<any>(workbook.Sheets['AppInfo']);
        const checksum = appInfoSheet.find(r => r.key === 'Checksum')?.value;
        if (checksum !== 'IPAW_VALID' && checksum !== 'EMC_VALID') {
          throw new Error('File backup tidak valid: checksum tidak cocok.');
        }

        const db = await getDB();

        // Determine which stores exist in this backup version
        const hasV2       = workbook.SheetNames.includes('MasterTarifs');
        const hasV3       = workbook.SheetNames.includes('EstimasiBiaya');
        const hasV4       = workbook.SheetNames.includes('SyncLogs');

        const storeNames: string[] = [
          'users', 'patients', 'episodes', 'pendings',
          'justInfos', 'operanShifts', 'importLogs', 'activityLogs', 'settings',
          ...(hasV2 ? ['masterTarifs', 'masterTarifItems'] : []),
          ...(hasV3 ? ['estimasiBiaya'] : []),
          ...(hasV4 ? ['syncLogs'] : []),
        ];

        const tx = db.transaction(storeNames as any, 'readwrite');

        // ── Generic sheet restorer ────────────────────────────────────────────
        const restoreSheet = async (
          sheetName: string,
          storeName: any,
          transform?: (row: any) => any,
        ) => {
          if (!workbook.SheetNames.includes(sheetName)) return;
          const items = XLSX.utils.sheet_to_json<any>(workbook.Sheets[sheetName]);
          await tx.objectStore(storeName).clear();
          for (const raw of items) {
            const row = transform ? transform(raw) : raw;
            await tx.objectStore(storeName).put(row);
          }
        };

        // ── Core stores ───────────────────────────────────────────────────────
        await restoreSheet('Settings',      'settings');
        await restoreSheet('Users',         'users');

        // Patients — restore semua sheet status (aktif, pulang, pulang_pending)
        await tx.objectStore('patients').clear();
        for (const sheet of ['PatientsAktif', 'PatientsPulang', 'PatientsPulangPending']) {
          if (workbook.SheetNames.includes(sheet)) {
            const rows = XLSX.utils.sheet_to_json<any>(workbook.Sheets[sheet]);
            for (const p of rows) await tx.objectStore('patients').put(p);
          }
        }

        await restoreSheet('Episodes',      'episodes');
        await restoreSheet('Pendings',      'pendings', row => ({
          ...row,
          komentar:         parseArr(row.komentar),
          auditLog:         parseArr(row.auditLog),
        }));
        await restoreSheet('JustInfos',     'justInfos');
        await restoreSheet('OperanShifts',  'operanShifts', row => ({
          ...row,
          ringkasanPending: parseArr(row.ringkasanPending),
        }));
        await restoreSheet('ImportLogs',    'importLogs', row => ({
          ...row,
          errors: parseArr(row.errors),
        }));
        await restoreSheet('ActivityLogs',  'activityLogs');

        // ── v2 stores (Master Tarif) ──────────────────────────────────────────
        if (hasV2) {
          await restoreSheet('MasterTarifs',     'masterTarifs');
          await restoreSheet('MasterTarifItems', 'masterTarifItems');
        }

        // ── v3 stores (Estimasi Biaya) ────────────────────────────────────────
        if (hasV3) {
          await restoreSheet('EstimasiBiaya', 'estimasiBiaya', row => ({
            ...row,
            items:           parseJson(row.items, []),
            obatDetailItems: parseJson(row.obatDetailItems, []),
          }));
        }

        // ── v4 stores (Sync Logs) ─────────────────────────────────────────────
        if (hasV4) {
          await restoreSheet('SyncLogs', 'syncLogs');
        }

        await tx.done;
        resolve();
      } catch (err: any) {
        reject(err);
      }
    };
    reader.onerror = (e) => reject(e);
    reader.readAsArrayBuffer(file);
  });
};
