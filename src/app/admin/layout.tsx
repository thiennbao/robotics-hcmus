import Sidebar from "@/components/layouts/sidebar";
import { deleteToken, verifyToken } from "@/lib/token";
import { redirect } from "next/navigation";

export default async function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const decode = await verifyToken();
  const isRoot = decode.payload.role === "ROOT";

  const logout = async () => {
    "use server";

    deleteToken();
    redirect("/auth");
  };
  return (
    <main className="flex flex-col bg-gray-900 lg:flex-row">
      <Sidebar isRoot={isRoot} logout={logout} />
      <div className="admin-content px-4 pb-8 pt-4 md:px-12 md:pb-10 lg:py-10 min-h-screen overflow-hidden flex-grow">
        {children}
      </div>
    </main>
  );
}
