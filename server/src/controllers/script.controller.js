import { randomBytes } from 'crypto';
import PDFDocument from 'pdfkit';
import { Document, Packer, Paragraph } from 'docx';
import Script from '../models/script.model.js';

const ROLE_OPTIONS = ['editor', 'commenter', 'viewer'];

const buildAccessResponse = (access) => ({
  role: access?.role || null,
  mode: access?.mode || null,
  permissions: access?.permissions || {},
});

const pickScriptFields = (script) => ({
  id: script._id,
  title: script.title,
  content: script.content,
  owner: script.owner,
  createdAt: script.createdAt,
  updatedAt: script.updatedAt,
});

const pickSharedScriptFields = (script) => ({
  title: script.title,
  content: script.content,
  createdAt: script.createdAt,
  updatedAt: script.updatedAt,
});

const safeFilename = (name, extension) => {
  const base = (name || 'script').toString().trim().slice(0, 64);
  const sanitized = base.replace(/[^a-zA-Z0-9-_ ]/g, '').trim() || 'script';
  return `${sanitized}.${extension}`;
};

export const createScript = async (req, res) => {
  try {
    const { title, content } = req.body;
    if (!title || typeof title !== 'string') {
      return res.status(400).json({ message: 'Title is required' });
    }

    const script = await Script.create({
      title,
      content,
      owner: req.user._id,
    });

    res.status(201).json(script);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyScripts = async (req, res) => {
  try {
    const scripts = await Script.find({ owner: req.user._id })
      .sort({ updatedAt: -1 });

    res.status(200).json(scripts.map((script) => pickScriptFields(script)));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getScriptById = async (req, res) => {
  try {
    const script = req.script;
    res.status(200).json({
      script: pickScriptFields(script),
      access: buildAccessResponse(req.access),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateScript = async (req, res) => {
  try {
    const updates = {};
    if (typeof req.body.title === 'string') updates.title = req.body.title;
    if (typeof req.body.content === 'string') updates.content = req.body.content;

    const script = req.script;
    script.set(updates);
    await script.save();

    res.status(200).json({
      script: pickScriptFields(script),
      access: buildAccessResponse(req.access),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteScript = async (req, res) => {
  try {
    if (req.access?.role !== 'owner') {
      return res.status(403).json({ message: 'Forbidden: Owner only' });
    }

    await Script.findByIdAndDelete(req.script._id);

    res.status(200).json({ message: 'Script deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createShareLink = async (req, res) => {
  try {
    if (req.access?.role !== 'owner' || !req.access?.permissions?.createShareLink) {
      return res.status(403).json({ message: 'Forbidden: Owner only' });
    }

    const { role } = req.body || {};
    if (!ROLE_OPTIONS.includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }

    const token = randomBytes(32).toString('hex');
    req.script.shareLinks.push({
      token,
      role,
      expiresAt: null,
    });

    await req.script.save();

    return res.status(201).json({
      url: `/share/script/${token}`,
      token,
      role,
      expiresAt: null,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const getSharedScriptByToken = async (req, res) => {
  try {
    return res.status(200).json({
      script: pickSharedScriptFields(req.script),
      access: buildAccessResponse(req.access),
      share: {
        expiresAt: req.shareLink?.expiresAt || null,
      },
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const updateSharedScriptByToken = async (req, res) => {
  try {
    if (!req.access?.permissions?.edit) {
      return res.status(403).json({ message: 'Forbidden: Edit not allowed' });
    }

    const updates = {};
    if (typeof req.body.title === 'string') updates.title = req.body.title;
    if (typeof req.body.content === 'string') updates.content = req.body.content;

    req.script.set(updates);
    await req.script.save();

    return res.status(200).json({
      script: pickSharedScriptFields(req.script),
      access: buildAccessResponse(req.access),
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};

export const exportScript = async (req, res) => {
  try {
    if (!req.access?.permissions?.export) {
      return res.status(403).json({ message: 'Forbidden: Export not allowed' });
    }

    const format = (req.body?.format || req.query?.format || '').toString().toLowerCase();
    if (!['pdf', 'docx', 'txt'].includes(format)) {
      return res.status(400).json({ message: 'Invalid export format' });
    }

    const script = req.script;
    const filename = safeFilename(script.title, format);

    if (format === 'txt') {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      return res.status(200).send(script.content || '');
    }

    if (format === 'pdf') {
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
      const doc = new PDFDocument({ margin: 48 });
      doc.pipe(res);
      doc.fontSize(18).text(script.title || 'Untitled Script', { underline: true });
      doc.moveDown();
      doc.fontSize(12).text(script.content || '');
      doc.end();
      return undefined;
    }

    const doc = new Document({
      sections: [
        {
          children: [
            new Paragraph({
              text: script.title || 'Untitled Script',
              heading: 'Heading1',
            }),
            new Paragraph({ text: script.content || '' }),
          ],
        },
      ],
    });

    const buffer = await Packer.toBuffer(doc);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    return res.status(200).send(buffer);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};