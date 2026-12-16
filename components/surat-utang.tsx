import { rupiah, tanggalPendek } from "@/lib/format";
import { tanggalPanjang, terbilang } from "@/lib/terbilang";
import type { DataInvoice } from "./invoice";

export type OpsiSurat = {
  tglSurat: string;
  tempat: string;
  jatuhTempo: string;
  rincian: boolean;
  catatan: string;
};

const Kosong = ({ lebar = "w-56" }: { lebar?: string }) => (
  <span
    className={`inline-block ${lebar} max-w-full border-b border-dotted border-ink/60 align-bottom`}
  >
    &nbsp;
  </span>
);

/** Surat pengakuan utang: ditandatangani pemilik usaha (kiri) dan customer di atas meterai (kanan). */
export function LembarSurat({
  d,
  logoUrl,
  ttdUrl,
  o,
}: {
  d: DataInvoice;
  logoUrl?: string | null;
  ttdUrl?: string | null;
  o: OpsiSurat;
}) {
  const total = Number(d.order.tagihan);
  const dibayar = Number(d.order.dibayar);
  const sisa = Math.max(0, Number(d.order.sisa));
  const nomor = d.invoice.nomor.replace(/^INV/, "SPU");
  const penjual =
    d.usaha.penandatangan || d.usaha.atas_nama || d.usaha.nama_usaha;
  const barang = d.items.map((it) => {
    const pcs = it.ukuran.reduce((a, u) => a + Number(u.qty), 0);
    const nilai = it.ukuran.reduce(
      (a, u) => a + Number(u.qty) * Number(u.harga_satuan),
      0,
    );
    return {
      nama: it.nama_barang,
      ket: [it.warna, it.bahan].filter(Boolean).join(", "),
      pcs,
      nilai,
    };
  });
  const baris = (label: string, isi: React.ReactNode) => (
    <div className="grid grid-cols-[6.5rem_0.75rem_1fr] py-0.5 sm:grid-cols-[8.5rem_1rem_1fr] print:grid-cols-[8.5rem_1rem_1fr] print:py-0">
      <span>{label}</span>
      <span>:</span>
      <span className="min-w-0 break-words">{isi}</span>
    </div>
  );

  return (
    <article className="mx-auto w-full max-w-[210mm] bg-white p-4 text-[0.9375rem] leading-relaxed text-ink ring-1 ring-line sm:p-12 print:p-0 print:text-[11pt] print:leading-[1.45] print:ring-0">
      <header className="flex items-center gap-4 border-b-2 border-ink pb-4 print:pb-3">
        {logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoUrl}
            alt={`Logo ${d.usaha.nama_usaha}`}
            className="h-12 w-auto max-w-40 object-contain print:h-10"
          />
        )}
        <div>
          <p className="text-lg font-bold">{d.usaha.nama_usaha}</p>
          <p className="text-sm text-muted">
            {[d.usaha.alamat, d.usaha.no_wa, d.usaha.email]
              .filter(Boolean)
              .join(" · ")}
          </p>
        </div>
      </header>

      <div className="mt-6 text-center print:mt-4">
        <h1 className="text-lg font-bold tracking-[0.02em] underline underline-offset-4">
          SURAT PENGAKUAN UTANG
        </h1>
        <p className="text-sm">Nomor: {nomor}</p>
      </div>

      <p className="mt-6 print:mt-4">Yang bertanda tangan di bawah ini:</p>

      <div className="mt-2 pl-4">
        {baris("Nama", <span className="font-semibold">{penjual}</span>)}
        {baris("Usaha", d.usaha.nama_usaha)}
        {baris("Alamat", d.usaha.alamat || <Kosong lebar="w-full max-w-sm" />)}
        {baris("No. telepon", d.usaha.no_wa || <Kosong />)}
        <p className="mt-1 print:mt-0">
          selanjutnya disebut{" "}
          <span className="font-semibold">Pihak Pertama</span>.
        </p>
      </div>

      <div className="mt-4 pl-4 print:mt-2">
        {baris(
          "Nama",
          <span className="font-semibold">
            {d.customer.nama || <Kosong />}
          </span>,
        )}
        {baris("No. KTP / NIK", <Kosong lebar="w-64" />)}
        {baris(
          "Alamat",
          [d.customer.alamat, d.customer.kota].filter(Boolean).join(", ") || (
            <Kosong lebar="w-full max-w-sm" />
          ),
        )}
        {baris("No. telepon", d.customer.no_wa || <Kosong />)}
        <p className="mt-1 print:mt-0">
          selanjutnya disebut <span className="font-semibold">Pihak Kedua</span>
          .
        </p>
      </div>

      <p className="mt-5 print:mt-3">
        Dengan ini Pihak Kedua menyatakan dengan sebenarnya bahwa:
      </p>

      <ol className="mt-2 list-decimal space-y-2 pl-6 sm:pl-9 print:mt-1 print:space-y-1 print:pl-9">
        <li>
          Pihak Kedua telah memesan barang kepada Pihak Pertama dengan kode
          order <span className="font-semibold">{d.order.kode}</span> (invoice{" "}
          {d.invoice.nomor}) tanggal {tanggalPanjang(d.order.tgl_order)},
          sebanyak <span className="angka">{d.order.total_pcs}</span> pcs dengan
          nilai total{" "}
          <span className="angka font-semibold">{rupiah(total)}</span> (
          <i>{terbilang(total)} rupiah</i>).
          {o.rincian && barang.length > 0 && (
            <table className="angka mt-2 mb-1 w-full border-collapse text-sm print:mt-1 print:text-[10pt]">
              <thead>
                <tr className="border-y border-ink/70 text-left">
                  <th className="py-1 pr-2 font-semibold">Barang</th>
                  <th className="px-2 py-1 text-right font-semibold">Jumlah</th>
                  <th className="py-1 pl-2 text-right font-semibold">Nilai</th>
                </tr>
              </thead>
              <tbody>
                {barang.map((b, i) => (
                  <tr
                    key={i}
                    className="border-b border-line print:leading-tight"
                  >
                    <td className="py-1 pr-2">
                      {b.nama}
                      {b.ket && <span className="text-muted"> ({b.ket})</span>}
                    </td>
                    <td className="px-2 py-1 text-right whitespace-nowrap">
                      {b.pcs} pcs
                    </td>
                    <td className="py-1 pl-2 text-right whitespace-nowrap">
                      {rupiah(b.nilai)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </li>
        <li>
          Sampai dengan surat ini dibuat, Pihak Kedua telah membayar sebesar{" "}
          <span className="angka">{rupiah(dibayar)}</span>
          {d.payments.length > 0 && (
            <>
              {" "}
              (
              {d.payments
                .map((p) => `${tanggalPendek(p.tgl)} ${rupiah(p.nominal)}`)
                .join("; ")}
              )
            </>
          )}
          , sehingga Pihak Kedua{" "}
          <span className="font-semibold">mengakui masih memiliki utang</span>{" "}
          kepada Pihak Pertama sebesar{" "}
          <span className="angka font-bold">{rupiah(sisa)}</span> (
          <i>{terbilang(sisa)} rupiah</i>).
        </li>
        <li>
          Pihak Kedua sanggup melunasi utang tersebut paling lambat tanggal{" "}
          {o.jatuhTempo ? (
            <span className="font-semibold">
              {tanggalPanjang(o.jatuhTempo)}
            </span>
          ) : (
            <Kosong lebar="w-48" />
          )}
          {d.usaha.no_rekening ? (
            <>
              {" "}
              melalui transfer ke rekening {d.usaha.bank} {d.usaha.no_rekening}
              {d.usaha.atas_nama ? ` a.n. ${d.usaha.atas_nama}` : ""}
            </>
          ) : null}
          .
        </li>
        <li>
          Apabila Pihak Kedua tidak melunasi utang sesuai waktu di atas, Pihak
          Kedua bersedia menyelesaikannya secara musyawarah, dan apabila tidak
          tercapai kesepakatan, Pihak Kedua bersedia diselesaikan melalui jalur
          hukum yang berlaku.
        </li>
        {o.catatan.trim() && (
          <li className="whitespace-pre-line">{o.catatan.trim()}</li>
        )}
      </ol>

      <div className="break-inside-avoid">
        <p className="mt-4 print:mt-3">
          Surat ini dibuat dengan sebenarnya, dalam keadaan sadar dan tanpa
          paksaan dari pihak mana pun, dibuat rangkap 2 (dua), dan masing-masing
          pihak memegang satu.
        </p>

        <p className="mt-6 text-right print:mt-3">
          {o.tempat.trim() || <Kosong lebar="w-32" />},{" "}
          {tanggalPanjang(o.tglSurat)}
        </p>

        <section className="mt-4 grid grid-cols-2 gap-4 text-center sm:gap-10 print:mt-1 print:gap-10">
          <div>
            <p>Pihak Pertama,</p>
            <div className="flex h-32 items-center justify-center print:h-20">
              {ttdUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={ttdUrl}
                  alt={`Tanda tangan ${penjual}`}
                  className="max-h-28 w-auto object-contain print:max-h-20"
                />
              )}
            </div>
            <p className="border-t border-ink pt-1 font-semibold">{penjual}</p>
            <p className="text-sm text-muted">{d.usaha.nama_usaha}</p>
          </div>
          <div>
            <p>Pihak Kedua,</p>
            <div className="relative flex h-32 items-center justify-start pl-2 print:h-20">
              <span className="flex h-20 w-24 items-center print:h-16 print:w-20 justify-center border border-dashed border-ink/50 text-center text-[0.6875rem] leading-tight text-muted">
                Meterai
                <br />
                Rp10.000
              </span>
            </div>
            <p className="border-t border-ink pt-1 font-semibold">
              {d.customer.nama || <>&nbsp;</>}
            </p>
            <p className="text-sm text-muted">Pemesan</p>
          </div>
        </section>
      </div>
    </article>
  );
}
