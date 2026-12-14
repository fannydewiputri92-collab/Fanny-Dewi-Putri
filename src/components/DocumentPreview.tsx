import React from 'react';
import {
  BmnItem,
  LOCKED_APPROVER,
  MANUAL_UNIT_VALUE,
  ProposalFormState,
  formatTanggalIndonesia,
} from '../types/bmn';

interface DocumentPreviewProps {
  form: ProposalFormState;
  items: BmnItem[];
}

export const DocumentPreview: React.FC<DocumentPreviewProps> = ({ form, items }) => {
  const unitName =
    form.unitSelection === MANUAL_UNIT_VALUE
      ? form.unitManual.trim() || '....................................................'
      : form.unitSelection;

  const formattedDate = formatTanggalIndonesia(form.tanggalSurat);

  const attachedPhotos = form.lampirkanFotoGlobal
    ? items
        .map((item, idx) => ({ item, rowNo: idx + 1 }))
        .filter(({ item }) => Boolean(item.fotoDataUrl) && item.lampirkanFoto)
    : [];

  return (
    <div id="print-document" className="flex flex-col gap-6 print:gap-0">
      {/* HALAMAN 1: FORMULIR UTAMA */}
      <div className="a4-sheet mx-auto shadow-md print:shadow-none text-[11px] leading-[1.4] text-slate-900">
      {/* KOP SURAT RESMI KEMENKES — BALAI LABKESMAS BATAM */}
      <header className="pb-2 border-b-[2px] border-slate-900">
        <img
          src="/assets/aistudio/image_5d3d8b3e.png"
          alt="Kop Surat Kementerian Kesehatan — Balai Laboratorium Kesehatan Masyarakat Batam"
          referrerPolicy="no-referrer"
          className="w-full h-auto block object-contain"
        />
      </header>
      <div className="border-b border-slate-500 mt-[2px]" />

      {/* JUDUL DOKUMEN */}
      <div className="text-center mt-4 mb-3.5">
        <h1 className="text-[13px] font-bold tracking-[0.03em] text-slate-950 uppercase leading-snug">
          FORMULIR PERMOHONAN PENGHAPUSAN BMN
        </h1>
        <p className="text-[12px] font-bold tracking-[0.03em] text-slate-950 uppercase leading-snug">
          BALAI LABKESMAS BATAM
        </p>
      </div>

      {/* BARIS UNIT PENGUSUL */}
      <div className="mb-2.5 text-[10.5px] font-semibold text-slate-900">
        <span>SUB BAG / TIMKER / INSTALASI : </span>
        <span className="font-bold uppercase">{unitName}</span>
      </div>

      {/* TABEL 6 KOLOM */}
      <table className="w-full border-collapse border border-slate-800 text-[10px] leading-[1.35]">
        <thead>
          <tr className="bg-slate-100/90 text-slate-950 font-bold">
            <th className="border border-slate-800 px-1.5 py-1.5 text-center w-[34px]">No.</th>
            <th className="border border-slate-800 px-2 py-1.5 text-center w-[108px]">Kode Barang</th>
            <th className="border border-slate-800 px-1.5 py-1.5 text-center w-[46px]">NUP</th>
            <th className="border border-slate-800 px-2 py-1.5 text-left">Nama Barang</th>
            <th className="border border-slate-800 px-1.5 py-1.5 text-center w-[54px]">Jumlah</th>
            <th className="border border-slate-800 px-2 py-1.5 text-left w-[142px]">Keterangan</th>
          </tr>
          {/* Baris nomor kolom 1-6 tepat di bawah header */}
          <tr className="bg-slate-50 text-slate-800 italic text-[9px]">
            <td className="border border-slate-800 px-1 py-0.5 text-center tabular-nums">1</td>
            <td className="border border-slate-800 px-1 py-0.5 text-center tabular-nums">2</td>
            <td className="border border-slate-800 px-1 py-0.5 text-center tabular-nums">3</td>
            <td className="border border-slate-800 px-1 py-0.5 text-center tabular-nums">4</td>
            <td className="border border-slate-800 px-1 py-0.5 text-center tabular-nums">5</td>
            <td className="border border-slate-800 px-1 py-0.5 text-center tabular-nums">6</td>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr>
              <td
                colSpan={6}
                className="border border-slate-800 px-3 py-6 text-center text-slate-500 italic"
              >
                Belum ada daftar barang BMN yang diinput.
              </td>
            </tr>
          ) : (
            items.map((item, idx) => (
              <tr key={item.id} className="print-avoid-break">
                <td className="border border-slate-800 px-1.5 py-1.5 text-center tabular-nums align-top">
                  {idx + 1}
                </td>
                <td className="border border-slate-800 px-2 py-1.5 text-center text-[10px] tabular-nums align-top whitespace-nowrap">
                  {item.kodeBarang || '-'}
                </td>
                <td className="border border-slate-800 px-1.5 py-1.5 text-center tabular-nums align-top">
                  {item.nup || '-'}
                </td>
                <td className="border border-slate-800 px-2 py-1.5 text-left align-top">
                  {item.namaBarang || '-'}
                </td>
                <td className="border border-slate-800 px-1.5 py-1.5 text-center tabular-nums align-top">
                  {item.jumlah}
                </td>
                <td className="border border-slate-800 px-2 py-1.5 text-left align-top">
                  {item.keterangan || '-'}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      {/* BAGIAN TANDA TANGAN (3 PIHAK: KIRI MENGETAHUI, KANAN YANG MENGUSULKAN, TENGAH BAWAH MENYETUJUI) */}
      <div className="mt-7 text-[10.5px] text-slate-950 print-avoid-break">
        <div className="grid grid-cols-2 gap-8">
          {/* Kolom Kiri: Mengetahui (Ka. Inst. / Ketua Tim Kerja) */}
          <div className="flex flex-col items-start pl-2">
            <p className="leading-snug">&nbsp;</p>
            <p className="leading-snug">Mengetahui,</p>
            <p className="leading-snug min-h-[15px]">
              {form.mengetahuiJabatan.trim() || 'Ka. Inst. / Ketua Tim Kerja'}
            </p>

            <div className="h-[64px] w-full flex items-center justify-start my-1">
              {form.ttdMengetahui ? (
                <img
                  src={form.ttdMengetahui}
                  alt="Tanda tangan Mengetahui"
                  referrerPolicy="no-referrer"
                  className="max-h-[60px] w-auto object-contain"
                />
              ) : (
                <div className="h-[60px]" />
              )}
            </div>

            <p className="leading-snug font-medium">
              {form.mengetahuiNama.trim() || '....................................................'}
            </p>
            <p className="leading-snug tabular-nums mt-0.5">
              NIP. {form.mengetahuiNip.trim() || '........................................'}
            </p>
          </div>

          {/* Kolom Kanan: Yang Mengusulkan */}
          <div className="flex flex-col items-start pl-6">
            <p className="leading-snug">Batam, {formattedDate}</p>
            <p className="leading-snug">Yang Mengusulkan,</p>
            <p className="leading-snug min-h-[15px]">
              {form.mengusulkanJabatan.trim() || '....................................................'}
            </p>

            <div className="h-[64px] w-full flex items-center justify-start my-1">
              {form.ttdMengusulkan ? (
                <img
                  src={form.ttdMengusulkan}
                  alt="Tanda tangan Yang Mengusulkan"
                  referrerPolicy="no-referrer"
                  className="max-h-[60px] w-auto object-contain"
                />
              ) : (
                <div className="h-[60px]" />
              )}
            </div>

            <p className="leading-snug font-medium">
              {form.mengusulkanNama.trim() || '....................................................'}
            </p>
            <p className="leading-snug tabular-nums mt-0.5">
              NIP. {form.mengusulkanNip.trim() || '........................................'}
            </p>
          </div>
        </div>

        {/* Tengah Bawah: Menyetujui (Plt. Kepala Balai Labkesmas Batam - Tetap) */}
        <div className="mt-5 flex flex-col items-center text-center">
          <p className="leading-snug">Menyetujui,</p>
          <p className="leading-snug">{LOCKED_APPROVER.jabatan}</p>

          <div className="h-[64px] w-full flex items-center justify-center my-1">
            {form.ttdMenyetujui ? (
              <img
                src={form.ttdMenyetujui}
                alt="Tanda tangan Menyetujui"
                referrerPolicy="no-referrer"
                className="max-h-[60px] w-auto object-contain"
              />
            ) : (
              <div className="h-[60px]" />
            )}
          </div>

          <p className="leading-snug font-medium">{LOCKED_APPROVER.nama}</p>
          <p className="leading-snug tabular-nums mt-0.5">NIP. {LOCKED_APPROVER.nip}</p>
        </div>
      </div>
      </div>

      {/* HALAMAN BERIKUTNYA: LAMPIRAN FOTO KONDISI BARANG (JIKA ADA FOTO YANG DILAMPIRKAN) */}
      {attachedPhotos.length > 0 && (
        <div className="a4-sheet print-page-break mx-auto shadow-md print:shadow-none text-[11px] leading-[1.4] text-slate-900">
          <div className="text-center pb-3 mb-4 border-b-2 border-slate-900">
            <h2 className="text-[12.5px] font-bold uppercase tracking-[0.03em] text-slate-950">
              LAMPIRAN FOTO KONDISI BARANG MILIK NEGARA (BMN)
            </h2>
            <p className="text-[10.5px] font-bold text-slate-900 uppercase mt-0.5">
              BALAI LABKESMAS BATAM
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {attachedPhotos.map(({ item, rowNo }) => (
              <div
                key={item.id}
                className="border border-slate-700 p-2.5 flex flex-col gap-2 print-avoid-break"
              >
                <div className="flex items-start justify-between gap-2 text-[9.5px] border-b border-slate-300 pb-1.5">
                  <div>
                    <p className="font-bold text-slate-950">
                      {rowNo}. {item.namaBarang || 'Barang Tanpa Nama'}
                    </p>
                    <p className="text-slate-700 text-[8.5px] tabular-nums mt-0.5">
                      Kode: {item.kodeBarang || '-'} · NUP: {item.nup || '-'} · Jml: {item.jumlah}
                    </p>
                  </div>
                  <span className="text-[8.5px] font-semibold text-slate-800 shrink-0">
                    {item.keterangan || '-'}
                  </span>
                </div>
                <div className="h-44 w-full bg-slate-50 flex items-center justify-center overflow-hidden">
                  <img
                    src={item.fotoDataUrl}
                    alt={`Foto kondisi ${item.namaBarang}`}
                    referrerPolicy="no-referrer"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
