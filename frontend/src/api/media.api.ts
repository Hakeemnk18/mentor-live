import axiosInstance from "./axios.instance";
import { signupHeaders } from "./faculty.api";

export type UploadSignature = {
  cloudName: string;
  apiKey: string;
  uploadPreset: string;
  timestamp: number;
  signature: string;
};

// Asks the backend for a signed upload permit (admins and tutors only).
export const getUploadSignature = async (): Promise<UploadSignature> => {
  const res = await axiosInstance.get("/media/cloudinary/signature");
  return res.data.data;
};

// Permit for the public faculty sign-up form. Only works for a phone that passed the code check recently.
export const getApplicationUploadSignature = async (
  phoneNumber: string
): Promise<UploadSignature> => {
  const res = await axiosInstance.post("/media/application/signature", { phoneNumber }, { headers: signupHeaders() });
  return res.data.data;
};
