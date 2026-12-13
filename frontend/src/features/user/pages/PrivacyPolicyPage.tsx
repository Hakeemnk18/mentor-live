import LegalLayout, { LegalList, type LegalSection } from "../components/legal/LegalLayout";
import { useBusinessInfo } from "../../../shared/utils/useBusinessInfo";

/** "info@… or +91 …", from Admin → Settings */
const ContactDetails = () => {
  const { email, phone } = useBusinessInfo();
  return (
    <>
      <b>{email}</b> or <b className="whitespace-nowrap">{phone}</b>
    </>
  );
};

/* Approved by the client. Change the text only after a new approval. */
const EFFECTIVE_DATE = "1 December 2026";

const sections: LegalSection[] = [
  {
    id: "information-we-collect",
    title: "Information we collect",
    body: (
      <LegalList
        items={[
          <><b>When you book a class:</b> student name, phone number, city or town, school, class, syllabus, and the subject, faculty, time and type of class you choose.</>,
          <><b>When you send an enquiry:</b> name, phone number, email address (optional), your message and what you are looking for.</>,
          <><b>Basic technical information</b> such as your IP address and device type, used only to keep the website secure and to prevent spam or misuse.</>,
        ]}
      />
    ),
  },
  {
    id: "how-we-use-it",
    title: "How we use your information",
    body: (
      <>
        <LegalList
          items={[
            "To arrange and confirm your class and match you with the right faculty.",
            "To contact you by phone call or WhatsApp about your booking or enquiry.",
            "To answer your questions and improve our service.",
            "To protect our website from spam and misuse.",
          ]}
        />
        <p className="m-0 mt-1 rounded-2xl bg-ml-lav/60 px-4 py-3 font-bold text-ml-ink">
          We do not sell or rent your personal information to anyone.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children",
    body: (
      <p className="m-0">
        Most of our students are under 18. A parent or guardian should make the booking, or give their consent before
        a student books. Parents and guardians can contact us at any time to see, correct or delete their child's
        information.
      </p>
    ),
  },
  {
    id: "who-we-share-with",
    title: "Who we share your information with",
    body: (
      <LegalList
        items={[
          <><b>The faculty</b> assigned to your class, only the details they need to teach you.</>,
          <><b>Trusted service providers</b> who help us run our website, store data securely and send messages (for example, WhatsApp booking messages).</>,
          <><b>Authorities</b>, only when the law requires it.</>,
        ]}
      />
    ),
  },
  {
    id: "calls-and-whatsapp",
    title: "Calls and WhatsApp messages",
    body: (
      <p className="m-0">
        By booking a class or sending an enquiry, you agree that our team may contact you on the phone number you
        provide. If you no longer wish to be contacted, just tell us and we will stop.
      </p>
    ),
  },
  {
    id: "cookies",
    title: "Cookies",
    body: <p className="m-0">Our website does not use advertising or tracking cookies.</p>,
  },
  {
    id: "keeping-it-safe",
    title: "Keeping your information safe",
    body: (
      <p className="m-0">
        Your information is stored securely, and only authorised Mentor Live team members can access it.
      </p>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights",
    body: (
      <p className="m-0">
        You can ask us to see the information we hold about you, correct it, or delete it. You can also withdraw your
        consent to be contacted at any time. To do this, contact us at <ContactDetails />.
      </p>
    ),
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: (
      <p className="m-0">
        We may update this policy from time to time. The latest version will always be available on our website, with
        the date it was last updated.
      </p>
    ),
  },
];

const PrivacyPolicyPage: React.FC = () => (
  <LegalLayout
    title="Privacy Policy"
    intro="Mentor Live helps students book live online classes with verified faculty. This policy explains what information we collect on our website, how we use it, and the choices you have."
    effectiveDate={EFFECTIVE_DATE}
    summary={[
      "We use your details to arrange your class and match you with the right faculty.",
      "We contact you by phone call or WhatsApp about your booking.",
      "We do not sell or rent your personal information to anyone.",
      "You can ask us to see, correct or delete your information at any time.",
    ]}
    sections={sections}
    other={{ to: "/terms-of-service", label: "Terms of Service" }}
  />
);

export default PrivacyPolicyPage;
