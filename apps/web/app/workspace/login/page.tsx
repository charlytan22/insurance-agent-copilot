import Link from "next/link";
import { login } from "../actions";
import { Zone } from "../fields";
export default async function Login({searchParams}: {searchParams: Promise<Record<string,string>>}) {
  const params = await searchParams;
  const configured = !!(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
  return <section className="panel crm-card"><h1>Masuk ke workspace</h1>
    {configured ? <form action={login}><Zone/>
      <label>Email<input type="email" name="email" autoComplete="username" required/></label>
      <label>Kata sandi<input name="password" type="password" autoComplete="current-password" required/></label>
      {params.failed && <p role="alert">Gagal masuk. Periksa email dan kata sandi.</p>}
      {params.expired && <p>Sesi berakhir. Silakan masuk kembali.</p>}
      <button>Masuk</button></form> : <p>Hubungkan Supabase untuk masuk dengan akun agen. Petunjuk tersedia di README.</p>}
    <Link href="/">Buka demo sintetis</Link></section>;
}
