import { Server } from 'socket.io';
import admin from '../config/firebase.js';
import Script from '../models/script.model.js';
import User from '../models/user.model.js';
import { ROLE_PERMISSIONS } from '../middlewares/scriptAccess.middleware.js';

const resolveRoleForUser = (script, userId) => {
  if (!script || !userId) return null;
  if (script.owner?.toString() === userId.toString()) return 'owner';
  const collaborator = script.collaborators?.find(
    (entry) => entry.user?.toString() === userId.toString()
  );
  return collaborator?.role || null;
};

const buildAccess = (role, mode) => ({
  role,
  mode,
  permissions: ROLE_PERMISSIONS[role] || {},
});

const ensureFirebaseUser = async (decodedToken) => {
  const { uid, email, name, firebase } = decodedToken;
  const signInProvider = firebase?.sign_in_provider || 'password';
  const provider = signInProvider.includes('google') ? 'google' : 'password';

  let user = await User.findOne({ firebaseUid: uid });
  if (!user) {
    user = await User.create({
      firebaseUid: uid,
      email: email || `user-${uid}@example.com`,
      name: name || 'Anonymous',
      provider,
    });
  }
  return user;
};

export const initSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: [/^http:\/\/localhost:\d+$/,/^http:\/\/127\.0\.0\.1:\d+$/],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const { mode, token } = socket.handshake.auth || {};
      if (!mode || !token) {
        return next(new Error('Unauthorized'));
      }

      if (mode === 'firebase') {
        const decoded = await admin.auth().verifyIdToken(token);
        const user = await ensureFirebaseUser(decoded);
        socket.data.mode = 'firebase';
        socket.data.user = user;
        return next();
      }

      if (mode === 'share') {
        const script = await Script.findOne({
          shareLinks: { $elemMatch: { token } },
        });
        if (!script) return next(new Error('Share link not found'));
        const shareLink = script.shareLinks.find((link) => link.token === token);
        if (!shareLink) return next(new Error('Share link not found'));
        if (shareLink.expiresAt && new Date(shareLink.expiresAt) <= new Date()) {
          return next(new Error('Share link expired'));
        }

        socket.data.mode = 'share';
        socket.data.shareToken = token;
        socket.data.shareScriptId = script._id.toString();
        socket.data.access = buildAccess(shareLink.role, 'share-link');
        return next();
      }

      return next(new Error('Unauthorized'));
    } catch (error) {
      return next(new Error('Unauthorized'));
    }
  });

  io.on('connection', (socket) => {
    socket.on('join-script', async ({ scriptId }) => {
      try {
        if (socket.data.mode !== 'firebase') return;
        const script = await Script.findById(scriptId);
        if (!script) return;
        const role = resolveRoleForUser(script, socket.data.user?._id);
        if (!role) return;
        socket.data.access = buildAccess(role, 'firebase');
        socket.join(`script:${script._id.toString()}`);
        socket.emit('script-state', {
          title: script.title,
          content: script.content,
          access: socket.data.access,
        });
      } catch {
        // ignore
      }
    });

    socket.on('join-share', async () => {
      try {
        if (socket.data.mode !== 'share') return;
        const script = await Script.findById(socket.data.shareScriptId);
        if (!script) return;
        socket.join(`script:${script._id.toString()}`);
        socket.emit('script-state', {
          title: script.title,
          content: script.content,
          access: socket.data.access,
        });
      } catch {
        // ignore
      }
    });

    socket.on('script-update', async (payload = {}) => {
      try {
        const { title, content, clientId } = payload;

        if (socket.data.mode === 'firebase') {
          const { scriptId } = payload;
          const script = await Script.findById(scriptId);
          if (!script) return;
          const role = resolveRoleForUser(script, socket.data.user?._id);
          if (!role) return;
          const access = buildAccess(role, 'firebase');
          if (!access.permissions.edit) return;

          if (typeof title === 'string') script.title = title;
          if (typeof content === 'string') script.content = content;
          await script.save();

          io.to(`script:${script._id.toString()}`).emit('script-updated', {
            title: script.title,
            content: script.content,
            updatedAt: script.updatedAt,
            clientId,
          });
          return;
        }

        if (socket.data.mode === 'share') {
          const script = await Script.findById(socket.data.shareScriptId);
          if (!script) return;
          const access = socket.data.access;
          if (!access?.permissions?.edit) return;

          if (typeof title === 'string') script.title = title;
          if (typeof content === 'string') script.content = content;
          await script.save();

          io.to(`script:${script._id.toString()}`).emit('script-updated', {
            title: script.title,
            content: script.content,
            updatedAt: script.updatedAt,
            clientId,
          });
        }
      } catch {
        // ignore
      }
    });
  });

  return io;
};
