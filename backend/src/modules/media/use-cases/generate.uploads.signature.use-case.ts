import { injectable } from "tsyringe";
import cloudinary from "../../../config/cloudinary.js";
import type { IGenerateUploadSignatureUseCase } from "./interfaces/generate.uploads.signature.use-case.interface.js";



// The one Cloudinary preset the app uses. Its signing mode, folder and
// overwrite rules are set in the Cloudinary dashboard, not in code.
export const UPLOAD_PRESET = "mentorlive-uploads";

@injectable()
export class GenerateUploadSignatureUseCase
  implements IGenerateUploadSignatureUseCase
{
  execute () {
    const timestamp = Math.round(Date.now() / 1000);

    // Only these two values are signed. The browser cannot add a folder or
    // change the preset without making the signature invalid.
    const signature = cloudinary.utils.api_sign_request(
      {
        timestamp,
        upload_preset: UPLOAD_PRESET,
      },
      process.env.CLOUDINARY_API_SECRET!
    );

    return {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME!,
      apiKey: process.env.CLOUDINARY_API_KEY!,
      uploadPreset: UPLOAD_PRESET,
      timestamp,
      signature,
    };
  }
}
