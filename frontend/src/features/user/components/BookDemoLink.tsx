import CtaLink, { type CtaLinkProps } from "./ui/CtaLink";
import { buildBookDemoPath, type DemoContext } from "../../../shared/utils/demoLink";

type Props = Omit<CtaLinkProps, "to" | "children"> & {
  /** Choices already known on this page, filled in on the form */
  context?: DemoContext;
  children?: React.ReactNode;
};

/** "Book a Demo" button. Use this everywhere so every demo link goes to the same form. */
const BookDemoLink: React.FC<Props> = ({ context, children = "Book a Demo", ...cta }) => (
  <CtaLink to={buildBookDemoPath(context)} {...cta}>
    {children}
  </CtaLink>
);

export default BookDemoLink;
