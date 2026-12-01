import LegalLayout, { LegalList, type LegalSection } from "../components/legal/LegalLayout";

/* Approved by the client. Change the text only after a new approval. */
const EFFECTIVE_DATE = "1 December 2026";

const sections: LegalSection[] = [
  {
    id: "about",
    title: "About Mentor Live",
    body: (
      <p className="m-0">
        Mentor Live offers live online classes with verified faculty, either one-on-one or in small groups called
        "pools".
      </p>
    ),
  },
  {
    id: "students-under-18",
    title: "Students under 18",
    body: (
      <p className="m-0">
        If the student is under 18, a parent or guardian should make the booking or give their consent, and is
        responsible for the student's use of our service.
      </p>
    ),
  },
  {
    id: "booking",
    title: "Booking a class",
    body: (
      <LegalList
        items={[
          <>Booking on the website is a <b>request</b>. Your class is confirmed only after our team contacts you by phone call or WhatsApp.</>,
          "Please give correct details, especially your phone number, so we can reach you.",
          <><b>Pool classes</b> have up to 5 students and start once enough students have joined.</>,
          "Class times depend on faculty availability and may sometimes need to be changed. We will always inform you.",
        ]}
      />
    ),
  },
  {
    id: "fees",
    title: "Fees and payment",
    body: (
      <p className="m-0">
        The website is used only to request a class. Fees, payment and any refunds are arranged directly with the
        Mentor Live team after your booking is confirmed.
      </p>
    ),
  },
  {
    id: "conduct",
    title: "Class conduct",
    body: (
      <LegalList
        items={[
          "Please be respectful to faculty and other students, and join classes on time.",
          "Do not record, copy or share classes or class materials without permission.",
        ]}
      />
    ),
  },
  {
    id: "our-content",
    title: "Our content",
    body: (
      <p className="m-0">
        The Mentor Live website, name, logo, mascot and learning materials belong to Mentor Live or our faculty, and
        may not be copied or reused without permission.
      </p>
    ),
  },
  {
    id: "responsibility",
    title: "Limitation of responsibility",
    body: (
      <p className="m-0">
        We work hard to provide a reliable service, but we are not responsible for problems on the student's side,
        such as internet connection or device issues, that affect a class.
      </p>
    ),
  },
  {
    id: "misuse",
    title: "Misuse",
    body: (
      <p className="m-0">
        We may refuse or cancel bookings if the service is misused, for example through false details, repeated fake
        bookings or disrespectful behaviour.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to these terms",
    body: (
      <p className="m-0">
        We may update these terms from time to time. The latest version will always be available on our website.
      </p>
    ),
  },
];

const TermsOfServicePage: React.FC = () => (
  <LegalLayout
    title="Terms of Service"
    intro="By using the Mentor Live website or booking a class, you agree to these terms. Please read them carefully."
    effectiveDate={EFFECTIVE_DATE}
    summary={[
      "Booking on the website is a request. Our team confirms it by phone call or WhatsApp.",
      "Fees, payment and refunds are arranged directly with our team after confirmation.",
      "Pool classes have up to 5 students.",
      "For students under 18, a parent or guardian should book or give consent.",
    ]}
    sections={sections}
    other={{ to: "/privacy-policy", label: "Privacy Policy" }}
  />
);

export default TermsOfServicePage;
