import { v2 as cloudinary } from "cloudinary";
import { env } from "./zod";

cloudinary.config({
  cloud_name: env.CLOUDINARY_CLOUD_NAME,
  api_key: env.CLOUDINARY_API_KEY,
  api_secret: env.CLOUDINARY_API_SECRET,
  secure: true,
});

export default cloudinary;

export const upload_images = async (files: any[]) => {
  if (!files || files.length === 0) return [];

  const uploads = await Promise.all(
    files.map(async (file) => {
      const result = await cloudinary.uploader.upload(file.path, {
        folder: "products",
      });
      return { url: result.secure_url, alt: file.originalname };
    })
  );

  return uploads;
};
