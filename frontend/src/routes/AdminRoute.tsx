import { lazy } from "react"
import { Navigate } from "react-router-dom"
import AdminBootstrap from "../features/admin/components/AdminBootstrap"

// Admin pages load on demand, so site visitors never download admin code.
const LeadsPage = lazy(() => import("../features/admin/pages/LeadsPage"))
const ChapterPage = lazy(() => import("../features/admin/pages/ChapterTable"))
const ClassPage = lazy(() => import("../features/admin/pages/ClassTable"))
const FacultyPage = lazy(() => import("../features/admin/pages/FacultyTable"))
const FacultyDetailPage = lazy(() => import("../features/admin/pages/FacultyDetailPage"))
const FacultyRequestsPage = lazy(() => import("../features/admin/pages/FacultyRequestsPage"))
const SubjectPage = lazy(() => import("../features/admin/pages/SubjectTable"))
const SyllabusPage = lazy(() => import("../features/admin/pages/SyllabusTable"))
const BookingsPage = lazy(() => import("../features/admin/pages/BookingsPage"))
const TestimonialsPage = lazy(() => import("../features/admin/pages/TestimonialsPage"))
const BlogsPage = lazy(() => import("../features/admin/pages/BlogsPage"))
const BannersPage = lazy(() => import("../features/admin/pages/BannersPage"))
const StudentsPage = lazy(() => import("../features/admin/pages/StudentsPage"))
const UsersPage = lazy(() => import("../features/admin/pages/UsersPage"))
const AdminDashboard = lazy(() => import("../features/admin/pages/AdminDashboard"))
const SettingsPage = lazy(() => import("../features/admin/pages/SettingsPage"))
const LoginPage = lazy(() => import("../features/auth/pages/LoginPage"))


const adminRoutes = [
    {
        // "/admin" → login when logged out, dashboard when logged in
        // (salesPerson is redirected to bookings by AdminBootstrap)
        index: true,
        element: (
            <AdminBootstrap>
                <Navigate to="/admin/dashboard" replace />
            </AdminBootstrap>
        )
    },
   {
        path:"login",
        element:(
            
         <LoginPage role="admin" />
            
        )
    },

    {
        path:"dashboard",
        element:(
        <AdminBootstrap>
            <AdminDashboard/>
        </AdminBootstrap>
         
            
        )
    },
    {
        path:"faculty",
        element:(
        <AdminBootstrap>
            <FacultyPage/>
        </AdminBootstrap>
         
            
        )
    },
    {
        path:"faculty-requests",
        element:(
        <AdminBootstrap>
            <FacultyRequestsPage/>
        </AdminBootstrap>
        )
    },
    {
        path:"faculty/:id",
        element:(
        <AdminBootstrap>
            <FacultyDetailPage/>
        </AdminBootstrap>
        )
    },
     {
        path:"class",
        element:(
        <AdminBootstrap>
            <ClassPage/>
        </AdminBootstrap>
         
            
        )
    },
    {
        path:"syllabus",
        element:(
        <AdminBootstrap>
            <SyllabusPage/>
        </AdminBootstrap>
         
            
        )
    },
    {
        path:"subjects",
        element:(
        <AdminBootstrap>
            <SubjectPage/>
        </AdminBootstrap>
         
            
        )
    },
    {
        path:"chapters",
        element:(
        <AdminBootstrap>
            <ChapterPage/>
        </AdminBootstrap>
         
            
        )
    },
    {
        path: "bookings",
        element: (
            <AdminBootstrap>
                <BookingsPage />
            </AdminBootstrap>
        )
    },
    {
        path: "testimonials",
        element: (
            <AdminBootstrap>
                <TestimonialsPage />
            </AdminBootstrap>
        )
    },
    {
        path: "blogs",
        element: (
            <AdminBootstrap>
                <BlogsPage />
            </AdminBootstrap>
        )
    },
    {
        path: "banners",
        element: (
            <AdminBootstrap>
                <BannersPage />
            </AdminBootstrap>
        )
    },
    {
        path: "students",
        element: (
            <AdminBootstrap>
                <StudentsPage />
            </AdminBootstrap>
        )
    },
    {
        path: "users",
        element: (
            <AdminBootstrap>
                <UsersPage />
            </AdminBootstrap>
        )
    },
    {
        path: "leads",
        element: (
            <AdminBootstrap>
                <LeadsPage />
            </AdminBootstrap>
        )
    },
    {
        path: "settings",
        element: (
            <AdminBootstrap>
                <SettingsPage />
            </AdminBootstrap>
        )
    },
]
export default adminRoutes