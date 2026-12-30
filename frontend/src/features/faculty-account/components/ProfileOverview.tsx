import type { ReactNode } from "react";
import type { MyFacultyProfile } from "../../../api/faculty.api";
import { getYoutubeId } from "../../../shared/utils/youtube.utils";
import ProfileCard from "./ProfileCard";

/** Photo, name, qualifications, about, contact details and demo class */
export default function ProfileOverview({ profile }: { profile: MyFacultyProfile }) {
  return (
    <ProfileCard title="Basic information">
      <div className="flex flex-col sm:flex-row gap-5">
        {profile.image && (
          <img
            src={profile.image.url}
            alt={profile.name}
            className="w-full sm:w-52 aspect-[7/5] rounded-xl object-cover border border-[#E4DDF2] shrink-0 self-start"
          />
        )}
        <div className="min-w-0 space-y-3">
          <p className="text-lg font-semibold text-[#2A1650]">{profile.name}</p>
          <div className="flex flex-wrap gap-1.5">
            {profile.qualifications.map((q) => (
              <span key={q} className="px-2.5 py-1 rounded-full bg-[#F4F1FA] text-xs font-semibold text-[#6D35D9]">
                {q}
              </span>
            ))}
          </div>
          <p className="text-sm text-gray-700 whitespace-pre-line">{profile.description}</p>
        </div>
      </div>

      <dl className="mt-6 pt-5 border-t border-[#EFE9FA] grid gap-4 sm:grid-cols-2">
        <Detail label="Email">{profile.contactEmail ?? "Not added"}</Detail>
        <Detail label="Mobile number">{profile.contactPhone ?? "Not added"}</Detail>
      </dl>
      <p className="mt-2 text-xs text-gray-400">
        Only you and the Mentor Live team can see these. To change them or your name, please contact us.
      </p>

      <div className="mt-6 pt-5 border-t border-[#EFE9FA]">
        <p className="text-xs font-medium uppercase tracking-wider text-gray-500 mb-2">Demo class</p>
        <DemoClass url={profile.demoClass} />
      </div>
    </ProfileCard>
  );
}

function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs font-medium uppercase tracking-wider text-gray-500">{label}</dt>
      <dd className="mt-1 text-sm text-[#2A1650] break-words">{children}</dd>
    </div>
  );
}

function DemoClass({ url }: { url: string }) {
  if (!url) return <p className="text-sm text-gray-400">No demo video yet. You can add a YouTube link from Edit details.</p>;

  const videoId = getYoutubeId(url);
  if (!videoId) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer" className="text-sm text-[#6D35D9] hover:underline break-all">
        {url}
      </a>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block rounded-xl overflow-hidden border border-[#E4DDF2] hover:shadow-md transition-shadow"
    >
      <img
        src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`}
        alt="Watch your demo class"
        className="w-64 max-w-full aspect-video object-cover"
      />
    </a>
  );
}
