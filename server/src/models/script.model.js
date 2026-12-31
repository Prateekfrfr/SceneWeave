import mongoose from 'mongoose';

const scriptSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Script title is required'],
      trim: true,
    },
    content: {
      type: String,
      default: '',
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    collaborators: [
      {
        user: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true,
        },
        role: {
          type: String,
          enum: ['editor', 'commenter', 'viewer'],
          required: true,
        },
      },
    ],
    shareLinks: [
      {
        token: {
          type: String,
          required: true,
        },
        role: {
          type: String,
          enum: ['editor', 'commenter', 'viewer'],
          required: true,
        },
        expiresAt: {
          type: Date,
        },
      },
    ],
  },
  { timestamps: true }
);

const Script = mongoose.model('Script', scriptSchema);

export default Script;