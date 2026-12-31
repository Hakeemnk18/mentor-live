import { Link } from "react-router-dom";

const TONES = {
  /** main action */
  coral: "bg-ml-coral text-ml-deep hover:text-ml-deep shadow-[0_12px_28px_-12px_rgba(255,107,94,.9)]",
  /** second action on purple / dark backgrounds */
  white: "bg-white text-ml-deep hover:text-ml-deep",
  /** second action on light backgrounds */
  outline: "bg-white text-ml-deep border-2 border-ml-deep hover:bg-ml-deep hover:text-white",
  /** quiet action on purple / dark backgrounds */
  ghost: "bg-transparent text-white border-2 border-white/35 hover:bg-white/10 hover:text-white",
} as const;

const SIZES = {
  sm: "h-11 px-5 text-[15px] gap-2",
  md: "h-[52px] px-6 text-[15px] gap-2",
  lg: "h-[52px] sm:h-14 px-5 sm:px-7 text-[15px] sm:text-[17px] gap-2 sm:gap-2.5",
} as const;

export type CtaLinkProps = {
  to: string;
  children: React.ReactNode;
  tone?: keyof typeof TONES;
  size?: keyof typeof SIZES;
  className?: string;
  onClick?: () => void;
};

/** Rounded call-to-action link used across the public pages. */
const CtaLink: React.FC<CtaLinkProps> = ({ to, children, tone = "coral", size = "md", className = "", onClick }) => (
  <Link
    to={to}
    onClick={onClick}
    className={`inline-flex items-center justify-center rounded-full font-extrabold whitespace-nowrap transition hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ml-coral motion-reduce:transition-none ${TONES[tone]} ${SIZES[size]} ${className}`}
  >
    {children}
  </Link>
);

export default CtaLink;
