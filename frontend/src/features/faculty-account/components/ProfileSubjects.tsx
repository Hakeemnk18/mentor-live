import type { MyFacultyProfile } from "../../../api/faculty.api";
import SubjectManager from "../../teaching/components/SubjectManager";
import { useSaveProfile } from "../hooks/useSaveProfile";
import {
  addSubjects,
  draftOf,
  removeSubject,
  setFee,
  setTimes,
  teachingSubjects,
  undoChanges,
} from "../utils/profile.data";
import ProfileCard from "./ProfileCard";

const COPY = {
  fee: "The admin approves it before students see the new fee.",
  times: "Only this subject changes. The admin approves it before students see the new times.",
  add: "Your current subjects stay the same.",
  addNext: ["You send it", "The admin checks it", "Students can book it"],
  addButton: "Send for approval",
  remove: "Students can book it until the admin approves. You can undo this while it is waiting.",
};

/** The tutor's subjects, fees and class times, each changed with its own button */
export default function ProfileSubjects({ profile }: { profile: MyFacultyProfile }) {
  const { save, saving } = useSaveProfile(profile);
  const draft = () => draftOf(profile);

  return (
    <ProfileCard title="My subjects">
      <SubjectManager
        subjects={teachingSubjects(profile)}
        saving={saving}
        copy={COPY}
        actions={{
          add: (added) => save({ draft: addSubjects(draft(), added) }),
          setFee: (id, price) => save({ draft: setFee(draft(), id, price) }),
          setTimes: (id, times) => save({ draft: setTimes(draft(), profile, id, times) }),
          remove: (id) => save({ draft: removeSubject(draft(), id) }),
          undo: (id) => save({ draft: undoChanges(draft(), profile, id) }),
        }}
      />
    </ProfileCard>
  );
}
