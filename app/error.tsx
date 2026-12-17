"use client";

import { Button, Result } from "antd";

export default function ErrorPage() {
  return (
    <main className="auth">
      <Result
        status="error"
        title="Halaman gagal dimuat"
        subTitle="Biasanya karena database tidak merespons. Periksa DATABASE_URL, lalu muat ulang."
        extra={<Button type="primary" onClick={() => window.location.reload()}>Muat ulang</Button>}
      />
    </main>
  );
}
