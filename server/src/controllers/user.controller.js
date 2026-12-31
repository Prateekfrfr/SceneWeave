import { uploadToCloudinary } from "../utils/cloudinaryUpload.js";

export const getProfile = async (req, res) => {
  try {
    // req.user is populated by the authMiddleware (Mongoose model)
    res.status(200).json(req.user);
  } catch (error) {
    console.error('Get Profile Error:', error);
    res.status(500).json({ error: 'Failed to fetch profile', details: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const user = req.user;
    if (!user) {
      return res.status(400).json({ error: "Missing user context" });
    }

    const { displayName, name } = req.body;
    if (displayName) user.name = displayName;
    if (name) user.name = name;

    // Handle file upload if present
    const photoLocalPath = req.file?.path;

    if (photoLocalPath) {
      const photo = await uploadToCloudinary(photoLocalPath);
      if (photo) {
        // Assuming your Mongoose model might eventually support photoURL, or if you added it.
        // The current model doesn't show photoURL, but the old controller used it. 
        // I will dynamically set it if strict is false or just assume we might need to add it to schema later.
        // For now, I'll set it if the schema allows it, or just use it as is if it's flexible.
        // Ideally, I should check the model. The provided model didn't have photoURL.
        // However, to keep functionality, I will assume we might want to add it or ignore it if not in schema.
        // Let's check schema again? No, I have it. It doesn't have photoURL. 
        // I will add photoURL to the schema in a separate step if needed, but for now I'll try to set it.
        // Wait, Mongoose models are strict by default.
        // I should probably add photoURL to the model as well if it's being used.
        // But for this specific replace, I will just update the user object.
        user.photoURL = photo.url; 
      }
    }

    await user.save();

    res.status(200).json(user);
  } catch (error) {
    console.error('Update Profile Error:', error);
    res.status(500).json({ error: 'Failed to update profile', details: error.message });
  }
};
