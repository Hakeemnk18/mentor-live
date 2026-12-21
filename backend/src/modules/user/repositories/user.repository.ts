import { HttpStatusCode } from "../../../core/constants/http.status.codes.js";
import { ResponseMessages } from "../../../core/constants/response.message.js";
import { CustomError } from "../../../core/errors/custom.error.js";
import type { IGetAllDocDB } from "../../../core/shared/interfaces/get.all.doc.interface.js";
import { User } from "../entities/user.entity.js";
import { UserModel } from "../infrastructure/user.schema.js";
import { UserMapper } from "../mappers/user.mapper.js";
import type { IUserRepository } from "./user.repository.interface.js";

export class UserRepository implements IUserRepository {
  async create(user: User): Promise<User> {
    const persistenceData = UserMapper.toPersistence(user);
    const created = await UserModel.create(persistenceData);
    const domainUser = UserMapper.toDomain(created);
    if (!domainUser) {
      throw new CustomError(
        ResponseMessages.FAILED_TO_MAP,
        HttpStatusCode.INTERNAL_SERVER_ERROR,
      );
    }

    return domainUser;
  }

  async findByEmail(email: string): Promise<User | null> {
    const users = await UserModel.find({}).lean();
    
    const foundDocument = await UserModel.findOne({
      email: email.toLowerCase(),
    }).lean();
    return UserMapper.toDomain(foundDocument);
  }

  async findById(id: string): Promise<User | null> {
    const foundDocument = await UserModel.findOne({ _id: id }).lean();
    return UserMapper.toDomain(foundDocument);
  }

  async findByPasswordSetTokenHash(tokenHash: string, now: Date): Promise<User | null> {
    const doc = await UserModel.findOne({
      passwordSetTokenHash: tokenHash,
      passwordSetTokenExpiresAt: { $gt: now },
      role: "faculty",
    }).lean();
    return UserMapper.toDomain(doc);
  }

  async findAll(): Promise<User[]> {
    const documents = await UserModel.find({}).lean();
    return documents
      .map((doc) => UserMapper.toDomain(doc))
      .filter((u): u is User => u !== null);
  }

  async findAllPaginated(allDoc: IGetAllDocDB): Promise<User[]> {
    const { query, page, limit, sort } = allDoc;
    const skip = (page - 1) * limit;

    const documents = await UserModel.find(query)
      .sort(sort)
      .collation({ locale: "en", strength: 1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return documents
      .map((doc) => UserMapper.toDomain(doc))
      .filter((u): u is User => u !== null);
  }

  async countDocument(query: Record<string, any>): Promise<number> {
    return UserModel.countDocuments(query);
  }

  async save(user: User): Promise<User> {
    if (!user.id) {
      throw new CustomError(
        ResponseMessages.ID_MISSING,
        HttpStatusCode.INTERNAL_SERVER_ERROR,
      );
    }
    const persistenceData = UserMapper.toPersistence(user);
    const updatedDocument = await UserModel.findByIdAndUpdate(
      user.id,
      { $set: persistenceData },
      { new: true },
    ).lean();

    if (!updatedDocument) {
      throw new CustomError(
        ResponseMessages.USER_NOT_FOUND,
        HttpStatusCode.NOT_FOUND,
      );
    }

    const domainUser = UserMapper.toDomain(updatedDocument);
    if (!domainUser) {
      throw new CustomError(
        ResponseMessages.FAILED_TO_MAP,
        HttpStatusCode.INTERNAL_SERVER_ERROR,
      );
    }

    return domainUser;
  }
}
