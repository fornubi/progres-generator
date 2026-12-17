"use client";

import { BulbFilled, BulbOutlined } from "@ant-design/icons";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import { App, Button, ConfigProvider } from "antd";
import idID from "antd/locale/id_ID";
import dayjs from "dayjs";
import "dayjs/locale/id";
import { createContext, useContext, useEffect, useState } from "react";
import useLobeTheme from "./lobeTheme";

dayjs.locale("id");

type Tema = "terang" | "gelap";

const KonteksTema = createContext<{ tema: Tema; ganti: (t: Tema) => void }>({
  tema: "terang",
  ganti: () => {},
});

/** `tema` berasal dari cookie. Null berarti kunjungan pertama, jadi ikut pengaturan perangkat. */
export function Providers({ tema: awal, children }: { tema: Tema | null; children: React.ReactNode }) {
  const [tema, setTema] = useState<Tema>(awal ?? "terang");
  const configProps = useLobeTheme(tema === "gelap");

  function ganti(t: Tema) {
    setTema(t);
    document.documentElement.dataset.tema = t;
    document.cookie = `tema=${t}; path=/; max-age=31536000; samesite=lax`;
  }

  useEffect(() => {
    if (!awal && window.matchMedia("(prefers-color-scheme: dark)").matches) ganti("gelap");
  }, [awal]);

  return (
    <AntdRegistry>
      <ConfigProvider {...configProps} locale={idID}>
        <KonteksTema value={{ tema, ganti }}>
          <App>{children}</App>
        </KonteksTema>
      </ConfigProvider>
    </AntdRegistry>
  );
}

export function TombolTema() {
  const { tema, ganti } = useContext(KonteksTema);
  const gelap = tema === "gelap";
  const label = gelap ? "Pakai mode terang" : "Pakai mode gelap";
  return (
    <Button className="tema" type="text" aria-label={label} title={label}
      icon={gelap ? <BulbFilled /> : <BulbOutlined />}
      onClick={() => ganti(gelap ? "terang" : "gelap")} />
  );
}
