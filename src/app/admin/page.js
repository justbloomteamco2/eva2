import Navbar from "../../components/Navbar";
import AdminWorkspace from "../../components/AdminWorkspace";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin — Bardapure Productions®",
  description: "Manage Bardapure Productions events, leads, community reviews, and site settings.",
  robots: { index: false, follow: false }
};

export default function AdminPage() {
  const supabaseConfigured = Boolean(
    process.env.SUPABASE_URL
    && (process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY)
    && (process.env.SUPABASE_SECRET_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY)
  );

  return (
    <>
      <Navbar />
      <main id="top">
        <AdminWorkspace supabaseConfigured={supabaseConfigured} />
      </main>
    </>
  );
}
