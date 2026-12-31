import { v2 as cloudinary } from 'cloudinary';
import fs from 'fs';

const uploadToCloudinary = async (localFilePath) => {
  try {
    if (!localFilePath) return null;

    // Upload the file to Cloudinary
    const response = await cloudinary.uploader.upload(localFilePath, {
      resource_type: "auto"
    });

    // File has been uploaded successfully
    // console.log("File is uploaded on Cloudinary ", response.url);
    
    // Remove the locally saved temporary file
    fs.unlinkSync(localFilePath);
    
    return response;

  } catch (error) {
    // Remove the locally saved temporary file as the upload operation got failed
    if (localFilePath && fs.existsSync(localFilePath)) {
        fs.unlinkSync(localFilePath);
    }
    
    return null;
  }
}

export { uploadToCloudinary };
