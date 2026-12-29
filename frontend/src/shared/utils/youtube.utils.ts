/** Video id from any of the usual YouTube link formats, or null */
export const getYoutubeId = (url: string): string | null => {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|v\/|live\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  return match ? match[1] : null;
};
