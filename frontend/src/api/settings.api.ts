import axiosInstance from "./axios.instance";
import type { BusinessInfo, BusinessInfoPayload } from "../shared/types/settings.types";

/** Public: business details for the site (footer, contact buttons, legal pages) */
export const getBusinessInfo = async (): Promise<BusinessInfo> => {
  const res = await axiosInstance.get("/settings/business");
  return res.data.data;
};

/** Admin: save business details; returns the saved values */
export const updateBusinessInfo = async (payload: BusinessInfoPayload): Promise<BusinessInfo> => {
  const res = await axiosInstance.put("/settings/business", payload);
  return res.data.data;
};
