"use client";

import { DownOutlined, UserOutlined } from "@ant-design/icons";
import { Alert, Button, Dropdown, Layout } from "antd";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { keluar } from "./actions";
import { Logo } from "./ilustrasi";
import { TombolTema } from "./providers";

export type Pemilik = { username: string; punyaKode: boolean };

const MENU = [
  { key: "dashboard", href: "/dashboard", label: "Dashboard" },
  { key: "laporan", href: "/", label: "Laporan" },
  { key: "kanban", href: "/?tampilan=kanban", label: "Kanban" },
] as const;

type Halaman = (typeof MENU)[number]["key"] | "akun";

/**
 * Navigasi atas. `tinggalkan` dipakai halaman yang perlu konfirmasi sebelum ditinggal.
 * `navigasi` menangani menu tertentu di halaman itu sendiri, tanpa pindah halaman.
 */
export function Kepala({ user, aktif, tinggalkan = (aksi) => aksi(), navigasi = {} }: {
  user: Pemilik;
  aktif: Halaman;
  tinggalkan?: (aksi: () => void) => void;
  navigasi?: Partial<Record<Halaman, () => void>>;
}) {
  const router = useRouter();
  const [, mulai] = useTransition();
  const buka = (href: string) => tinggalkan(() => mulai(() => router.push(href)));

  return (
    <>
      <Layout.Header>
        <nav aria-label="Menu utama">
          <a className="logo" href="/dashboard" aria-label="Laporan progres, ke dashboard"
            onClick={(e) => {
              if (e.ctrlKey || e.metaKey || e.shiftKey) return;
              e.preventDefault();
              buka("/dashboard");
            }}>
            <Logo />
          </a>
          {MENU.map((m) => (
            <Button key={m.key} type="text" href={m.href}
              className={m.key === aktif ? "nav-aktif" : undefined}
              aria-current={m.key === aktif ? "page" : undefined}
              onClick={(e) => {
                if (e.ctrlKey || e.metaKey || e.shiftKey) return;
                e.preventDefault();
                if (m.key === aktif) return;
                const sendiri = navigasi[m.key];
                if (sendiri) sendiri();
                else buka(m.href);
              }}>
              {m.label}
            </Button>
          ))}
        </nav>
        <div className="kanan">
          <TombolTema />
          <Dropdown
            trigger={["click"]}
            menu={{
              items: [
                { key: "akun", label: "Profil dan akun" },
                { key: "keluar", label: "Keluar" },
              ],
              onClick: ({ key }) =>
                key === "akun" ? buka("/akun") : tinggalkan(() => mulai(() => keluar())),
            }}
          >
            <Button type="text" icon={<UserOutlined />} aria-label={`Menu akun ${user.username}`}>
              <span className="nama-user">{user.username}</span>
              <DownOutlined style={{ fontSize: 10 }} />
            </Button>
          </Dropdown>
        </div>
      </Layout.Header>
      {!user.punyaKode && aktif !== "akun" && (
        <div className="pita">
          <Alert
            type="warning" showIcon
            title="Buat kode pemulihan supaya kata sandi bisa direset kalau lupa."
            action={<Button size="small" onClick={() => buka("/akun")}>Buat kode</Button>}
          />
        </div>
      )}
    </>
  );
}
