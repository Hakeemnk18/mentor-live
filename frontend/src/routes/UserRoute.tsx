import { lazy } from "react";
import LandingPage from "../features/user/pages/LandingPage";

// The home page stays eager (first paint); every other public page is split into its own chunk.
const BookTutorPage = lazy(() => import("../features/user/pages/BookTutorPage"));
const BookDemoPage = lazy(() => import("../features/user/pages/BookDemoPage"));
const FacultyListingPage = lazy(() => import("../features/user/pages/FacultyListingPage"));
const ChapterListingPage = lazy(() => import("../features/user/pages/ChapterListingPage"));
const ChapterFacultyPage = lazy(() => import("../features/user/pages/ChapterFacultyPage"));
const FacultyDetailsPage = lazy(() => import("../features/user/pages/FacultyDetailsPage"));
const BlogsPage = lazy(() => import("../features/user/pages/BlogsPage"));
const BlogDetailsPage = lazy(() => import("../features/user/pages/BlogDetailsPage"));
const JoinPoolPage = lazy(() => import("../features/user/pages/JoinPoolPage"));
const PrivacyPolicyPage = lazy(() => import("../features/user/pages/PrivacyPolicyPage"));
const TermsOfServicePage = lazy(() => import("../features/user/pages/TermsOfServicePage"));
const JoinAsFacultyPage = lazy(() => import("../features/faculty-form/pages/JoinAsFacultyPage"));
const FacultyLoginPage = lazy(() => import("../features/faculty-account/pages/FacultyLoginPage"));
const SetPasswordPage = lazy(() => import("../features/faculty-account/pages/SetPasswordPage"));
const ManageProfilePage = lazy(() => import("../features/faculty-account/pages/ManageProfilePage"));

const userRoutes = [
  {
    path: "/",
    element: <LandingPage />,
  },
  {
    path: "/book-tutor",
    element: <BookTutorPage />,
  },
  {
    path: "/book-demo",
    element: <BookDemoPage />,
  },
  {
    path: "/faculty",
    element: <FacultyListingPage />,
  },
  {
    path: "/chapters",
    element: <ChapterListingPage />,
  },
  {
    path: "/chapter-faculty",
    element: <ChapterFacultyPage />,
  },
  {
    path: "/faculty-details",
    element: <FacultyDetailsPage />,
  },
  {
    // Tutor details: the id is in the path, the class/syllabus/subject context in the query string
    path: "/faculty/:id",
    element: <FacultyDetailsPage />,
  },
  {
    // Old link shape, kept so existing links and in-app navigation keep working
    path: "/faculty-details",
    element: <FacultyDetailsPage />,
  },
  {
    path: "/blogs",
    element: <BlogsPage />,
  },
  {
    path: "/blogs/:id",
    element: <BlogDetailsPage />,
  },
  {
    // "invite a friend" links for pool classes
    path: "/join/:slotId",
    element: <JoinPoolPage />,
  },
  {
    path: "/privacy-policy",
    element: <PrivacyPolicyPage />,
  },
  {
    path: "/terms-of-service",
    element: <TermsOfServicePage />,
  },
  {
    path: "/join-as-faculty",
    element: <JoinAsFacultyPage />,
  },
  {
    path: "/faculty-login",
    element: <FacultyLoginPage />,
  },
  {
    path: "/set-password/:token",
    element: <SetPasswordPage />,
  },
  {
    path: "/manage-profile",
    element: <ManageProfilePage />,
  },
];

export default userRoutes;

