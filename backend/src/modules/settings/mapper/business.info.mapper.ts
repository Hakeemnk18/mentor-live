import { BusinessInfo } from "../entities/business.info.entity.js";

export class BusinessInfoMapper {
  static toDomain(doc: any): BusinessInfo | null {
    if (!doc) return null;

    return new BusinessInfo({
      businessName: doc.businessName,
      phone: doc.phone,
      whatsappNumber: doc.whatsappNumber,
      email: doc.email,
      address: doc.address ?? null,
    });
  }

  static toPersistence(entity: BusinessInfo): Record<string, unknown> {
    return {
      businessName: entity.businessName,
      phone: entity.phone,
      whatsappNumber: entity.whatsappNumber,
      email: entity.email,
      address: entity.address,
    };
  }
}
