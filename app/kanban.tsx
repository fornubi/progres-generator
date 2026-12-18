"use client";

import {
  CheckCircleFilled, CheckOutlined, ClockCircleOutlined, EditOutlined, PlusOutlined, SyncOutlined,
} from "@ant-design/icons";
import { Button, Slider, Typography } from "antd";
import { useEffect, useRef, useState } from "react";
import { formatProgres, type Shift, type Tugas } from "@/lib/report";

type Kartu = Tugas & { id: number };
export type Kolom = "belum" | "jalan" | "selesai";

const KOLOM: { key: Kolom; judul: string; ikon: React.ReactNode }[] = [
  { key: "belum", judul: "Belum mulai", ikon: <ClockCircleOutlined /> },
  { key: "jalan", judul: "Dikerjakan", ikon: <SyncOutlined /> },
  { key: "selesai", judul: "Selesai", ikon: <CheckCircleFilled style={{ color: "var(--sukses)" }} /> },
];

export const kolomTugas = (t: Tugas): Kolom =>
  t.sampai === 0 ? "belum" : t.sampai === 100 ? "selesai" : "jalan";

/** Progres baru saat kartu dipindah ke kolom lain. */
export function progresKolom(t: Tugas, ke: Kolom): Pick<Tugas, "dari" | "sampai"> {
  if (ke === "belum") return { dari: 0, sampai: 0 };
  if (ke === "selesai") return { dari: t.dari, sampai: 100 };
  const sampai = kolomTugas(t) === "selesai" ? 75 : 25;
  return { dari: Math.min(t.dari, sampai), sampai };
}

export function Kanban({ tugas, shift, ubah, buka, tambah }: {
  tugas: Kartu[];
  shift: Shift;
  ubah: (id: number, p: Partial<Tugas>) => void;
  buka: (id: number) => void;
  tambah: (kolom: Kolom) => void;
}) {
  const [diseret, setDiseret] = useState<number | null>(null);
  const [sasaran, setSasaran] = useState<Kolom | null>(null);
  // Selama slider digeser, kartu ditahan di kolomnya. Kalau langsung pindah, kartu dipasang
  // ulang di kolom lain dan geseran (mouse atau keyboard) terputus di tengah jalan.
  const [tahan, setTahan] = useState<Record<number, Kolom>>({});
  const fokusKe = useRef<number | null>(null);
  const kolomDari = (t: Kartu) => tahan[t.id] ?? kolomTugas(t);

  useEffect(() => {
    if (fokusKe.current === null) return;
    document.querySelector<HTMLElement>(`[data-kartu="${fokusKe.current}"] .ant-slider-handle`)?.focus();
    fokusKe.current = null;
  });

  function lepasTahan(id: number) {
    const el = document.activeElement;
    if (el?.closest(`[data-kartu="${id}"]`)) fokusKe.current = id;
    setTahan(({ [id]: _, ...sisa }) => sisa);
  }

  function jatuhkan(ke: Kolom) {
    const t = tugas.find((x) => x.id === diseret);
    if (t && kolomTugas(t) !== ke) ubah(t.id, progresKolom(t, ke));
    setDiseret(null);
    setSasaran(null);
  }

  return (
    <>
      {shift === "pagi" && (
        <Typography.Paragraph type="secondary">
          Di laporan pagi, posisi kartu menunjukkan target hari ini.
        </Typography.Paragraph>
      )}
      <div className="kanban">
        {KOLOM.map((k) => {
          const isi = tugas.filter((t) => kolomDari(t) === k.key);
          return (
            <section
              key={k.key} aria-label={k.judul}
              className={sasaran === k.key ? "kolom-kanban sasaran" : "kolom-kanban"}
              onDragOver={(e) => {
                if (diseret === null) return;
                e.preventDefault();
                setSasaran(k.key);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node)) setSasaran(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                jatuhkan(k.key);
              }}
            >
              <header>
                {k.ikon}
                <strong>{k.judul}</strong>
                <span className="jumlah">{isi.length}</span>
              </header>
              {isi.length === 0 && <p className="kolom-kosong">Geser kartu ke sini</p>}
              {isi.map((t) => {
                const nomor = tugas.indexOf(t) + 1;
                const label = [t.kategori, t.sub].filter((s) => s.trim()).map((s) => `[${s}]`).join("");
                return (
                  <article
                    key={t.id} data-kartu={t.id} className={diseret === t.id ? "kartu diseret" : "kartu"} draggable
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", String(t.id));
                      setDiseret(t.id);
                    }}
                    onDragEnd={() => {
                      setDiseret(null);
                      setSasaran(null);
                    }}
                  >
                    {label && <div className="kartu-label">{label}</div>}
                    <div className="kartu-judul">
                      {t.deskripsi.trim() || <Typography.Text type="secondary">Tugas tanpa nama</Typography.Text>}
                      <Typography.Text type="secondary"> #{t.hari}</Typography.Text>
                    </div>
                    <div className="kartu-progres">
                      <Slider
                        value={t.sampai} step={5} tooltip={{ open: false }}
                        ariaLabelForHandle={`Progres tugas ${nomor}`}
                        onChange={(v) => {
                          setTahan((d) => (t.id in d ? d : { ...d, [t.id]: k.key }));
                          ubah(t.id, { sampai: v, dari: Math.min(t.dari, v) });
                        }}
                        onChangeComplete={() => lepasTahan(t.id)}
                      />
                      <output>{formatProgres(t, shift).slice(1, -1)}</output>
                    </div>
                    <div className="kartu-aksi">
                      <Button size="small" type="text" icon={<EditOutlined />}
                        aria-label={`Ubah tugas ${nomor}`} onClick={() => buka(t.id)}>
                        Ubah
                      </Button>
                      {k.key !== "selesai" && (
                        <Button size="small" icon={<CheckOutlined />}
                          aria-label={`Tandai tugas ${nomor} selesai`}
                          onClick={() => ubah(t.id, progresKolom(t, "selesai"))}>
                          Selesai
                        </Button>
                      )}
                    </div>
                  </article>
                );
              })}
              <Button type="dashed" size="small" block icon={<PlusOutlined />} onClick={() => tambah(k.key)}
                aria-label={`Tambah tugas di ${k.judul}`}>
                Tambah
              </Button>
            </section>
          );
        })}
      </div>
    </>
  );
}
