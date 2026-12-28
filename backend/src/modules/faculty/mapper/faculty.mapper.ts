import { Faculty } from "../entities/faculty.entity.js";
import { draftCompletionPercent } from "../utils/draft.completion.js";
import type {
  FacultyDetailsViewForUser,
  FacultyRequestView,
  FacultyView,
  FeaturedFacultyView,
} from "../types/faculty.type.js";

export class FacultyMapper {
  static toDomain(facultyModelData: any): Faculty | null {
    if (!facultyModelData) {
      return null;
    }

    const idString =
      facultyModelData._id?.toString() || facultyModelData.id?.toString();

    if (!idString) {
      console.error("Faculty data from DB is missing an ID:", facultyModelData);
      return null;
    }

    return new Faculty({
      id: idString,
      name: facultyModelData.name,
      qualifications: facultyModelData.qualifications ?? [],
      description: facultyModelData.description,
      demoClass: facultyModelData.demoClass,
      image: {
        url: facultyModelData.image.url,
        publicId: facultyModelData.image.publicId,
      },
      subjectOffering: (facultyModelData.subjectOffering ?? []).map(
        (so: any) => ({
          variantId: so.variantId?.toString() ?? so.variantId,
          price: so.price,
        }),
      ),

      chapterSlots: (facultyModelData.chapterSlots ?? []).map((slot: any) => ({
        id: slot._id?.toString(),
        chapterId: slot.chapter?.toString(),
        isAvailable: slot.isAvailable,
        pool: (slot.pool ?? []).map((u: any) => u.toString()),
        poolLimit: slot.poolLimit,
        poolCycle: slot.poolCycle ?? 1,
      })),

      isDeleted: facultyModelData.isDeleted,
      isFeatured: facultyModelData.isFeatured ?? false,
      status: facultyModelData.status ?? "approved",
      submittedAt: facultyModelData.submittedAt ?? null,
      reviewedAt: facultyModelData.reviewedAt ?? null,
      reviewedBy: facultyModelData.reviewedBy ? facultyModelData.reviewedBy.toString() : null,
      rejectionReason: facultyModelData.rejectionReason ?? null,
      contactEmail: facultyModelData.contactEmail ?? null,
      contactPhone: facultyModelData.contactPhone ?? null,
      previousRequestId: facultyModelData.previousRequestId ? facultyModelData.previousRequestId.toString() : null,
      pendingFees: facultyModelData.pendingFees?.prices?.length
        ? {
            prices: facultyModelData.pendingFees.prices.map((p: any) => ({
              variantId: p.variantId?.toString() ?? p.variantId,
              price: p.price,
            })),
            submittedAt: facultyModelData.pendingFees.submittedAt,
          }
        : null,
      feeChangeRejectionReason: facultyModelData.feeChangeRejectionReason ?? null,
    });
  }

  static toPersistence(facultyEntity: Faculty): any {
    return {
      name: facultyEntity.name,
      qualifications: facultyEntity.qualifications,
      description: facultyEntity.description,
      demoClass: facultyEntity.demoClass,
      image: {
        url: facultyEntity.image.url,
        publicId: facultyEntity.image.publicId,
      },
      subjectOffering: facultyEntity.subjectOffering.map((so) => ({
        variantId: so.variantId,
        price: so.price,
      })),
      chapterSlots: facultyEntity.chapterSlots.map((slot) => ({
        chapter: slot.chapterId,
        isAvailable: slot.isAvailable,
        pool: slot.pool,
        poolLimit: slot.poolLimit,
        poolCycle: slot.poolCycle,
      })),
      isDeleted: facultyEntity.isDeleted,
      isFeatured: facultyEntity.isFeatured,
      status: facultyEntity.status,
      submittedAt: facultyEntity.submittedAt,
      reviewedAt: facultyEntity.reviewedAt,
      reviewedBy: facultyEntity.reviewedBy,
      rejectionReason: facultyEntity.rejectionReason,
      contactEmail: facultyEntity.contactEmail,
      contactPhone: facultyEntity.contactPhone,
      previousRequestId: facultyEntity.previousRequestId,
      pendingFees: facultyEntity.pendingFees
        ? {
            prices: facultyEntity.pendingFees.prices.map((p) => ({ variantId: p.variantId, price: p.price })),
            submittedAt: facultyEntity.pendingFees.submittedAt,
          }
        : null,
      feeChangeRejectionReason: facultyEntity.feeChangeRejectionReason,
    };
  }

  /** Admin "Faculty requests" row. Contact details are for admin only. */
  static toRequestView(raw: any): FacultyRequestView {
    return {
      id: raw._id?.toString() ?? raw.id,
      name: raw.name,
      qualifications: raw.qualifications ?? [],
      description: raw.description ?? "",
      image: raw.image,
      status: raw.status ?? "approved",
      contactEmail: raw.contactEmail ?? null,
      contactPhone: raw.contactPhone ?? null,
      submittedAt: raw.submittedAt ?? null,
      reviewedAt: raw.reviewedAt ?? null,
      rejectionReason: raw.rejectionReason ?? null,
      draftStep: raw.draftStep ?? 0,
      // a draft is measured from its saved form; a pending or rejected request already has a full profile
      completion:
        raw.status === "draft"
          ? draftCompletionPercent({
              ...raw.draftData,
              contactPhone: raw.contactPhone,
              contactEmail: raw.contactEmail,
            })
          : 100,
    };
  }

  static toView(raw: any): FacultyView {
    return {
      id: raw._id?.toString() ?? null,
      name: raw.name,
      qualifications: raw.qualifications ?? [],
      description: raw.description,
      demoClass: raw.demoClass,
      image: raw.image,
      isDeleted: raw.isDeleted ?? false,
      isFeatured: raw.isFeatured ?? false,
    };
  }

  static toFeaturedView(raw: any): FeaturedFacultyView {
    return {
      id: raw._id?.toString() ?? raw.id,
      name: raw.name,
      qualifications: raw.qualifications ?? [],
      description: raw.description,
      image: {
        url: raw.image?.url ?? "",
        publicId: raw.image?.publicId ?? "",
      },
    };
  }

  static toFacultyUserView(doc: any) {
    const price =
      typeof doc.price === "number"
        ? doc.price
        : doc.subjectOffering?.length > 0
          ? Math.min(...doc.subjectOffering.map((s: any) => s.price))
          : 0;

    return {
      id: doc._id.toString(),
      name: doc.name,
      qualifications: doc.qualifications,
      description: doc.description,
      price,
      image: doc.image.url,
    };
  }

  static toFacultyWithSlotToUserView(doc: any): FacultyDetailsViewForUser {
    const price =
      typeof doc.price === "number"
        ? doc.price
        : doc.subjectOffering?.length > 0
          ? doc.subjectOffering[0].price
          : 0;

    return {
      id: doc._id.toString(),
      name: doc.name,
      qualifications: doc.qualifications,
      description: doc.description,
      demoClass: doc.demoClass,
      image: doc.image.url,
      price,
      slot: {
        id: doc.slot._id?.toString() ?? doc.slot.id,
        isAvailable: doc.slot.isAvailable,
        day: doc.slot.day,
        time: doc.slot.time,
        pool: (doc.slot.pool ?? []).map((u: any) => ({ id: u.toString() })),
        poolLimit: doc.slot.poolLimit,
      },
    };
  }
}
