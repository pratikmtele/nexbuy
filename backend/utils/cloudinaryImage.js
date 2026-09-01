import cloudinary from "../config/cloudinary.js";
import sharp from "sharp";

export const uploadImage = async (
  fileBuffer,
  folder = "nexbuy/products",
  fileName,
) => {
  const optimizedBuffer = await sharp(fileBuffer)
    .resize({
      width: 1200,
      height: 1200,
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({
      quality: 80,
    })
    .toBuffer();

  const result = await new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        public_id: fileName,
        overwrite: true,
        resource_type: "image",
      },
      (error, result) => {
        if (error) {
          reject(error);
        } else {
          resolve(result);
        }
      },
    );

    uploadStream.end(optimizedBuffer);
  });

  return result;
};

export const deleteImage = async (publicId) => {
  try {
    const result = await cloudinary.uploader.destroy(publicId);

    return result;
  } catch (error) {
    throw error;
  }
};
