"use client";

import { CheckCircleFilled, ClockCircleOutlined } from "@ant-design/icons";
import { Button, Card, Empty, Flex, Layout, Progress, Segmented, Statistic, Typography } from "antd";
import dayjs from "dayjs";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { Ringkasan } from "@/lib/dashboard";
import { formatTanggal, type Shift } from "@/lib/report";
import { GambarKosong, Langit } from "../ilustrasi";
import { Kepala, type Pemilik } from "../kepala";

const { Text, Title } = Typography;

export function Dashboard({ user, hari, hariIni, shift, terisi, data }: {
  user: Pemilik;
  hari: number;
  hariIni: string;
  shift: Shift;
  terisi: Shift[];
  data: Ringkasan;
}) {
  const router = useRouter();
  const [proses, mulai] = useTransition();

  return (
    <Layout className="halaman">
      <Kepala user={user} aktif="dashboard" />
      <Layout.Content className="isi">
        <Langit shift={shift} className="spanduk">
          <Title level={1} style={{ fontSize: 24, margin: 0 }}>Dashboard</Title>
          <Text>{data.selesai} tugas selesai dalam {hari} hari terakhir</Text>
        </Langit>
        <Flex justify="flex-end" style={{ marginBottom: 16 }}>
          <Segmented
            className="periode" aria-label="Periode" value={hari} disabled={proses}
            options={[7, 30, 90].map((n) => ({ value: n, label: `${n} hari` }))}
            onChange={(n) => mulai(() => router.push(`/dashboard?hari=${n}`))}
          />
        </Flex>

        <div className="tumpuk">
          <div className="kolom2">
            <Card title={`Hari ini, ${dayjs(hariIni).format("D MMMM YYYY")}`}>
              <ul className="baris">
                {(["pagi", "sore"] as const).map((s) => {
                  const ada = terisi.includes(s);
                  return (
                    <li key={s}>
                      <Flex gap={8} align="center">
                        {ada ? (
                          <CheckCircleFilled style={{ color: "var(--sukses)" }} />
                        ) : (
                          <ClockCircleOutlined style={{ color: "var(--redup)" }} />
                        )}
                        Laporan {s} {ada ? "sudah disimpan" : "belum dibuat"}
                      </Flex>
                      <Button size="small"
                        onClick={() => mulai(() => router.push(`/?tanggal=${hariIni}&shift=${s}`))}>
                        {ada ? "Buka" : "Buat"}
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </Card>
            <Card title={`${hari} hari terakhir`}>
              <div className="angka">
                <Statistic title="Tugas selesai" value={data.selesai} />
                <Statistic title="Belum selesai" value={data.belum.length} />
                <Statistic title="Pagi dan sore lengkap" value={data.hariLengkap}
                  suffix={<Text type="secondary">/ {data.hariLapor} hari</Text>} />
              </div>
            </Card>
          </div>

          <Card title="Tugas selesai per hari">
            <GrafikHarian data={data.perHari} />
          </Card>

          <div className="kolom2">
            <Card title="Belum selesai">
              {data.belum.length === 0 ? (
                <Kosong teks="Tidak ada tugas yang belum selesai" />
              ) : (
                <ul className="baris">
                  {data.belum.map((t) => (
                    <li key={`${t.kategori}|${t.sub}|${t.deskripsi}`}>
                      <div className="nama">
                        {[t.kategori, t.sub].filter(Boolean).map((s) => `[${s}]`).join("")}{" "}
                        {t.deskripsi} #{t.hari}
                        <br />
                        <Link href={`/?tanggal=${t.tanggal}&shift=${t.shift}`}>
                          {formatTanggal(t.tanggal)} {t.shift}
                        </Link>
                      </div>
                      <Progress percent={t.progres} status="normal" aria-label="Progres" />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card title="Selesai per kategori">
              {data.kategori.length === 0 ? (
                <Kosong teks="Kategori muncul setelah ada laporan" />
              ) : (
                <ul className="baris">
                  {data.kategori.map((k) => (
                    <li key={k.nama}>
                      <div className="nama">
                        {k.nama}
                        <br />
                        <Text type="secondary">{k.selesai} dari {k.total} tugas selesai</Text>
                      </div>
                      <Progress percent={Math.round((k.selesai / k.total) * 100)} status="normal"
                        aria-label={`Selesai di ${k.nama}`} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>
        </div>
      </Layout.Content>
    </Layout>
  );
}

const Kosong = ({ teks }: { teks: string }) => (
  <Empty image={<GambarKosong />} description={teks} />
);

function GrafikHarian({ data }: { data: Ringkasan["perHari"] }) {
  const [aktif, setAktif] = useState<number | null>(null);
  const tertinggi = Math.max(...data.map((d) => d.selesai));
  if (tertinggi === 0) return <Kosong teks="Belum ada tugas yang mencapai 100% di periode ini" />;

  // Genap supaya garis tengah jatuh di bilangan bulat.
  const puncak = Math.max(2, Math.ceil(tertinggi / 2) * 2);
  const label = new Set([0, Math.floor((data.length - 1) / 2), data.length - 1]);
  const pendek = (t: string) => dayjs(t).format("D MMM");

  return (
    <div className="grafik-kartu">
      <div className="grafik" aria-hidden="true" onMouseLeave={() => setAktif(null)}>
        <div className="bidang">
          {[0, puncak / 2, puncak].map((n) => (
            <div key={n} className="garis" style={{ bottom: `${(n / puncak) * 100}%` }}>
              <span>{n}</span>
            </div>
          ))}
          {data.map((d, i) => (
            <section key={d.tanggal} className={data.length > 30 ? "batang rapat" : "batang"}
              onMouseEnter={() => setAktif(i)} onClick={() => setAktif(i)}>
              {d.selesai > 0 && <i style={{ height: `${(d.selesai / puncak) * 100}%` }} />}
              {label.has(i) && <span className="waktu">{pendek(d.tanggal)}</span>}
              {aktif === i && (
                <span className="petunjuk" style={i < data.length / 2 ? { left: 0 } : { right: 0 }}>
                  <strong>{d.selesai} tugas selesai</strong>, {dayjs(d.tanggal).format("dddd, D MMMM")}
                </span>
              )}
            </section>
          ))}
        </div>
      </div>
      <div className="sr"><table>
        <caption>Tugas selesai per hari</caption>
        <thead><tr><th>Tanggal</th><th>Selesai</th></tr></thead>
        <tbody>
          {data.filter((d) => d.selesai > 0).map((d) => (
            <tr key={d.tanggal}><td>{formatTanggal(d.tanggal)}</td><td>{d.selesai}</td></tr>
          ))}
        </tbody>
      </table></div>
    </div>
  );
}
