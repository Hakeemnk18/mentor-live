import AdminNavbar from "../../features/admin/components/Navbar";
import { Suspense } from "react";
import { Outlet, useLocation } from "react-router-dom";


const AdminLayout = () => {
    const location = useLocation();

    const hideNavbarRoutes = [
    "/admin/login",
    "/admin/signup",
    "/admin/forgot-password",
  ];
  const hideNavbar = hideNavbarRoutes.includes(location.pathname);
  return (
    <div className="min-h-dvh flex flex-col">
      { !hideNavbar && <AdminNavbar />}
      
      {/* Admin must never show up in search results */}
      <meta name="robots" content="noindex, nofollow" />

      <main className="flex-1 px-4 py-4 md:px-6 md:py-6">
        {/* Admin pages are loaded on demand (see AdminRoute) */}
        <Suspense
          fallback={
            <div className="flex justify-center py-16" role="status" aria-label="Loading">
              <span className="h-8 w-8 rounded-full border-[3px] border-[#E4DDF2] border-t-[#6D35D9] animate-spin" />
            </div>
          }
        >
          <Outlet />
        </Suspense>
      </main>

    </div>
  );
};

export default AdminLayout;
