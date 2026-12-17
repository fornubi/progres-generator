"use client";

import { Alert, Button, Card, Form, Input, Result, Typography } from "antd";
import Link from "next/link";
import { startTransition, useActionState } from "react";
import type { Shift } from "@/lib/report";
import { daftar, masuk, resetSandi } from "./actions";
import { Langit } from "./ilustrasi";
import { TombolTema } from "./providers";

export type ModeAuth = "masuk" | "daftar" | "reset";

const AKSI = { masuk, daftar, reset: resetSandi };
const JUDUL = { masuk: "Masuk", daftar: "Buat akun", reset: "Reset kata sandi" };

type Isian = { username: string; kode?: string; nama?: string; bagian?: string; password: string };

export function AuthForm({ mode, dbSiap, shift }: {
  mode: ModeAuth;
  dbSiap: boolean;
  shift: Shift;
}) {
  const baru = mode === "daftar";
  const sandiBaru = mode !== "masuk";
  const [state, kirim, proses] = useActionState(AKSI[mode], null);

  if (!dbSiap)
    return (
      <Result
        status="warning"
        title="Database belum tersambung"
        subTitle="Isi variabel DATABASE_URL dengan connection string dari Neon, lalu deploy ulang atau jalankan ulang server."
      />
    );

  function selesai(isian: Isian) {
    const form = new FormData();
    for (const [k, v] of Object.entries(isian)) form.set(k, v ?? "");
    startTransition(() => kirim(form));
  }

  return (
    <>
      <TombolTema />
      <Card cover={<Langit shift={shift} />}>
        <Typography.Title level={1} style={{ fontSize: 24, marginTop: 0 }}>
          {JUDUL[mode]}
        </Typography.Title>
        {mode === "reset" && (
          <Typography.Paragraph type="secondary">
            Pakai kode pemulihan yang Anda simpan dari halaman Akun. Kode hanya berlaku sekali.
          </Typography.Paragraph>
        )}
        <Form layout="vertical" requiredMark={false} onFinish={selesai} disabled={proses}>
          <Form.Item name="username" label="Username" rules={[{ required: true }]}>
            <Input autoComplete="username" autoCapitalize="none" maxLength={30} />
          </Form.Item>
          {baru && (
            <>
              <Form.Item name="nama" label="Nama di laporan" rules={[{ required: true, whitespace: true }]}>
                <Input autoComplete="name" maxLength={60} placeholder="Triee" />
              </Form.Item>
              <Form.Item name="bagian" label="Bagian" rules={[{ required: true, whitespace: true }]}>
                <Input maxLength={60} placeholder="DEV/OPR" />
              </Form.Item>
            </>
          )}
          {mode === "reset" && (
            <Form.Item name="kode" label="Kode pemulihan" rules={[{ required: true }]}>
              <Input autoComplete="off" maxLength={40} placeholder="XXXXX-XXXXX-XXXXX-XXXXX" />
            </Form.Item>
          )}
          <Form.Item name="password" label={mode === "reset" ? "Kata sandi baru" : "Kata sandi"}
            extra={sandiBaru ? "Minimal 8 karakter" : undefined}
            rules={[{ required: true }, ...(sandiBaru ? [{ min: 8 }] : [])]}>
            <Input.Password maxLength={200} autoComplete={sandiBaru ? "new-password" : "current-password"} />
          </Form.Item>
          {state && !proses && (
            <Alert type="error" showIcon title={state.error} style={{ marginBottom: 16 }} />
          )}
          <Button type="primary" htmlType="submit" block loading={proses}>
            {JUDUL[mode]}
          </Button>
        </Form>
        <Typography.Paragraph type="secondary" style={{ margin: "16px 0 0" }}>
          {mode === "masuk" ? (
            <span className="tautan-auth">
              <Link href="/daftar">Buat akun</Link>
              <Link href="/reset">Lupa kata sandi?</Link>
            </span>
          ) : (
            <>
              {baru ? "Sudah punya akun? " : "Ingat kata sandinya? "}
              <Link href="/masuk">Masuk</Link>
            </>
          )}
        </Typography.Paragraph>
      </Card>
    </>
  );
}
