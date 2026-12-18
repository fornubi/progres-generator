import type { Shift } from "@/lib/report";

/** Langit pagi atau sore dengan menara jaringan. Bagian kanan selalu terlihat di layar sempit. */
export function Langit({ shift, className = "", children }: {
  shift: Shift;
  className?: string;
  children?: React.ReactNode;
}) {
  const y = shift === "pagi" ? 58 : 88;
  return (
    <div className={`langit ${className}`} data-shift={shift}>
      <svg viewBox="0 0 1160 136" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
        <g className="bintang" fill="var(--bintang)">
          {[[430, 30], [560, 62], [655, 22], [742, 48], [850, 18], [905, 52], [1102, 20], [1136, 50]].map(
            ([cx, cy]) => <circle key={cx} cx={cx} cy={cy} r="1.5" />,
          )}
        </g>
        <g className="bola" fill="var(--bola)">
          <circle cx="1020" cy={y} r="58" opacity=".18" />
          <circle cx="1020" cy={y} r="43" opacity=".3" />
          <circle cx="1020" cy={y} r="29" />
        </g>
        <path fill="var(--bukit-jauh)"
          d="M0 124C120 108 220 120 340 114S560 92 690 104S860 84 960 96S1090 74 1160 82V136H0Z" />
        <g fill="none" stroke="var(--menara)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path className="kabel" opacity=".55" d="M560 92Q690 116 820 66Q960 108 1104 52" />
          <g className="menara-kiri"><Menara x={820} atas={66} bawah={118} /></g>
          <Menara x={1104} atas={52} bawah={118} />
          <path d="M1094 44a12 12 0 0 1 20 0M1088 37a20 20 0 0 1 32 0" />
        </g>
        <path fill="var(--bukit-dekat)"
          d="M0 134C180 126 300 132 470 126S720 112 860 118S1060 102 1160 112V136H0Z" />
      </svg>
      {children && <div>{children}</div>}
    </div>
  );
}

function Menara({ x, atas, bawah }: { x: number; atas: number; bawah: number }) {
  const lebar = 11;
  const tengah = (atas + bawah) / 2;
  return (
    <path
      d={`M${x - lebar} ${bawah}L${x} ${atas}L${x + lebar} ${bawah}M${x - lebar / 2} ${tengah}H${x + lebar / 2}L${x - lebar} ${bawah}M${x - lebar / 2} ${tengah}L${x + lebar} ${bawah}`}
    />
  );
}

/** Papan catatan kosong untuk daftar yang belum berisi. */
export function GambarKosong() {
  return (
    <svg className="kosong" width="96" height="80" viewBox="0 0 96 80" fill="none" aria-hidden="true">
      <ellipse cx="48" cy="73" rx="34" ry="5" fill="var(--lintasan)" />
      <rect x="25" y="12" width="46" height="58" rx="6" fill="var(--melayang)" stroke="var(--redup)" strokeWidth="1.5" />
      <rect x="38" y="7" width="20" height="10" rx="4" fill="var(--grafik)" />
      <path d="M44 32h18M44 44h18M44 56h11" stroke="var(--garis-kuat)" strokeWidth="3" strokeLinecap="round" />
      <path d="m33 32 2 2 4-4M33 44l2 2 4-4" stroke="var(--sukses)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="35.5" cy="56" r="2.5" stroke="var(--redup)" strokeWidth="1.5" />
    </svg>
  );
}

/** Logo aplikasi: papan laporan dengan batang progres. Gambarnya sama dengan icon.svg. */
export function Logo() {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#0072f5" />
      <rect x="7.5" y="6.5" width="17" height="20" rx="2.5" fill="#fff" />
      <rect x="12" y="4.5" width="8" height="4" rx="1.5" fill="#cedfff" />
      <path fill="#9abeff" d="M10.5 18.5h3v4h-3z" />
      <path fill="#4c90ff" d="M14.5 15h3v7.5h-3z" />
      <path fill="#379d4a" d="M18.5 11.5h3v11h-3z" />
    </svg>
  );
}
