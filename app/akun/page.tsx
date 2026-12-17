import { redirect } from "next/navigation";
import { userAktif } from "@/lib/auth";
import { Akun } from "./akun";

export default async function Page() {
  const user = await userAktif();
  if (!user) redirect("/masuk");
  return (
    <Akun
      user={{ username: user.username, punyaKode: user.punyaKode }}
      profil={{ nama: user.nama, bagian: user.bagian }}
    />
  );
}
