import type { CloudinaryUploadResult } from "../types/common.types";
import { getUploadSignature, type UploadSignature } from "../../api/media.api";

type UploadOptions = {
  file: File;
  onProgress?: (percent: number) => void;
  /** Where the permit comes from. Defaults to the logged-in admin/tutor signature. */
  getPermit?: () => Promise<UploadSignature>;
};

// Uploads an image to Cloudinary using a signature from our backend.
// The backend decides the preset and folder, so callers only pass the file.
export const uploadToCloudinary = async ({
  file,
  onProgress,
  getPermit = getUploadSignature,
}: UploadOptions): Promise<CloudinaryUploadResult> => {
  const permit = await getPermit();

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    const formData = new FormData();

    formData.append("file", file);
    formData.append("api_key", permit.apiKey);
    formData.append("timestamp", String(permit.timestamp));
    formData.append("upload_preset", permit.uploadPreset);
    formData.append("signature", permit.signature);

    xhr.open(
      "POST",
      `https://api.cloudinary.com/v1_1/${permit.cloudName}/image/upload`
    );

    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && onProgress) {
        const percent = Math.round((e.loaded / e.total) * 100);
        onProgress(percent);
      }
    };

    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) {
        const res = JSON.parse(xhr.responseText);
        resolve({
          url: res.secure_url,
          publicId: res.public_id,
        });
      } else {
        reject(new Error("Upload failed"));
      }
    };

    xhr.onerror = () => reject(new Error("Upload failed"));

    xhr.send(formData);
  });
};
