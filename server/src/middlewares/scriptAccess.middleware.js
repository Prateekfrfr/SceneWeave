import mongoose from 'mongoose';
import Script from '../models/script.model.js';

const ROLE_PERMISSIONS = {
  viewer: {
    read: true,
    comment: false,
    edit: false,
    export: true,
    createShareLink: false,
  },
  commenter: {
    read: true,
    comment: true,
    edit: false,
    export: true,
    createShareLink: false,
  },
  editor: {
    read: true,
    comment: true,
    edit: true,
    export: true,
    createShareLink: false,
  },
  owner: {
    read: true,
    comment: true,
    edit: true,
    export: true,
    createShareLink: true,
  },
};

const buildAccess = (role, mode) => ({
  role,
  mode,
  permissions: ROLE_PERMISSIONS[role] || {},
});

const resolveRoleForUser = (script, userId) => {
  if (!script || !userId) return null;
  if (script.owner?.toString() === userId.toString()) return 'owner';
  const collaborator = script.collaborators?.find(
    (entry) => entry.user?.toString() === userId.toString()
  );
  return collaborator?.role || null;
};

const isValidObjectId = (id) => mongoose.Types.ObjectId.isValid(id);

export const scriptAccessById = (requiredPermission) => async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: 'Unauthorized: Login required' });
    }

    const { id } = req.params;
    if (!isValidObjectId(id)) {
      return res.status(400).json({ message: 'Invalid script ID' });
    }

    const script = await Script.findById(id);
    if (!script) {
      return res.status(404).json({ message: 'Script not found' });
    }

    const role = resolveRoleForUser(script, req.user._id);
    if (!role) {
      return res.status(403).json({ message: 'Forbidden: No access to script' });
    }

    const access = buildAccess(role, 'firebase');
    if (requiredPermission && !access.permissions[requiredPermission]) {
      return res.status(403).json({ message: 'Forbidden: Insufficient permissions' });
    }

    req.script = script;
    req.access = access;
    return next();
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const scriptAccessByShareToken = (requiredPermission = 'read') => async (
  req,
  res,
  next
) => {
  try {
    const { token } = req.params;
    if (!token) {
      return res.status(400).json({ message: 'Share token is required' });
    }

    const script = await Script.findOne({
      shareLinks: { $elemMatch: { token } },
    });

    if (!script) {
      return res.status(404).json({ message: 'Share link not found' });
    }

    const shareLink = script.shareLinks.find((link) => link.token === token);
    if (!shareLink) {
      return res.status(404).json({ message: 'Share link not found' });
    }

    if (shareLink.expiresAt && new Date(shareLink.expiresAt) <= new Date()) {
      return res.status(410).json({ message: 'Share link expired' });
    }

    const access = buildAccess(shareLink.role, 'share-link');
    if (requiredPermission && !access.permissions[requiredPermission]) {
      return res.status(403).json({ message: 'Forbidden: Insufficient permissions' });
    }

    req.script = script;
    req.access = access;
    req.shareLink = shareLink;
    return next();
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export { ROLE_PERMISSIONS };
