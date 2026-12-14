import React, { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Camera,
  Copy,
  Eye,
  FileText,
  Lock,
  Maximize2,
  Plus,
  Printer,
  RotateCcw,
  Trash2,
  X,
} from 'lucide-react';
import { DocumentPreview } from './components/DocumentPreview';
import { SignaturePad } from './components/SignaturePad';
import {
  BmnItem,
  CONDITION_QUICK_OPTIONS,
  LOCKED_APPROVER,
  MANUAL_UNIT_VALUE,
  ProposalFormState,
  UNIT_OPTIONS,
  createNewItemId,
  findUnitOfficial,
  formatTanggalIndonesia,
  getInitialDummyItems,
  getInitialFormState,
  suggestMengetahuiJabatan,
} from './types/bmn';

const STORAGE_KEY = 'labkesmas_batam_bmn_draft_v1';

type ViewMode = 'split' | 'focus';

function incrementNup(currentNup: string): string {
  const trimmed = currentNup.trim();
  if (!trimmed) return '1';
  const match = trimmed.match(/^(\d+)$/);
  if (match) {
    return String(Number(match[1]) + 1);
  }
  const trailingMatch = trimmed.match(/^(.*?)(\d+)$/);
  if (trailingMatch) {
    return `${trailingMatch[1]}${Number(trailingMatch[2]) + 1}`;
  }
  return trimmed;
}

export default function App() {
  const [form, setForm] = useState<ProposalFormState>(() => {
    const initial = getInitialFormState();
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.form) {
          const saved = parsed.form as Record<string, unknown>;
          const savedUnit =
            typeof saved.unitSelection === 'string' &&
            (UNIT_OPTIONS.includes(saved.unitSelection) ||
              saved.unitSelection === MANUAL_UNIT_VALUE)
              ? saved.unitSelection
              : initial.unitSelection;

          const legacyDummyNames = ['Andi Pratama, S.Si., M.T.'];
          const legacyDummyNips = ['19860921 201012 1 004'];

          const savedNama =
            typeof saved.mengusulkanNama === 'string' &&
            !legacyDummyNames.includes(saved.mengusulkanNama)
              ? saved.mengusulkanNama
              : '';
          const savedNip =
            typeof saved.mengusulkanNip === 'string' &&
            !legacyDummyNips.includes(saved.mengusulkanNip)
              ? saved.mengusulkanNip
              : '';

          const isSameSavedUnit =
            typeof saved.unitSelection === 'string' &&
            saved.unitSelection === savedUnit;
          const matchedOfficial =
            savedUnit !== MANUAL_UNIT_VALUE
              ? findUnitOfficial(savedUnit)
              : undefined;

          return {
            ...initial,
            unitSelection: savedUnit,
            unitManual: typeof saved.unitManual === 'string' ? saved.unitManual : '',
            tanggalSurat:
              typeof saved.tanggalSurat === 'string'
                ? saved.tanggalSurat
                : initial.tanggalSurat,
            mengetahuiJabatan:
              isSameSavedUnit &&
              typeof saved.mengetahuiJabatan === 'string' &&
              saved.mengetahuiJabatan.trim()
                ? saved.mengetahuiJabatan
                : matchedOfficial?.jabatan ??
                  suggestMengetahuiJabatan(
                    savedUnit === MANUAL_UNIT_VALUE
                      ? typeof saved.unitManual === 'string'
                        ? saved.unitManual
                        : ''
                      : savedUnit
                  ),
            mengetahuiNama:
              isSameSavedUnit &&
              typeof saved.mengetahuiNama === 'string' &&
              saved.mengetahuiNama.trim()
                ? saved.mengetahuiNama
                : matchedOfficial?.nama ?? '',
            mengetahuiNip:
              isSameSavedUnit &&
              typeof saved.mengetahuiNip === 'string' &&
              saved.mengetahuiNip.trim()
                ? saved.mengetahuiNip
                : matchedOfficial?.nip ?? '',
            mengusulkanJabatan:
              typeof saved.mengusulkanJabatan === 'string'
                ? saved.mengusulkanJabatan
                : '',
            mengusulkanNama: savedNama,
            mengusulkanNip: savedNip,
            ttdMengetahui:
              typeof saved.ttdMengetahui === 'string' ? saved.ttdMengetahui : null,
            ttdMengusulkan:
              typeof saved.ttdMengusulkan === 'string' ? saved.ttdMengusulkan : null,
            ttdMenyetujui:
              typeof saved.ttdMenyetujui === 'string' ? saved.ttdMenyetujui : null,
            lampirkanFotoGlobal:
              typeof saved.lampirkanFotoGlobal === 'boolean'
                ? saved.lampirkanFotoGlobal
                : true,
          };
        }
      }
    } catch {
      // Ignore invalid localStorage
    }
    return initial;
  });

  const [isMengetahuiEditedManually, setIsMengetahuiEditedManually] = useState(false);
  const [showApproverSignPad, setShowApproverSignPad] = useState(false);

  const [items, setItems] = useState<BmnItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed?.items)) {
          return parsed.items;
        }
      }
    } catch {
      // Ignore invalid localStorage
    }
    return getInitialDummyItems();
  });

  const [viewMode, setViewMode] = useState<ViewMode>('split');

  // Auto-save draft to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ form, items }));
    } catch {
      // Ignore storage quota exceeded when large photos are uploaded
    }
  }, [form, items]);

  // Responsive A4 preview scaling
  const previewContainerRef = useRef<HTMLDivElement | null>(null);
  const a4InnerRef = useRef<HTMLDivElement | null>(null);
  const [previewScale, setPreviewScale] = useState(0.68);
  const [scaledHeight, setScaledHeight] = useState<number | undefined>(undefined);

  useEffect(() => {
    const updateScale = () => {
      const container = previewContainerRef.current;
      const inner = a4InnerRef.current;
      if (!container || !inner) return;
      const style = window.getComputedStyle(container);
      const padX = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight);
      const availableWidth = Math.max(200, container.clientWidth - padX);
      // 210mm at 96dpi is ~793.7px
      const naturalWidth = inner.scrollWidth || 794;
      const nextScale = Math.min(1, Math.max(0.32, availableWidth / naturalWidth));
      setPreviewScale(nextScale);
      setScaledHeight(inner.scrollHeight * nextScale);
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    if (previewContainerRef.current) observer.observe(previewContainerRef.current);
    if (a4InnerRef.current) observer.observe(a4InnerRef.current);
    window.addEventListener('resize', updateScale);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [viewMode, items, form]);

  const totalQuantity = items.reduce((sum, item) => sum + (Number(item.jumlah) || 0), 0);
  const attachedPhotosCount = items.filter((i) => i.fotoDataUrl && i.lampirkanFoto).length;

  const updateFormField = <K extends keyof ProposalFormState>(
    field: K,
    value: ProposalFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleUnitSelectionChange = (nextUnit: string) => {
    setIsMengetahuiEditedManually(false);
    if (nextUnit === MANUAL_UNIT_VALUE) {
      setForm((prev) => ({
        ...prev,
        unitSelection: nextUnit,
        mengetahuiJabatan: suggestMengetahuiJabatan(prev.unitManual),
        mengetahuiNama: '',
        mengetahuiNip: '',
      }));
      return;
    }

    const official = findUnitOfficial(nextUnit);
    setForm((prev) => ({
      ...prev,
      unitSelection: nextUnit,
      mengetahuiJabatan: official?.jabatan ?? suggestMengetahuiJabatan(nextUnit),
      mengetahuiNama: official?.nama ?? '',
      mengetahuiNip: official?.nip ?? '',
    }));
  };

  const handleUnitManualChange = (nextManual: string) => {
    setForm((prev) => ({
      ...prev,
      unitManual: nextManual,
      mengetahuiJabatan: isMengetahuiEditedManually
        ? prev.mengetahuiJabatan
        : suggestMengetahuiJabatan(nextManual),
    }));
  };

  const activeUnitName =
    form.unitSelection === MANUAL_UNIT_VALUE ? form.unitManual : form.unitSelection;
  const activeUnitOfficial =
    form.unitSelection !== MANUAL_UNIT_VALUE
      ? findUnitOfficial(form.unitSelection)
      : undefined;
  const suggestedMengetahuiJabatan = suggestMengetahuiJabatan(activeUnitName);

  const handleAddItem = () => {
    const newItem: BmnItem = {
      id: createNewItemId(),
      kodeBarang: '',
      nup: '1',
      namaBarang: '',
      jumlah: 1,
      keterangan: 'Rusak Berat',
      lampirkanFoto: true,
    };
    setItems((prev) => [...prev, newItem]);
  };

  const handleDuplicateItem = (index: number) => {
    setItems((prev) => {
      const source = prev[index];
      if (!source) return prev;
      const duplicated: BmnItem = {
        ...source,
        id: createNewItemId(),
        nup: incrementNup(source.nup),
        fotoDataUrl: undefined,
        fotoName: undefined,
      };
      const next = [...prev];
      next.splice(index + 1, 0, duplicated);
      return next;
    });
  };

  const handleUpdateItem = <K extends keyof BmnItem>(
    id: string,
    field: K,
    value: BmnItem[K]
  ) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const handleRemoveItem = (id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handlePhotoUpload = (id: string, file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setItems((prev) =>
          prev.map((item) =>
            item.id === id
              ? {
                  ...item,
                  fotoDataUrl: reader.result as string,
                  fotoName: file.name,
                  lampirkanFoto: true,
                }
              : item
          )
        );
      }
    };
    reader.readAsDataURL(file);
  };

  const handleClearPhoto = (id: string) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, fotoDataUrl: undefined, fotoName: undefined }
          : item
      )
    );
  };

  const handleClearItems = () => {
    setItems([]);
  };

  const handleLoadSampleData = () => {
    setItems(getInitialDummyItems());
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#f1f5f9] text-slate-900 flex flex-col">
      {/* TOP HEADER BAR */}
      <header className="no-print sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: Portal Identity */}
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-teal-700 text-white flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-slate-900 truncate">
                Portal Usulan Penghapusan BMN
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500 whitespace-nowrap">
                <span>Balai Labkesmas Batam</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-teal-800 tabular-nums">
                  Total: {items.length} Item ({totalQuantity} Unit)
                </span>
              </div>
            </div>
          </div>

          {/* Right: Mode Switcher + Print CTA */}
          <div className="flex items-center gap-3 shrink-0">
            <div
              className="hidden md:inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/80"
              role="group"
              aria-label="Mode tampilan"
            >
              <button
                type="button"
                onClick={() => setViewMode('split')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'split'
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Form &amp; Pratinjau</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('focus')}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  viewMode === 'focus'
                    ? 'bg-white text-teal-800 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Fokus Isi Form</span>
              </button>
            </div>

            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 active:bg-teal-900 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
            >
              <Printer className="w-4 h-4" aria-hidden="true" />
              <span>Cetak / Simpan PDF</span>
            </button>
          </div>
        </div>

        {/* Mobile View Switcher */}
        <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center justify-between gap-2 bg-slate-50/70">
          <div className="inline-flex items-center p-1 bg-slate-200/70 rounded-lg w-full">
            <button
              type="button"
              onClick={() => setViewMode('split')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'split' ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Eye className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Form &amp; Pratinjau</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('focus')}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                viewMode === 'focus' ? 'bg-white text-teal-800 shadow-sm' : 'text-slate-600'
              }`}
            >
              <Maximize2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Fokus Isi Form</span>
            </button>
          </div>
        </div>
      </header>

      {/* MAIN WORKSPACE */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 print:p-0 print:max-w-none">
        <div
          className={`flex flex-col ${
            viewMode === 'split' ? 'xl:flex-row xl:items-start gap-6' : 'max-w-4xl mx-auto'
          }`}
        >
          {/* LEFT COLUMN: 3 INTERACTIVE FORM CARDS */}
          <div className="no-print flex-1 min-w-0 flex flex-col gap-6">
            {/* CARD 1: UNIT PENGUSUL & WAKTU */}
            <section
              aria-labelledby="card-1-title"
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6"
            >
              <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100">
                <div>
                  <h2 id="card-1-title" className="text-base font-bold text-slate-900">
                    1. Unit Pengusul &amp; Waktu
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Identitas Sub Bag / Timker / Instalasi, tanggal pengajuan, dan pejabat penanda tangan.
                  </p>
                </div>
                <Building2 className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" aria-hidden="true" />
              </div>

              <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-1">
                  <label
                    htmlFor="unit-select"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Sub Bag / Timker / Instalasi
                  </label>
                  <select
                    id="unit-select"
                    value={form.unitSelection}
                    onChange={(e) => handleUnitSelectionChange(e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700 transition-colors"
                  >
                    {UNIT_OPTIONS.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                    <option value={MANUAL_UNIT_VALUE}>Lainnya (Ketik Manual)...</option>
                  </select>

                  {form.unitSelection === MANUAL_UNIT_VALUE && (
                    <input
                      type="text"
                      value={form.unitManual}
                      onChange={(e) => handleUnitManualChange(e.target.value)}
                      placeholder="Contoh: Instalasi Laboratorium Patologi Klinik"
                      className="mt-2 w-full h-10 px-3 text-sm bg-slate-50 border border-teal-300 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                    />
                  )}
                </div>

                <div className="sm:col-span-1">
                  <label
                    htmlFor="tanggal-surat"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Tanggal Surat
                  </label>
                  <input
                    id="tanggal-surat"
                    type="date"
                    value={form.tanggalSurat}
                    onChange={(e) => updateFormField('tanggalSurat', e.target.value)}
                    className="w-full h-10 px-3 text-sm bg-white border border-slate-300 rounded-xl text-slate-900 tabular-nums focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700 transition-colors"
                  />
                  <p className="mt-1.5 text-xs text-slate-500">
                    Format cetak: <span className="font-medium text-slate-700">Batam, {formatTanggalIndonesia(form.tanggalSurat)}</span>
                  </p>
                </div>
              </div>

              {/* 3 Pihak Penandatangan: Kiri (Mengetahui), Kanan (Yang Mengusulkan), Tengah Bawah (Menyetujui - Tetap) */}
              <div className="mt-6 pt-5 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Kiri: Mengetahui (Kepala Instalasi / Ketua Tim Kerja) */}
                <div className="flex flex-col gap-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-xs font-bold text-teal-800 tracking-wide">
                        1. Pihak Mengetahui (Kiri)
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        Terisi otomatis sesuai unit yang dipilih (tetap dapat diedit).
                      </p>
                    </div>
                    {activeUnitOfficial &&
                      (form.mengetahuiJabatan !== activeUnitOfficial.jabatan ||
                        form.mengetahuiNama !== activeUnitOfficial.nama ||
                        form.mengetahuiNip !== activeUnitOfficial.nip) && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsMengetahuiEditedManually(false);
                            setForm((prev) => ({
                              ...prev,
                              mengetahuiJabatan: activeUnitOfficial.jabatan,
                              mengetahuiNama: activeUnitOfficial.nama,
                              mengetahuiNip: activeUnitOfficial.nip,
                            }));
                          }}
                          className="text-[11px] font-medium text-teal-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Isi ulang sesuai unit
                        </button>
                      )}
                  </div>

                  <div>
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label
                        htmlFor="mengetahui-jabatan"
                        className="block text-xs font-medium text-slate-600"
                      >
                        Jabatan / Unit
                      </label>
                      {!activeUnitOfficial &&
                        suggestedMengetahuiJabatan &&
                        form.mengetahuiJabatan !== suggestedMengetahuiJabatan && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsMengetahuiEditedManually(false);
                              updateFormField(
                                'mengetahuiJabatan',
                                suggestedMengetahuiJabatan
                              );
                            }}
                            className="text-[11px] font-medium text-teal-700 hover:underline cursor-pointer"
                          >
                            Sesuaikan dengan unit
                          </button>
                        )}
                    </div>
                    <input
                      id="mengetahui-jabatan"
                      type="text"
                      value={form.mengetahuiJabatan}
                      onChange={(e) => {
                        setIsMengetahuiEditedManually(true);
                        updateFormField('mengetahuiJabatan', e.target.value);
                      }}
                      placeholder="Contoh: Ka. Inst. Kesehatan Lingkungan, Vektor dan Binatang Pembawa Penyakit"
                      className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="mengetahui-nama"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Nama Lengkap &amp; Gelar
                    </label>
                    <input
                      id="mengetahui-nama"
                      type="text"
                      value={form.mengetahuiNama}
                      onChange={(e) => updateFormField('mengetahuiNama', e.target.value)}
                      placeholder="Masukkan nama & gelar Kepala Instalasi / Ketua Tim Kerja"
                      className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="mengetahui-nip"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      NIP
                    </label>
                    <input
                      id="mengetahui-nip"
                      type="text"
                      value={form.mengetahuiNip}
                      onChange={(e) => updateFormField('mengetahuiNip', e.target.value)}
                      placeholder="Contoh: 197802112002121004"
                      className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                    />
                  </div>
                </div>

                {/* Kanan: Yang Mengusulkan (Lab / Unit / Petugas Pengusul) */}
                <div className="flex flex-col gap-3 md:border-l md:border-slate-100 md:pl-6">
                  <div>
                    <h3 className="text-xs font-bold text-sky-800 tracking-wide">
                      2. Pihak Yang Mengusulkan (Kanan)
                    </h3>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Keterangan lab / unit / petugas pengusul pada formulir.
                    </p>
                  </div>
                  <div>
                    <label
                      htmlFor="mengusulkan-jabatan"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Keterangan Unit / Lab / Jabatan Pengusul
                    </label>
                    <input
                      id="mengusulkan-jabatan"
                      type="text"
                      value={form.mengusulkanJabatan}
                      onChange={(e) => updateFormField('mengusulkanJabatan', e.target.value)}
                      placeholder="Contoh: Lab. KFV / Tim Kerja / Staf Instalasi"
                      className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mengusulkan-nama"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Nama Lengkap &amp; Gelar
                    </label>
                    <input
                      id="mengusulkan-nama"
                      type="text"
                      value={form.mengusulkanNama}
                      onChange={(e) => updateFormField('mengusulkanNama', e.target.value)}
                      placeholder="Masukkan nama & gelar petugas pengusul"
                      className="w-full h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="mengusulkan-nip"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      NIP
                    </label>
                    <input
                      id="mengusulkan-nip"
                      type="text"
                      value={form.mengusulkanNip}
                      onChange={(e) => updateFormField('mengusulkanNip', e.target.value)}
                      placeholder="Contoh: 197810182010121001"
                      className="w-full h-9 px-3 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                    />
                  </div>
                </div>
              </div>

              {/* Tengah Bawah: Menyetujui — Terkunci Otomatis */}
              <div className="mt-5 pt-5 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <h3 className="text-xs font-bold text-slate-800 tracking-wide">
                    3. Pihak Menyetujui (Tengah Bawah pada Cetak PDF)
                  </h3>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                    <Lock className="w-3 h-3 text-teal-700" aria-hidden="true" />
                    <span>Otomatis &amp; Tetap</span>
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50/90 px-4 py-3.5 grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
                  <div>
                    <span className="block text-[11px] font-medium text-slate-500">
                      Jabatan Penandatangan
                    </span>
                    <p className="text-sm font-semibold text-slate-900 mt-0.5">
                      {LOCKED_APPROVER.jabatan}
                    </p>
                  </div>
                  <div className="sm:border-l sm:border-slate-200/80 sm:pl-4">
                    <span className="block text-[11px] font-medium text-slate-500">
                      Nama Lengkap &amp; Gelar
                    </span>
                    <p className="text-sm font-bold text-slate-900 mt-0.5">
                      {LOCKED_APPROVER.nama}
                    </p>
                  </div>
                  <div className="sm:border-l sm:border-slate-200/80 sm:pl-4">
                    <span className="block text-[11px] font-medium text-slate-500">
                      NIP
                    </span>
                    <p className="text-sm font-mono tabular-nums text-slate-800 mt-0.5">
                      {LOCKED_APPROVER.nip}
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* CARD 2: DAFTAR BARANG BMN (INTERAKTIF) */}
            <section
              aria-labelledby="card-2-title"
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <h2 id="card-2-title" className="text-base font-bold text-slate-900">
                    2. Daftar Barang BMN
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                    {items.length} baris barang · {totalQuantity} total unit diusulkan
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {items.length > 0 ? (
                    <button
                      type="button"
                      onClick={handleClearItems}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-rose-700 hover:bg-rose-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Kosongkan Daftar</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={handleLoadSampleData}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Muat Contoh</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>+ Tambah Barang</span>
                  </button>
                </div>
              </div>

              {/* Global Photo Attachment Toggle */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-100">
                <label className="inline-flex items-center gap-2.5 text-xs font-medium text-slate-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.lampirkanFotoGlobal}
                    onChange={(e) => updateFormField('lampirkanFotoGlobal', e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>
                    Lampirkan foto kondisi barang di halaman tambahan saat cetak
                  </span>
                </label>
                <span className="text-xs text-slate-500 tabular-nums">
                  {attachedPhotosCount > 0
                    ? form.lampirkanFotoGlobal
                      ? `${attachedPhotosCount} foto ikut dicetak di halaman 2`
                      : `${attachedPhotosCount} foto disembunyikan saat cetak (surat tetap 1 lembar)`
                    : 'Surat utama 1 lembar bersih'}
                </span>
              </div>

              {/* Items List */}
              {items.length === 0 ? (
                <div className="py-12 text-center flex flex-col items-center gap-3">
                  <p className="text-sm font-medium text-slate-700">
                    Daftar barang BMN masih kosong.
                  </p>
                  <p className="text-xs text-slate-500 max-w-md">
                    Tambahkan barang secara manual satu per satu atau muat data contoh untuk mengisi cepat.
                  </p>
                  <div className="mt-1 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAddItem}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Plus className="w-4 h-4" aria-hidden="true" />
                      <span>+ Tambah Barang</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleLoadSampleData}
                      className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" aria-hidden="true" />
                      <span>Muat Data Contoh</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="divide-y divide-slate-200/80">
                  {items.map((item, idx) => (
                    <div key={item.id} className="py-5 first:pt-4 last:pb-1">
                      {/* Row Header: Number & Action Buttons */}
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-800 tabular-nums">
                          <span>Barang #{idx + 1}</span>
                          {item.namaBarang && (
                            <>
                              <span className="text-slate-300" aria-hidden="true">·</span>
                              <span className="font-medium text-slate-600 truncate max-w-[260px]">
                                {item.namaBarang}
                              </span>
                            </>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleDuplicateItem(idx)}
                            title="Gandakan baris dengan NUP otomatis bertambah"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-teal-700 bg-teal-50/80 hover:bg-teal-100 border border-teal-200/80 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Gandakan Baris</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveItem(item.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Hapus</span>
                          </button>
                        </div>
                      </div>

                      {/* Row Fields Grid */}
                      <div className="grid grid-cols-12 gap-3">
                        <div className="col-span-7 sm:col-span-4">
                          <label
                            htmlFor={`kode-${item.id}`}
                            className="block text-[11px] font-semibold text-slate-600 mb-1"
                          >
                            Kode Barang
                          </label>
                          <input
                            id={`kode-${item.id}`}
                            type="text"
                            value={item.kodeBarang}
                            onChange={(e) => handleUpdateItem(item.id, 'kodeBarang', e.target.value)}
                            placeholder="3.07.01.01.003"
                            className="w-full h-9 px-2.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                          />
                        </div>

                        <div className="col-span-5 sm:col-span-2">
                          <label
                            htmlFor={`nup-${item.id}`}
                            className="block text-[11px] font-semibold text-slate-600 mb-1"
                          >
                            NUP
                          </label>
                          <input
                            id={`nup-${item.id}`}
                            type="text"
                            value={item.nup}
                            onChange={(e) => handleUpdateItem(item.id, 'nup', e.target.value)}
                            placeholder="1"
                            className="w-full h-9 px-2.5 text-sm text-center tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                          />
                        </div>

                        <div className="col-span-8 sm:col-span-4">
                          <label
                            htmlFor={`nama-${item.id}`}
                            className="block text-[11px] font-semibold text-slate-600 mb-1"
                          >
                            Nama Barang
                          </label>
                          <input
                            id={`nama-${item.id}`}
                            type="text"
                            value={item.namaBarang}
                            onChange={(e) => handleUpdateItem(item.id, 'namaBarang', e.target.value)}
                            placeholder="Contoh: Tensimeter Digital"
                            className="w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                          />
                        </div>

                        <div className="col-span-4 sm:col-span-2">
                          <label
                            htmlFor={`jumlah-${item.id}`}
                            className="block text-[11px] font-semibold text-slate-600 mb-1"
                          >
                            Jumlah
                          </label>
                          <input
                            id={`jumlah-${item.id}`}
                            type="number"
                            min={1}
                            value={item.jumlah}
                            onChange={(e) =>
                              handleUpdateItem(
                                item.id,
                                'jumlah',
                                Math.max(1, Number(e.target.value) || 1)
                              )
                            }
                            className="w-full h-9 px-2.5 text-sm text-center tabular-nums bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                          />
                        </div>

                        {/* Keterangan + Quick Chips */}
                        <div className="col-span-12 lg:col-span-7">
                          <label
                            htmlFor={`ket-${item.id}`}
                            className="block text-[11px] font-semibold text-slate-600 mb-1"
                          >
                            Keterangan / Kondisi Barang
                          </label>
                          <input
                            id={`ket-${item.id}`}
                            type="text"
                            value={item.keterangan}
                            onChange={(e) => handleUpdateItem(item.id, 'keterangan', e.target.value)}
                            placeholder="Rusak Berat"
                            className="w-full h-9 px-2.5 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600/30 focus:border-teal-700"
                          />
                          <div className="mt-2 flex flex-wrap items-center gap-1.5">
                            {CONDITION_QUICK_OPTIONS.map((option) => {
                              const isActive = item.keterangan.trim() === option;
                              return (
                                <button
                                  key={option}
                                  type="button"
                                  onClick={() => handleUpdateItem(item.id, 'keterangan', option)}
                                  className={`px-2.5 py-1 text-[11px] font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                    isActive
                                      ? 'bg-teal-700 text-white border-teal-700'
                                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                                  }`}
                                >
                                  {option}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Upload & Preview Foto Kondisi */}
                        <div className="col-span-12 lg:col-span-5">
                          <span className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Foto Kondisi Barang (Opsional)
                          </span>
                          {item.fotoDataUrl ? (
                            <div className="flex items-center gap-3 p-2 bg-slate-50 border border-slate-200 rounded-xl">
                              <img
                                src={item.fotoDataUrl}
                                alt={`Preview kondisi ${item.namaBarang || 'barang'}`}
                                referrerPolicy="no-referrer"
                                className="w-14 h-14 rounded-lg object-cover border border-slate-200 shrink-0 bg-white"
                              />
                              <div className="min-w-0 flex-1 flex flex-col gap-1">
                                <p className="text-[11px] font-medium text-slate-700 truncate">
                                  {item.fotoName || 'Foto terunggah'}
                                </p>
                                <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-600 cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={item.lampirkanFoto}
                                    onChange={(e) =>
                                      handleUpdateItem(item.id, 'lampirkanFoto', e.target.checked)
                                    }
                                    className="w-3.5 h-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                                  />
                                  <span>Lampirkan di Cetak</span>
                                </label>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleClearPhoto(item.id)}
                                title="Hapus foto kondisi"
                                className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer shrink-0"
                              >
                                <X className="w-4 h-4" aria-hidden="true" />
                              </button>
                            </div>
                          ) : (
                            <label className="h-[60px] flex items-center justify-center gap-2 px-3 border border-dashed border-slate-300 hover:border-teal-600 hover:bg-teal-50/40 rounded-xl text-xs font-medium text-slate-600 hover:text-teal-800 transition-colors cursor-pointer">
                              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
                              <span>Unggah Foto Kondisi</span>
                              <input
                                type="file"
                                accept="image/*"
                                onChange={(e) => handlePhotoUpload(item.id, e.target.files?.[0])}
                                className="sr-only"
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Bottom Add Button */}
              {items.length > 0 && (
                <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                  <span className="text-xs text-slate-500">
                    Gunakan tombol Gandakan Baris untuk mengisi NUP berurutan (1, 2, 3) lebih cepat.
                  </span>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-teal-800 bg-teal-50 hover:bg-teal-100 border border-teal-200 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>+ Tambah Barang</span>
                  </button>
                </div>
              )}
            </section>

            {/* CARD 3: TANDA TANGAN DIGITAL */}
            <section
              aria-labelledby="card-3-title"
              className="bg-white rounded-2xl border border-slate-200 shadow-sm p-5 sm:p-6"
            >
              <div className="pb-4 border-b border-slate-100">
                <h2 id="card-3-title" className="text-base font-bold text-slate-900">
                  3. Tanda Tangan Digital
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tanda tangani langsung pada kanvas atau unggah gambar tanda tangan berlatar transparan/putih.
                </p>
              </div>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                <SignaturePad
                  title="Tanda Tangan Mengetahui (Kiri)"
                  roleLabel={
                    form.mengetahuiJabatan || 'Kepala Instalasi / Ketua Tim Kerja'
                  }
                  value={form.ttdMengetahui}
                  onChange={(val) => updateFormField('ttdMengetahui', val)}
                />
                <SignaturePad
                  title="Tanda Tangan Yang Mengusulkan (Kanan)"
                  roleLabel={
                    form.mengusulkanJabatan || 'Unit / Lab / Petugas Pengusul'
                  }
                  value={form.ttdMengusulkan}
                  onChange={(val) => updateFormField('ttdMengusulkan', val)}
                />
              </div>

              {/* Opsional: Tanda Tangan Menyetujui (Tengah Bawah) */}
              <div className="mt-5 pt-4 border-t border-slate-100">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-slate-500">
                    Kolom <strong className="font-semibold text-slate-700">Menyetujui ({LOCKED_APPROVER.jabatan})</strong> dibiarkan kosong untuk tanda tangan basah / e-sign setelah dicetak.
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowApproverSignPad((prev) => !prev)}
                    className="text-xs font-medium text-teal-700 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {showApproverSignPad
                      ? 'Sembunyikan kanvas TTD Menyetujui'
                      : 'Opsional: Tambah TTD digital Menyetujui'}
                  </button>
                </div>

                {showApproverSignPad && (
                  <div className="mt-4 max-w-md">
                    <SignaturePad
                      title="Tanda Tangan Menyetujui (Tengah Bawah)"
                      roleLabel={`${LOCKED_APPROVER.jabatan} · ${LOCKED_APPROVER.nama}`}
                      value={form.ttdMenyetujui}
                      onChange={(val) => updateFormField('ttdMenyetujui', val)}
                    />
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* RIGHT COLUMN: LIVE A4 DOCUMENT PREVIEW (AND PRINT TARGET) */}
          <aside
            aria-label="Pratinjau Dokumen A4 Resmi"
            className={`print-only-container ${
              viewMode === 'focus'
                ? 'hidden print:block'
                : 'w-full xl:w-[540px] 2xl:w-[600px] shrink-0 xl:sticky xl:top-22'
            }`}
          >
            <div className="no-print mb-3 flex items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-800">
                  Pratinjau Dokumen Resmi (A4)
                </h2>
                <p className="text-xs text-slate-500">
                  Tampilan langsung saat dicetak atau disimpan sebagai PDF
                </p>
              </div>
              <button
                type="button"
                onClick={handlePrint}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-teal-800 bg-white hover:bg-teal-50 border border-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cetak</span>
              </button>
            </div>

            <div
              ref={previewContainerRef}
              className="w-full overflow-hidden xl:max-h-[calc(100vh-9.5rem)] xl:overflow-y-auto rounded-2xl border border-slate-200 bg-slate-200/60 p-3 sm:p-4 print:p-0 print:border-0 print:bg-transparent print:rounded-none print:overflow-visible print:max-h-none"
            >
              <div
                className="print-reset-scale origin-top-left mx-auto"
                style={{
                  width: viewMode === 'split' ? '210mm' : undefined,
                  transform:
                    viewMode === 'split' ? `scale(${previewScale})` : undefined,
                  height:
                    viewMode === 'split' && scaledHeight ? `${scaledHeight}px` : undefined,
                }}
              >
                <div ref={a4InnerRef}>
                  <DocumentPreview form={form} items={items} />
                </div>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
}
