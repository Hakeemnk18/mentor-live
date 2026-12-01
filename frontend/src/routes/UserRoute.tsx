import LandingPage from "../features/user/pages/LandingPage";
import BookTutorPage from "../features/user/pages/BookTutorPage";
import FacultyListingPage from "../features/user/pages/FacultyListingPage";
import ChapterListingPage from "../features/user/pages/ChapterListingPage";
import ChapterFacultyPage from "../features/user/pages/ChapterFacultyPage";
import FacultyDetailsPage from "../features/user/pages/FacultyDetailsPage";
import BlogsPage from "../features/user/pages/BlogsPage";
import BlogDetailsPage from "../features/user/pages/BlogDetailsPage";
import JoinPoolPage from "../features/user/pages/JoinPoolPage";
import PrivacyPolicyPage from "../features/user/pages/PrivacyPolicyPage";
import TermsOfServicePage from "../features/user/pages/TermsOfServicePage";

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
];

export default userRoutes;

