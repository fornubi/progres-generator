"use client";

import { Alert, App, Button, Card, Form, Input, Layout, Typography } from "antd";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { buatKodePemulihan, gantiSandi, simpanProfil } from "../actions";
import { Kepala, type Pemilik } from "../kepala";

const GAGAL_JARINGAN = "Permintaan gagal dikirim. Periksa koneksi, lalu coba lagi.";

type IsianProfil = { nama: string; bagian: string };

export function Akun({ user, profil }: { user: Pemilik; profil: IsianProfil }) {
  return (
    <Layout className="halaman">
      <Kepala user={user} aktif="akun" />
      <Layout.Content className="isi">
        <Typography.Title level={1} style={{ fontSize: 20, margin: "0 0 16px" }}>Profil dan akun</Typography.Title>
        <div className="tumpuk">
          <Profil awal={profil} />
          <div className="kolom2">
            <KodePemulihan punyaKode={user.punyaKode} />
            <GantiSandi username={user.username} />
          </div>
        </div>
      </Layout.Content>
    </Layout>
  );
}

function Profil({ awal }: { awal: IsianProfil }) {
  const { message } = App.useApp();
  const router = useRouter();
  const [proses, mulai] = useTransition();

  function simpan({ nama, bagian }: IsianProfil) {
    mulai(async () => {
      try {
        const hasil = await simpanProfil(nama, bagian);
        if (!hasil.ok) return void message.error(hasil.error, 6);
        message.success("Profil disimpan");
        router.refresh();
      } catch {
        message.error(GAGAL_JARINGAN, 6);
      }
    });
  }

  return (
    <Card title="Profil">
      <Typography.Paragraph>
        Nama dan bagian ini otomatis terisi di setiap laporan baru. Laporan yang sudah disimpan tidak berubah.
      </Typography.Paragraph>
      <Form name="profil" layout="vertical" requiredMark={false} initialValues={awal}
        onFinish={simpan} disabled={proses}>
        <div className="kolom2 isian">
          <Form.Item name="nama" label="Nama" rules={[{ required: true, whitespace: true }]}>
            <Input autoComplete="name" maxLength={60} />
          </Form.Item>
          <Form.Item name="bagian" label="Bagian" rules={[{ required: true, whitespace: true }]}>
            <Input maxLength={60} />
          </Form.Item>
        </div>
        <Button type="primary" htmlType="submit" loading={proses}>Simpan profil</Button>
      </Form>
    </Card>
  );
}

function KodePemulihan({ punyaKode }: { punyaKode: boolean }) {
  const { message } = App.useApp();
  const router = useRouter();
  const [form] = Form.useForm<{ sandi: string }>();
  const [kode, setKode] = useState<string | null>(null);
  const [proses, mulai] = useTransition();

  function buat({ sandi }: { sandi: string }) {
    mulai(async () => {
      try {
        const hasil = await buatKodePemulihan(sandi);
        if (!hasil.ok) return void message.error(hasil.error, 6);
        setKode(hasil.kode);
        form.resetFields();
        router.refresh();
      } catch {
        message.error(GAGAL_JARINGAN, 6);
      }
    });
  }

  return (
    <Card title="Kode pemulihan">
      <Typography.Paragraph>
        Kode ini dipakai untuk mengatur ulang kata sandi kalau Anda lupa.{" "}
        {punyaKode
          ? "Akun ini sudah punya kode. Membuat kode baru membatalkan kode lama."
          : "Akun ini belum punya kode."}
      </Typography.Paragraph>
      {kode && (
        <Alert
          type="success" style={{ marginBottom: 16 }}
          title="Simpan kode ini sekarang. Kode tidak akan ditampilkan lagi."
          description={
            <Typography.Text strong copyable={{ tooltips: false }} style={{ fontSize: 16 }}>
              {kode}
            </Typography.Text>
          }
        />
      )}
      <Form form={form} name="kode" layout="vertical" requiredMark={false} onFinish={buat} disabled={proses}>
        <Form.Item name="sandi" label="Kata sandi saat ini" rules={[{ required: true }]}>
          <Input.Password autoComplete="current-password" maxLength={200} />
        </Form.Item>
        <Button type={punyaKode ? "default" : "primary"} htmlType="submit" loading={proses}>
          {punyaKode ? "Buat kode baru" : "Buat kode"}
        </Button>
      </Form>
    </Card>
  );
}

type IsianSandi = { lama: string; baru: string; ulang: string };

function GantiSandi({ username }: { username: string }) {
  const { message } = App.useApp();
  const [form] = Form.useForm<IsianSandi>();
  const [proses, mulai] = useTransition();

  function ganti({ lama, baru }: IsianSandi) {
    mulai(async () => {
      try {
        const hasil = await gantiSandi(lama, baru);
        if (!hasil.ok) return void message.error(hasil.error, 6);
        form.resetFields();
        message.success("Kata sandi diganti. Perangkat lain sudah dikeluarkan.");
      } catch {
        message.error(GAGAL_JARINGAN, 6);
      }
    });
  }

  return (
    <Card title="Ganti kata sandi">
      <Form form={form} name="ganti" layout="vertical" requiredMark={false} onFinish={ganti} disabled={proses}>
        <input hidden readOnly autoComplete="username" value={username} />
        <Form.Item name="lama" label="Kata sandi saat ini" rules={[{ required: true }]}>
          <Input.Password autoComplete="current-password" maxLength={200} />
        </Form.Item>
        <Form.Item name="baru" label="Kata sandi baru" extra="Minimal 8 karakter"
          rules={[{ required: true }, { min: 8 }]}>
          <Input.Password autoComplete="new-password" maxLength={200} />
        </Form.Item>
        <Form.Item name="ulang" label="Ulangi kata sandi baru" dependencies={["baru"]}
          rules={[
            { required: true },
            ({ getFieldValue }) => ({
              validator: (_, v) =>
                !v || v === getFieldValue("baru")
                  ? Promise.resolve()
                  : Promise.reject(new Error("Kata sandi tidak sama")),
            }),
          ]}>
          <Input.Password autoComplete="new-password" maxLength={200} />
        </Form.Item>
        <Button type="primary" htmlType="submit" loading={proses}>Ganti kata sandi</Button>
      </Form>
    </Card>
  );
}
