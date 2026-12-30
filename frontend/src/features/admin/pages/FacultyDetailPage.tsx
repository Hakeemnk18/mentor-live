import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import AdminPageContainer from "../../../shared/components/AdminPageContainer";
import {
  getFacultyById,
  addFacultyChapterSlots,
  setFacultyChapterSlotAvailability,
  updateFaculty,
} from "../../../api/faculty.api";
import { getClasses } from "../../../api/class.api";
import { getSyllabus } from "../../../api/syllabus.api";
import FacultyModal from "../components/FacultyModal";
import AdminSubjects from "../components/AdminSubjects";
import ClassTimesCard from "../components/class-times/ClassTimesCard";
import type { FacultySubmitPayload } from "../components/FacultyModal";
import PoolBookingModal from "../components/PoolBookingModal";
import { AdminAsyncMultiSelect, AdminButton, AdminBadge } from "../components/ui";
import type { AsyncOption } from "../components/ui";
import { CHAPTER_SEARCH_LIMIT, searchChapters } from "../components/chapterSearch";
import { handleApiError } from "../../../shared/utils/handle.api.error";
import { getYoutubeId } from "../../../shared/utils/youtube.utils";
import type { ChapterSlot, FacultyData } from "../../../shared/types/faculty.types";
import type { PoolBooking } from "../../../shared/types/booking.types";
/* ================================================================== */
/* HELPERS                                                              */
/* ================================================================== */

// const timeStringToISOSlot = (time: string): string => {
//   const [h, m] = time.split(":").map(Number);
//   const d = new Date();
//   d.setHours(h, m, 0, 0);
//   const localIsoDate = new Date(d.getTime() - d.getTimezoneOffset() * 60000);
//   return localIsoDate.toISOString();
// };

/* ================================================================== */
/* COMPONENT                                                            */
/* ================================================================== */

export default function FacultyDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  /* ---------- State ---------- */
  const [faculty, setFaculty] = useState<FacultyData | null>(null);
  const [loading, setLoading] = useState(true);

  // Edit basic info modal
  const [editOpen, setEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [syllabusList, setSyllabusList] = useState<{ _id: string; name: string }[]>([]);
  const [classesList, setClassesList] = useState<{ _id: string; name: string }[]>([]);

  // Chapter slot add
  const [chapterPicks, setChapterPicks] = useState<AsyncOption[]>([]);
  const [chapterWorking, setChapterWorking] = useState(false);

  // Pool booking modal
  const [selectedPoolBooking, setSelectedPoolBooking] = useState<PoolBooking | null>(null);

  /* ---------- Fetch faculty data ---------- */
  const fetchFaculty = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      const data = await getFacultyById(id);
      setFaculty(data);
    } catch (err) {
      handleApiError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchFaculty();
  }, [fetchFaculty]);

  /* Fetch syllabuses and classes for edit modal & chapter add */
  useEffect(() => {
    Promise.all([
      getSyllabus({ page: 1, limit: 100 }),
      getClasses({ page: 1, limit: 100 }),
    ])
      .then(([s, c]) => {
        setSyllabusList(s.rows);
        setClassesList(c.rows);
      })
      .catch(handleApiError);
  }, []);


  /* ================================================================ */
  /* CHAPTER SLOT ACTIONS                                               */
  /* ================================================================ */

  const handleAddChapterSlot = async () => {
    if (chapterPicks.length === 0 || !id) return;
    try {
      setChapterWorking(true);
      await addFacultyChapterSlots(id, chapterPicks.map((c) => c.value));
      toast.success(chapterPicks.length === 1 ? "Chapter added" : `${chapterPicks.length} chapters added`);
      setChapterPicks([]);
      await fetchFaculty();
    } catch (err) {
      handleApiError(err);
    } finally {
      setChapterWorking(false);
    }
  };

  const handleToggleChapterSlot = async (cs: ChapterSlot) => {
    if (!id) return;
    const slotId = typeof cs.chapter === "string" ? cs.chapter : cs.chapter.id;
    try {
      setChapterWorking(true);
      await setFacultyChapterSlotAvailability(id, slotId, !cs.isAvailable);
      toast.success(cs.isAvailable ? "Chapter blocked" : "Chapter unblocked");
      await fetchFaculty();
    } catch (err) {
      handleApiError(err);
    } finally {
      setChapterWorking(false);
    }
  };

  /* ================================================================ */
  /* RENDER                                                             */
  /* ================================================================ */

  if (loading && !faculty) {
    const pulse = "animate-pulse bg-gray-200 rounded";
    return (
      <AdminPageContainer>
        {/* Header skeleton */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div className="flex items-center gap-4">
            <div className={`${pulse} w-12 h-5`} />
            <div>
              <div className={`${pulse} h-7 w-40 mb-1.5`} />
              <div className={`${pulse} h-4 w-24`} />
            </div>
          </div>
          <div className={`${pulse} h-6 w-16 rounded-full`} />
        </div>

        {/* Basic Info skeleton */}
        <section className="bg-white rounded-2xl border border-[#E4DDF2] shadow-[0_12px_32px_-22px_rgba(42,22,80,0.35)] overflow-hidden mb-6">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFE9FA] bg-[#FAF8FE]">
            <div className={`${pulse} h-5 w-36`} />
            <div className={`${pulse} h-9 w-20 rounded-lg`} />
          </div>
          <div className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
              <div className={`${pulse} w-20 h-20 sm:w-28 sm:h-28 rounded-xl flex-shrink-0`} />
              <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i}>
                    <div className={`${pulse} h-3 w-16 mb-2`} />
                    <div className={`${pulse} h-4 w-32`} />
                  </div>
                ))}
                <div className="sm:col-span-2">
                  <div className={`${pulse} h-3 w-20 mb-2`} />
                  <div className={`${pulse} h-4 w-full max-w-md`} />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Time Slots skeleton */}
        <section className="bg-white rounded-2xl border border-[#E4DDF2] shadow-[0_12px_32px_-22px_rgba(42,22,80,0.35)] overflow-hidden mb-6">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFE9FA] bg-[#FAF8FE]">
            <div className={`${pulse} h-5 w-28`} />
          </div>
          <div className="p-4 sm:p-6 space-y-3">
            <div className="flex flex-wrap gap-3 mb-2">
              <div className={`${pulse} h-10 w-full sm:w-40 rounded-lg`} />
              <div className={`${pulse} h-10 w-28 rounded-lg`} />
            </div>
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between px-4 py-3 rounded-xl border border-[#EFE9FA]">
                <div className="flex items-center gap-4">
                  <div className={`${pulse} h-5 w-14`} />
                  <div className={`${pulse} h-5 w-16 rounded`} />
                </div>
                <div className={`${pulse} h-8 w-16 rounded-lg`} />
              </div>
            ))}
          </div>
        </section>

        {/* Chapter Slots skeleton */}
        <section className="bg-white rounded-2xl border border-[#E4DDF2] shadow-[0_12px_32px_-22px_rgba(42,22,80,0.35)] overflow-hidden mb-8">
          <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFE9FA] bg-[#FAF8FE]">
            <div className={`${pulse} h-5 w-32`} />
          </div>
          <div className="p-4 sm:p-6 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 mb-2">
              {[1, 2, 3].map((i) => (
                <div key={i}>
                  <div className={`${pulse} h-3 w-14 mb-1.5`} />
                  <div className={`${pulse} h-10 w-full rounded-lg`} />
                </div>
              ))}
              <div className="flex items-end">
                <div className={`${pulse} h-10 w-28 rounded-lg`} />
              </div>
            </div>
            {[1, 2].map((i) => (
              <div key={i} className="flex items-center justify-between px-4 py-3 rounded-xl border border-[#EFE9FA]">
                <div className="flex items-center gap-4">
                  <div className={`${pulse} h-5 w-28`} />
                  <div className={`${pulse} h-5 w-16 rounded`} />
                </div>
                <div className={`${pulse} h-8 w-16 rounded-lg`} />
              </div>
            ))}
          </div>
        </section>
      </AdminPageContainer>
    );
  }

  if (!faculty) {
    return (
      <AdminPageContainer>
        <div className="py-20 text-center">
          <p className="text-gray-500 text-lg">Faculty not found</p>
          <button
            onClick={() => navigate("/admin/faculty")}
            className="mt-4 text-sm text-[#6D35D9] hover:underline cursor-pointer"
          >
             Back to Faculty List
          </button>
        </div>
      </AdminPageContainer>
    );
  }

  return (
    <AdminPageContainer>
      {/* â"€â"€ HEADER â"€â"€ */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <button
            onClick={() => navigate("/admin/faculty")}
            className="flex items-center gap-1 text-sm font-semibold text-[#655B7E] hover:text-[#6D35D9] transition-colors cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-[-0.02em] text-[#2A1650]">{faculty.name}</h1>
            <p className="text-sm text-gray-500 mt-0.5">Faculty Details</p>
          </div>
        </div>
        <span
          className={`self-start sm:self-auto px-3 py-1 rounded-full text-xs font-medium ${
            faculty.isDeleted
              ? "bg-red-100 text-red-600"
              : "bg-green-100 text-green-600"
          }`}
        >
          {faculty.isDeleted ? "Inactive" : "Active"}
        </span>
      </div>

      {/* â"€â"€ BASIC INFO CARD â"€â"€ */}
      <section className="bg-white rounded-2xl border border-[#E4DDF2] shadow-[0_12px_32px_-22px_rgba(42,22,80,0.35)] overflow-hidden mb-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFE9FA] bg-[#FAF8FE]">
          <h2 className="text-base font-semibold text-[#2A1650]">Basic Information</h2>
          <button
            onClick={() => setEditOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#6D35D9] rounded-full hover:bg-[#5B2BC0] transition-colors shadow-sm cursor-pointer"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
            </svg>
            Edit
          </button>
        </div>

        <div className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6">
            {/* Image */}
            <img
              src={typeof faculty.image === "object" ? faculty.image.url : faculty.image}
              alt={faculty.name}
              className="w-28 sm:w-40 aspect-[7/5] h-auto self-start rounded-xl object-cover border border-[#E4DDF2] shadow-sm flex-shrink-0"
            />

            {/* Details */}
            <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-3 sm:gap-y-4">
              <InfoItem label="Name" value={faculty.name} />
              <InfoItem label="Qualifications" value={faculty.qualifications.join(", ")} />
              <InfoItem label="Email" value={faculty.contactEmail || "—"} />
              <InfoItem label="Phone" value={faculty.contactPhone ? `+${faculty.contactPhone.replace(/^\+/, "")}` : "—"} />
              <div className="sm:col-span-2">
                <InfoItem label="Description" value={faculty.description} />
              </div>
            </div>
          </div>

          {/* Demo Class Preview */}
          {faculty.demoClass && (() => {
            const videoId = getYoutubeId(faculty.demoClass);
            return (
              <div className="mt-5 pt-5 border-t border-[#EFE9FA]">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">
                  Demo Class
                </p>
                {videoId ? (
                  <a
                    href={faculty.demoClass}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group relative inline-block rounded-xl overflow-hidden border border-[#E4DDF2] shadow-sm hover:shadow-md transition-shadow"
                  >
                    <img
                      src={`https://img.youtube.com/vi/${videoId}/mqdefault.jpg`}
                      alt="Demo class thumbnail"
                      className="w-64 h-36 object-cover"
                    />
                    {/* Play button overlay */}
                    <div className="absolute inset-0 flex items-center justify-center bg-black/20 group-hover:bg-black/30 transition-colors">
                      <div className="w-12 h-12 rounded-full bg-[#6D35D9] flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                        <svg className="w-5 h-5 text-white ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                          <path d="M8 5v14l11-7z" />
                        </svg>
                      </div>
                    </div>
                  </a>
                ) : (
                  <a
                    href={faculty.demoClass}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm text-[#6D35D9] hover:underline"
                  >
                    {faculty.demoClass}
                  </a>
                )}
              </div>
            );
          })()}

          <div className="mt-6 pt-5 border-t border-[#EFE9FA]">
            <p className="text-xs font-medium text-gray-500 uppercase tracking-wider mb-3">Subjects &amp; fees</p>
            <AdminSubjects faculty={faculty} onChanged={fetchFaculty} />
          </div>
        </div>
      </section>

      <ClassTimesCard faculty={faculty} onChanged={fetchFaculty} onViewPool={setSelectedPoolBooking} />

      {/* â"€â"€ CHAPTER SLOTS CARD â"€â"€ */}
      <section className="bg-white rounded-2xl border border-[#E4DDF2] shadow-[0_12px_32px_-22px_rgba(42,22,80,0.35)] overflow-hidden mb-8">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EFE9FA] bg-[#FAF8FE]">
          <h2 className="text-base font-semibold text-[#2A1650]">
            Chapter-wise classes
            <span className="ml-2 text-xs font-normal text-gray-400">
              ({faculty.chapterSlots.length} total)
            </span>
          </h2>
        </div>

        <div className="p-4 sm:p-6">
          {/* Add chapters: one search across every syllabus & class, pick several, add in one go */}
          <div className="flex flex-col sm:flex-row gap-3 sm:items-start mb-5">
            <div className="flex-1 min-w-0">
              <label className="block text-xs font-medium text-gray-500 mb-1">Search chapters</label>
              <AdminAsyncMultiSelect
                label="Chapters"
                placeholder="Search by chapter name, e.g. motion"
                searchPlaceholder="Type a chapter name…"
                selected={chapterPicks}
                onChange={setChapterPicks}
                loadOptions={searchChapters}
                pageSize={CHAPTER_SEARCH_LIMIT}
                disabledValues={faculty.chapterSlots.map((cs) => (typeof cs.chapter === "object" ? cs.chapter.id : cs.chapter))}
                disabledHint="Added"
                emptyText="No chapters match"
              />
            </div>
            <AdminButton
              onClick={handleAddChapterSlot}
              disabled={chapterPicks.length === 0}
              loading={chapterWorking}
              className="sm:mt-[21px] shrink-0"
            >
              {chapterWorking
                ? "Adding…"
                : chapterPicks.length > 1
                ? `+ Add ${chapterPicks.length} chapters`
                : "+ Add chapter"}
            </AdminButton>
          </div>

          {/* Chapter slot list */}
          {faculty.chapterSlots.length === 0 ? (
            <p className="text-sm text-gray-400 text-center py-6">No chapter-wise classes added yet</p>
          ) : (
            <div className="space-y-2">
              {faculty.chapterSlots.map((cs) => {
                const chapterName =
                  typeof cs.chapter === "object" ? cs.chapter.name : cs.chapter;
                const chapterKey =
                  typeof cs.chapter === "object" ? cs.chapter.id : cs.chapter;

                return (
                  <div
                    key={chapterKey}
                    className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-4 px-3 sm:px-4 py-3 rounded-xl border transition-colors ${
                      cs.isAvailable
                        ? "bg-white border-[#E4DDF2] hover:border-[#CBB9F0]"
                        : "bg-[#FAF8FE] border-[#EFE9FA] opacity-70"
                    }`}
                  >
                    <div className="flex flex-wrap items-center gap-2 sm:gap-4">
                      <span className="text-sm font-medium text-gray-800">{chapterName}</span>
                      <AdminBadge tone={cs.isAvailable ? "success" : "danger"}>{cs.isAvailable ? "Available" : "Blocked"}</AdminBadge>
                      {cs.pool?.length > 0 && (
                        <span className="text-xs text-gray-400">
                          {cs.pool.length} booked
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {cs.pool?.length > 0 && (
                        <button
                          onClick={() => {
                            const chapterObj =
                              typeof cs.chapter === "object"
                                ? cs.chapter
                                : { id: cs.chapter, name: cs.chapter };
                            setSelectedPoolBooking({
                              faculty: { id: faculty.id, name: faculty.name },
                              mode: "chapter",
                              class: faculty.subjectOffering[0]?.class ?? { id: "", name: "" },
                              syllabus: faculty.subjectOffering[0]?.syllabus ?? { id: "", name: "" },
                              chapter: chapterObj,
                              totalStudents: cs.pool.length,
                              hasPendingContact: false,
                              createdAt: "",
                            });
                          }}
                          className="h-8 px-3.5 text-xs font-semibold rounded-full text-[#6D35D9] bg-[#F4F1FA] hover:bg-[#EDE6FB] border border-[#E4DDF2] cursor-pointer transition-colors"
                        >
                          View Pool
                        </button>
                      )}

                    <button
                      onClick={() => handleToggleChapterSlot(cs)}
                      disabled={chapterWorking || (cs.isAvailable && cs.pool?.length > 0)}
                      title={
                        cs.isAvailable && cs.pool?.length > 0
                          ? "Cannot block has active bookings"
                          : ""
                      }
                      className={`h-8 px-3.5 text-xs font-semibold rounded-full border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                        cs.isAvailable
                          ? "text-[#C8372D] bg-white border-[#FFCBC4] hover:bg-[#FFE3DF]"
                          : "text-[#1E7A4B] bg-white border-[#C3EAD3] hover:bg-[#DDF3E6]"
                      }`}
                    >
                      {cs.isAvailable ? "Block" : "Unblock"}
                    </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* â"€â"€ EDIT BASIC INFO MODAL â"€â"€ */}
      {editOpen && (
        <FacultyModal
          open={editOpen}
          mode="edit"
          facultyId={faculty.id}
          initialData={faculty}
          syllabuses={syllabusList}
          classes={classesList}
          saving={editSaving}
          onClose={() => setEditOpen(false)}
          onSubmit={async (payload: FacultySubmitPayload) => {
            try {
              setEditSaving(true);
              await updateFaculty(faculty.id, {
                name: payload.name,
                qualifications: payload.qualifications,
                description: payload.description,
                demoClass: payload.demoClass,
                isFeatured: payload.isFeatured,
                subjects: payload.subjects,
                ...(payload.image ? { image: payload.image } : {}),
                ...(payload.subjectSlots?.length ? { subjectSlots: payload.subjectSlots } : {}),
              });
              toast.success("Faculty updated");
              setEditOpen(false);
              fetchFaculty();
            } catch (err: unknown) {
              handleApiError(err);
              throw err;
            } finally {
              setEditSaving(false);
            }
          }}
        />
      )}

      {/* â"€â"€ POOL BOOKING MODAL â"€â"€ */}
      <PoolBookingModal
        booking={selectedPoolBooking}
        onClose={() => {
          setSelectedPoolBooking(null);
          fetchFaculty();
        }}
        onConfirmed={() => {
          setSelectedPoolBooking(null);
          fetchFaculty();
        }}
      />
    </AdminPageContainer>
  );
}

/* ================================================================== */
/* SMALL HELPER COMPONENT                                               */
/* ================================================================== */

function InfoItem({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-1">
        {label}
      </p>
      <div className="text-sm text-gray-800">{value || ""}</div>
    </div>
  );
}
