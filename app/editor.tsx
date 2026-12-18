"use client";

import {
  CopyOutlined, DeleteOutlined, LeftOutlined, MoonOutlined, PlusOutlined, ProjectOutlined,
  RightOutlined, SunOutlined, UnorderedListOutlined,
} from "@ant-design/icons";
import {
  Alert, App, AutoComplete, Button, Card, Col, DatePicker, Empty, Flex, Form, Input, InputNumber,
  Layout, Menu, Modal, Row, Segmented, Slider, Space, Tag, Typography,
} from "antd";
import dayjs from "dayjs";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import {
  formatLaporan, formatProgres, formatTanggal, geserTanggal, tugasBaru, tugasTerisi,
  type Laporan, type Shift, type Tugas,
} from "@/lib/report";
import { hapus, simpan } from "./actions";
import { GambarKosong, Langit } from "./ilustrasi";
import { Kanban, type Kolom } from "./kanban";
import { Kepala, type Pemilik } from "./kepala";

type Tampilan = "daftar" | "kanban";

type Props = {
  awal: Laporan;
  tampilan: Tampilan;
  tersimpan: boolean;
  sumber: { tanggal: string; shift: Shift } | null;
  hariIni: string;
  user: Pemilik;
  riwayat: { tanggal: string; shift: Shift; jumlah: number }[];
  saran: { kategori: string[]; sub: string[]; deskripsi: string[]; link: string[] };
};

type Baris = Tugas & { id: number };

const ikonShift = { pagi: <SunOutlined />, sore: <MoonOutlined /> };

export function Editor({ awal, tampilan: tampilanAwal, tersimpan, sumber, hariIni, user, riwayat, saran }: Props) {
  const router = useRouter();
  const { message, modal } = App.useApp();
  const idBerikut = useRef(awal.tugas.length);
  const [tugas, setTugas] = useState<Baris[]>(() => awal.tugas.map((t, id) => ({ ...t, id })));
  const [isi, setIsi] = useState({
    bagian: awal.bagian, nama: awal.nama, kendala: awal.kendala, link: awal.link,
  });
  const [ada, setAda] = useState(tersimpan);
  const [lanjutan, setLanjutan] = useState(sumber);
  const [proses, mulai] = useTransition();
  const [tampilan, setTampilan] = useState<Tampilan>(tampilanAwal);
  const [diubah, setDiubah] = useState<number | null>(null);

  const { tanggal, shift } = awal;
  const laporan: Laporan = { tanggal, shift, ...isi, tugas: tugas.map(({ id: _, ...t }) => t) };
  const teks = formatLaporan(laporan);
  const sidik = JSON.stringify(laporan);
  const [sidikAcuan, setSidikAcuan] = useState(sidik);
  const berubah = sidik !== sidikAcuan;

  useEffect(() => {
    if (!berubah) return;
    const cegah = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", cegah);
    return () => window.removeEventListener("beforeunload", cegah);
  }, [berubah]);

  const ubahIsi = (p: Partial<typeof isi>) => setIsi((s) => ({ ...s, ...p }));
  const ubahTugas = (id: number, p: Partial<Tugas>) =>
    setTugas((d) => d.map((t) => (t.id === id ? { ...t, ...p } : t)));
  const barisBaru = (): Baris => ({ ...tugasBaru(), id: idBerikut.current++ });

  function tambahTugas() {
    const baru = barisBaru();
    setTugas((d) => [...d, baru]);
  }

  /** Di Kanban, tugas baru masuk ke kolom yang dipilih lalu langsung dibuka untuk diisi. */
  function tambahDiKolom(kolom: Kolom) {
    const sampai = { belum: 0, jalan: 50, selesai: 100 }[kolom];
    const baru = { ...barisBaru(), dari: 0, sampai };
    setTugas((d) => [...d, baru]);
    setDiubah(baru.id);
  }

  const hapusTugas = (id: number) => setTugas((d) => d.filter((x) => x.id !== id));

  /** Mengganti tampilan tanpa memuat ulang halaman. Pilihannya ikut tersimpan di URL. */
  function gantiTampilan(t: Tampilan) {
    setTampilan(t);
    const url = new URL(window.location.href);
    if (t === "kanban") url.searchParams.set("tampilan", "kanban");
    else url.searchParams.delete("tampilan");
    window.history.replaceState(null, "", url);
  }

  /** Menjalankan aksi langsung, atau setelah konfirmasi kalau ada perubahan yang belum disimpan. */
  function tinggalkan(aksi: () => void) {
    if (!berubah) return aksi();
    modal.confirm({
      title: "Tinggalkan laporan ini?",
      content: "Perubahan yang belum disimpan akan hilang.",
      okText: "Tinggalkan",
      cancelText: "Tetap di sini",
      onOk: aksi,
    });
  }

  function pindah(t: string, s: Shift) {
    if (t === tanggal && s === shift) return;
    const extra = tampilan === "kanban" ? "&tampilan=kanban" : "";
    tinggalkan(() => mulai(() => router.push(`/?tanggal=${t}&shift=${s}${extra}`)));
  }

  function simpanLaporan(sukses: string) {
    mulai(async () => {
      try {
        const hasil = await simpan(laporan);
        if (!hasil.ok) return void message.error(hasil.error, 6);
        setAda(true);
        setSidikAcuan(sidik);
        message.success(sukses);
        router.refresh();
      } catch {
        message.error("Laporan gagal disimpan. Periksa koneksi, lalu coba lagi.", 6);
      }
    });
  }

  async function salin() {
    try {
      await navigator.clipboard.writeText(teks);
    } catch {
      message.error("Browser menolak menyalin. Blok teks di pratinjau, lalu salin manual.", 6);
      return;
    }
    simpanLaporan("Teks disalin dan laporan disimpan");
  }

  function hapusLaporan() {
    modal.confirm({
      title: `Hapus laporan ${shift} ${formatTanggal(tanggal)}?`,
      content: "Laporan hilang dari riwayat dan tidak bisa dikembalikan.",
      okText: "Hapus laporan",
      okButtonProps: { danger: true },
      cancelText: "Batal",
      onOk: async () => {
        try {
          const hasil = await hapus(tanggal, shift);
          if (!hasil.ok) return void message.error(hasil.error, 6);
          setAda(false);
          setLanjutan(null);
          setSidikAcuan(sidik);
          message.success("Laporan dihapus. Isinya masih ada di layar ini.");
          router.refresh();
        } catch {
          message.error("Laporan gagal dihapus. Periksa koneksi, lalu coba lagi.", 6);
        }
      },
    });
  }

  const terisi = tugas.filter(tugasTerisi);
  const ringkasan = !terisi.length
    ? "Belum ada tugas"
    : shift === "pagi"
      ? `${terisi.length} tugas direncanakan`
      : `${terisi.filter((t) => t.sampai === 100).length} dari ${terisi.length} tugas selesai`;
  const barisLink = isi.link.split("\n").map((s) => s.trim());
  const saranLink = saran.link.filter((l) => !barisLink.includes(l));

  const isianSaran = (t: Baris, kolom: "kategori" | "sub" | "deskripsi", label: string, hint: string, maks: number, id?: string) => (
    <AutoComplete
      id={id}
      value={t[kolom]}
      options={saran[kolom].map((value) => ({ value }))}
      showSearch={{
        filterOption: (cari, opsi) =>
          String(opsi?.value).toLowerCase().includes(cari.toLowerCase()) && opsi?.value !== cari,
      }}
      onChange={(v) => ubahTugas(t.id, { [kolom]: (v ?? "").slice(0, maks) })}
      className={`t-${kolom}${kolom === "deskripsi" ? " lebar" : ""}`}
      aria-label={label}
      placeholder={hint}
    />
  );

  return (
    <Layout className="halaman">
      <Kepala
        user={user} aktif={tampilan === "kanban" ? "kanban" : "laporan"} tinggalkan={tinggalkan}
        navigasi={{ laporan: () => gantiTampilan("daftar"), kanban: () => gantiTampilan("kanban") }}
      />

      <Layout.Content className="isi">
        <Langit shift={shift} className="spanduk">
          <Typography.Title level={1} style={{ fontSize: 24, margin: 0 }}>Laporan {shift}</Typography.Title>
          <Typography.Text>{ringkasan}</Typography.Text>
        </Langit>

        <div className="kontrol">
          <Segmented<Shift>
            aria-label="Shift" value={shift} onChange={(s) => pindah(tanggal, s)}
            options={[
              { value: "pagi", label: "Pagi", icon: ikonShift.pagi },
              { value: "sore", label: "Sore", icon: ikonShift.sore },
            ]}
          />
          <Space.Compact>
            <Button icon={<LeftOutlined />} aria-label="Hari sebelumnya"
              onClick={() => pindah(geserTanggal(tanggal, -1), shift)} />
            <DatePicker
              aria-label="Tanggal laporan" value={dayjs(tanggal)} format="dddd, D MMMM YYYY"
              allowClear={false} inputReadOnly style={{ width: 240 }}
              onChange={(d) => d && pindah(d.format("YYYY-MM-DD"), shift)}
            />
            <Button icon={<RightOutlined />} aria-label="Hari berikutnya"
              onClick={() => pindah(geserTanggal(tanggal, 1), shift)} />
          </Space.Compact>
          {tanggal !== hariIni && <Button onClick={() => pindah(hariIni, shift)}>Hari ini</Button>}
          <span className="status" role="status">
            {berubah ? (
              <Tag color="warning">Ada perubahan belum disimpan</Tag>
            ) : ada ? (
              <Tag color="success">Tersimpan</Tag>
            ) : (
              <Tag>Belum disimpan</Tag>
            )}
          </span>
        </div>

        <Row gutter={[16, 16]}>
          <Col xs={24} lg={15}>
            <div className="tumpuk">
              {lanjutan && !ada && (
                <Alert
                  type="info" showIcon
                  title={`Tugas diambil dari laporan ${lanjutan.shift} ${formatTanggal(lanjutan.tanggal)}`}
                  action={
                    <Button size="small" onClick={() => { setTugas([barisBaru()]); setLanjutan(null); }}>
                      Mulai dari kosong
                    </Button>
                  }
                />
              )}

              <Card
                title="Tugas"
                extra={
                  <Segmented<Tampilan>
                    aria-label="Tampilan tugas" value={tampilan} onChange={gantiTampilan}
                    options={[
                      { value: "daftar", label: "Daftar", icon: <UnorderedListOutlined /> },
                      { value: "kanban", label: "Kanban", icon: <ProjectOutlined /> },
                    ]}
                  />
                }
              >
                {tampilan === "kanban" ? (
                  <Kanban tugas={tugas} shift={shift} ubah={ubahTugas} buka={setDiubah} tambah={tambahDiKolom} />
                ) : (
                <>
                <ul className="tugas">
                  {tugas.map((t, i) => (
                    <li key={t.id}>
                      {isianSaran(t, "kategori", `Kategori tugas ${i + 1}`, "Kategori", 60)}
                      {isianSaran(t, "sub", `Subkategori tugas ${i + 1}`, "Subkategori", 60)}
                      <InputNumber
                        prefix="#" min={1} max={999} precision={0} value={t.hari}
                        title="Hari ke berapa tugas ini dikerjakan" aria-label={`Hari ke tugas ${i + 1}`}
                        onChange={(v) => v && ubahTugas(t.id, { hari: v })}
                      />
                      <Button
                        className="t-hapus" type="text" icon={<DeleteOutlined />}
                        aria-label={`Hapus tugas ${i + 1}`}
                        onClick={() => hapusTugas(t.id)}
                      />
                      {isianSaran(t, "deskripsi", `Deskripsi tugas ${i + 1}`, "Apa yang dikerjakan", 300)}
                      <div className="rentang lebar">
                        <Slider
                          range step={5} value={[t.dari, t.sampai]} tooltip={{ open: false }}
                          ariaLabelForHandle={[`Progres awal tugas ${i + 1}`, `Progres akhir tugas ${i + 1}`]}
                          onChange={([dari, sampai]) => ubahTugas(t.id, { dari, sampai })}
                        />
                        <output>{formatProgres(t, shift).slice(1, -1)}</output>
                      </div>
                    </li>
                  ))}
                </ul>
                <Button type="dashed" block icon={<PlusOutlined />} onClick={tambahTugas}>
                  Tambah tugas
                </Button>
                </>
                )}
              </Card>

              <Card title="Keterangan">
                <Form layout="vertical" component="div">
                  <Form.Item label="Kendala" htmlFor="kendala">
                    <Input.TextArea id="kendala" autoSize={{ minRows: 2 }} maxLength={4000}
                      value={isi.kendala} placeholder="Kosongkan kalau tidak ada"
                      onChange={(e) => ubahIsi({ kendala: e.target.value })} />
                  </Form.Item>
                  <Form.Item label="Link pendukung" htmlFor="link">
                    <Input.TextArea id="link" autoSize={{ minRows: 3 }} maxLength={4000}
                      value={isi.link} placeholder="Satu link per baris"
                      onChange={(e) => ubahIsi({ link: e.target.value })} />
                    {saranLink.length > 0 && (
                      <div className="saran">
                        <Typography.Text type="secondary">Pernah dipakai:</Typography.Text>
                        {saranLink.map((l) => (
                          <Button key={l} size="small"
                            onClick={() => ubahIsi({ link: [isi.link.trimEnd(), l].filter(Boolean).join("\n") })}>
                            <Typography.Text ellipsis style={{ fontSize: "inherit" }}>{l}</Typography.Text>
                          </Button>
                        ))}
                      </div>
                    )}
                  </Form.Item>
                  <Row gutter={16}>
                    <Col span={12}>
                      <Form.Item label="Bagian" htmlFor="bagian" style={{ marginBottom: 0 }}>
                        <Input id="bagian" maxLength={60} value={isi.bagian}
                          onChange={(e) => ubahIsi({ bagian: e.target.value })} />
                      </Form.Item>
                    </Col>
                    <Col span={12}>
                      <Form.Item label="Nama" htmlFor="nama" style={{ marginBottom: 0 }}>
                        <Input id="nama" maxLength={60} value={isi.nama}
                          onChange={(e) => ubahIsi({ nama: e.target.value })} />
                      </Form.Item>
                    </Col>
                  </Row>
                </Form>
              </Card>
            </div>
          </Col>

          <Col xs={24} lg={9}>
            <div className="tumpuk">
              <Card
                title="Pratinjau"
                extra={ada && (
                  <Button type="text" danger icon={<DeleteOutlined />} onClick={hapusLaporan}>
                    Hapus laporan
                  </Button>
                )}
              >
                <pre className="pratinjau" tabIndex={0} aria-label="Teks laporan">{teks}</pre>
                <Flex gap={8}>
                  <Button type="primary" icon={<CopyOutlined />} style={{ flex: 1 }} disabled={proses}
                    onClick={salin}>
                    Salin dan simpan
                  </Button>
                  <Button disabled={proses} onClick={() => simpanLaporan("Laporan disimpan")}>Simpan</Button>
                </Flex>
              </Card>

              <Card title="Riwayat" styles={{ body: { padding: 8 } }}>
                {riwayat.length === 0 ? (
                  <Empty image={<GambarKosong />}
                    description="Laporan yang disimpan akan muncul di sini" />
                ) : (
                  <Menu
                    className="riwayat" style={{ borderInlineEnd: 0 }}
                    selectedKeys={[`${tanggal}|${shift}`]}
                    onClick={({ key }) => {
                      const [t, s] = key.split("|");
                      pindah(t, s as Shift);
                    }}
                    items={riwayat.map((r) => ({
                      key: `${r.tanggal}|${r.shift}`,
                      icon: ikonShift[r.shift],
                      label: `${formatTanggal(r.tanggal)} ${r.shift}`,
                      extra: `${r.jumlah} tugas`,
                    }))}
                  />
                )}
              </Card>
            </div>
          </Col>
        </Row>
      </Layout.Content>

      <UbahTugas
        tugas={tugas.find((t) => t.id === diubah)} shift={shift}
        isianSaran={isianSaran} ubah={ubahTugas} hapus={hapusTugas} tutup={() => setDiubah(null)}
      />
    </Layout>
  );
}

/** Jendela untuk mengubah satu tugas dari tampilan Kanban. Perubahan langsung berlaku. */
function UbahTugas({ tugas: t, shift, isianSaran, ubah, hapus, tutup }: {
  tugas: Baris | undefined;
  shift: Shift;
  isianSaran: (
    t: Baris, kolom: "kategori" | "sub" | "deskripsi", label: string, hint: string, maks: number, id?: string,
  ) => React.ReactNode;
  ubah: (id: number, p: Partial<Tugas>) => void;
  hapus: (id: number) => void;
  tutup: () => void;
}) {
  return (
    <Modal
      open={Boolean(t)} title="Ubah tugas" onCancel={tutup} destroyOnHidden
      footer={t && (
        <Flex justify="space-between">
          <Button danger icon={<DeleteOutlined />} onClick={() => { hapus(t.id); tutup(); }}>
            Hapus tugas
          </Button>
          <Button type="primary" onClick={tutup}>Selesai</Button>
        </Flex>
      )}
    >
      {t && (
        <Form layout="vertical" component="div" className="ubah-tugas">
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Kategori" htmlFor="ubah-kategori">
                {isianSaran(t, "kategori", "Kategori", "NIS", 60, "ubah-kategori")}
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Subkategori" htmlFor="ubah-sub">
                {isianSaran(t, "sub", "Subkategori", "Convert", 60, "ubah-sub")}
              </Form.Item>
            </Col>
          </Row>
          <Form.Item label="Deskripsi" htmlFor="ubah-deskripsi">
            {isianSaran(t, "deskripsi", "Deskripsi", "Apa yang dikerjakan", 300, "ubah-deskripsi")}
          </Form.Item>
          <Row gutter={12} align="bottom">
            <Col span={8}>
              <Form.Item label="Hari ke" htmlFor="ubah-hari">
                <InputNumber id="ubah-hari" prefix="#" min={1} max={999} precision={0} value={t.hari}
                  style={{ width: "100%" }} onChange={(v) => v && ubah(t.id, { hari: v })} />
              </Form.Item>
            </Col>
            <Col span={16}>
              <Form.Item label={`Progres ${formatProgres(t, shift).slice(1, -1)}`}>
                <Slider
                  range step={5} value={[t.dari, t.sampai]} tooltip={{ open: false }}
                  ariaLabelForHandle={["Progres awal", "Progres akhir"]}
                  onChange={([dari, sampai]) => ubah(t.id, { dari, sampai })}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      )}
    </Modal>
  );
}
