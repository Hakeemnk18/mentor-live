import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import BookDemoLink from "./BookDemoLink";
import BrandMark from "./ui/BrandMark";
import CtaLink from "./ui/CtaLink";

const navItems = [
  { label: "Home", path: "/" },
  { label: "Blogs", path: "/blogs" },
  { label: "How it Works", path: "/#how-it-works" },
];

const UserNavbar: React.FC = () => {
  const [open, setOpen] = useState(false);
  const { pathname, hash } = useLocation();

  // NavLink can't tell "/" from "/#how-it-works", so work out the active item ourselves
  const isActive = (path: string) => {
    if (path === "/#how-it-works") return pathname === "/" && hash === "#how-it-works";
    if (path === "/") return pathname === "/" && hash !== "#how-it-works";
    return pathname === path || pathname.startsWith(path + "/");
  };

  return (
    <>
      <header className="sticky top-0 z-50 w-full bg-[rgba(247,245,252,0.88)] backdrop-blur-[14px] border-b border-ml-plum/8">
        <div className="max-w-[1200px] mx-auto px-5 h-[72px] flex items-center justify-between gap-3">
          <Link to="/" className="min-w-0 hover:opacity-90 transition-opacity" aria-label="Mentor Live home">
            <BrandMark className="h-auto max-w-[clamp(96px,calc(100vw-220px),172px)] sm:max-w-[190px]" />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-[30px] flex-shrink-0 whitespace-nowrap">
            {navItems.map((item) => {
              const active = isActive(item.path);
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={`relative py-1.5 text-[15px] transition-colors hover:text-ml-violet ${
                    active ? "font-extrabold text-ml-deep" : "font-semibold text-ml-muted"
                  }`}
                >
                  {item.label}
                  <span
                    aria-hidden="true"
                    className="absolute left-0 -bottom-0.5 h-[3px] rounded-[3px] bg-ml-coral transition-[width] duration-300"
                    style={{ width: active ? "100%" : "0%" }}
                  />
                </NavLink>
              );
            })}
            <div className="flex items-center gap-2.5">
              <BookDemoLink tone="outline" size="sm" />
              <CtaLink to="/book-tutor" size="sm">Book Tutor</CtaLink>
            </div>
          </nav>

          {/* Phones and tablets: the demo button stays in view, the rest is in the menu */}
          <div className="lg:hidden flex items-center gap-2 flex-shrink-0">
            <BookDemoLink size="sm" className="max-sm:h-[42px] max-sm:px-3.5 max-sm:text-[13px]" onClick={() => setOpen(false)} />
            <button
              type="button"
              className="w-[46px] h-[46px] rounded-[14px] bg-ml-lav text-ml-plum flex items-center justify-center cursor-pointer"
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Close menu" : "Open menu"}
              aria-expanded={open}
            >
              <svg className="w-[22px] h-[22px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
                <path d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile dropdown — floats over page content */}
        <div
          className={`lg:hidden absolute left-3 right-3 top-[78px] bg-white rounded-3xl p-3 shadow-[0_24px_48px_-12px_rgba(42,22,80,.35)] flex flex-col gap-1 origin-top transition-all duration-200 ${
            open ? "opacity-100 scale-100 visible pointer-events-auto" : "opacity-0 scale-95 invisible pointer-events-none"
          }`}
        >
          {navItems.map((item) => {
            const active = isActive(item.path);
            return (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setOpen(false)}
                className={`px-4 py-3.5 rounded-[14px] font-bold text-base ${
                  active ? "text-ml-deep bg-ml-lav" : "text-ml-muted"
                }`}
              >
                {item.label}
              </NavLink>
            );
          })}
          <div className="mt-1.5 grid grid-cols-2 gap-2">
            <CtaLink to="/book-tutor" className="px-3" onClick={() => setOpen(false)}>Book Tutor</CtaLink>
            <CtaLink to="/faculty-login" tone="outline" className="px-3" onClick={() => setOpen(false)}>Faculty Login</CtaLink>
          </div>
        </div>
      </header>

      {/* Backdrop — closes the mobile menu on outside tap */}
      <div
        className={`fixed inset-0 z-40 lg:hidden transition-opacity duration-200 ${
          open ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        onClick={() => setOpen(false)}
      />
    </>
  );
};

export default UserNavbar;
