import { useState } from "react";
import type { MyFacultyProfile } from "../../../api/faculty.api";
import { uploadToCloudinary } from "../../../shared/utils/cloudinary";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import { getYoutubeId } from "../../../shared/utils/youtube.utils";
import FacultyImageField from "../../admin/components/FacultyImageField";
import { AdminButton, AdminField, AdminModal, adminInputCls } from "../../admin/components/ui";
import { descriptionProblem, qualificationsProblem, splitQualifications } from "../../faculty-form/utils/faculty.rules";
import { useSaveProfile } from "../hooks/useSaveProfile";

type Errors = { qualifications?: string; description?: string; demoClass?: string; image?: string };

/** About, qualifications, photo and demo class. These go live at once. */
export default function EditDetailsModal({ profile, onClose }: { profile: MyFacultyProfile; onClose: () => void }) {
  const { save, saving } = useSaveProfile(profile);
  const [qualifications, setQualifications] = useState(() => profile.qualifications.join(", "));
  const [description, setDescription] = useState(profile.description);
  const [demoClass, setDemoClass] = useState(profile.demoClass);
  const [photo, setPhoto] = useState<{ file: File; url: string } | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [uploading, setUploading] = useState(false);
  const busy = saving || uploading;

  const submit = async () => {
    const list = splitQualifications(qualifications);
    const link = demoClass.trim();
    const found: Errors = {
      qualifications: qualificationsProblem(list) ?? undefined,
      description: descriptionProblem(description) ?? undefined,
      demoClass: link && !getYoutubeId(link) ? "Enter a YouTube video link" : undefined,
    };
    setErrors(found);
    if (Object.values(found).some(Boolean)) return;

    let image;
    try {
      setUploading(true);
      if (photo) image = await uploadToCloudinary({ file: photo.file });
    } catch (err) {
      handleApiError(err);
      return;
    } finally {
      setUploading(false);
    }
    const ok = await save({
      details: { qualifications: list, description: description.trim(), demoClass: link, image },
    });
    if (ok) onClose();
  };

  return (
    <AdminModal
      open
      size="lg"
      title="Edit my details"
      description="These show on the website as soon as you save."
      closeOnBackdrop={false}
      closeOnEsc={false}
      onClose={() => !busy && onClose()}
      footer={
        <>
          <AdminButton variant="outline" onClick={onClose} disabled={busy}>
            Cancel
          </AdminButton>
          <AdminButton onClick={submit} loading={busy}>
            Save
          </AdminButton>
        </>
      }
    >
      <div className="space-y-4">
        <AdminField label="Degrees & certificates" required hint="Separate each one with a comma" error={errors.qualifications}>
          <input
            value={qualifications}
            maxLength={300}
            onChange={(e) => setQualifications(e.target.value)}
            className={adminInputCls(!!errors.qualifications)}
          />
        </AdminField>
        <AdminField label="About you" required hint={`${description.trim().length}/500, at least 10 characters`} error={errors.description}>
          <textarea
            value={description}
            rows={4}
            maxLength={500}
            onChange={(e) => setDescription(e.target.value)}
            className={adminInputCls(!!errors.description)}
          />
        </AdminField>
        <AdminField label="Demo class video" hint="YouTube link, optional" error={errors.demoClass}>
          <input
            value={demoClass}
            placeholder="https://www.youtube.com/watch?v=…"
            onChange={(e) => setDemoClass(e.target.value)}
            className={adminInputCls(!!errors.demoClass)}
          />
        </AdminField>
        <FacultyImageField
          value={photo?.url ?? profile.image?.url ?? null}
          name={profile.name}
          error={errors.image}
          onChange={(file, url) => { setPhoto({ file, url }); setErrors((e) => ({ ...e, image: undefined })); }}
          onError={(image) => setErrors((e) => ({ ...e, image }))}
        />
      </div>
    </AdminModal>
  );
}
