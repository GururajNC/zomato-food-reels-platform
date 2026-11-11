import mongoose from 'mongoose'; // Load Mongoose for saved reel comments.

const commentSchema = new mongoose.Schema({ // Describe each comment attached to a food reel.
  food: { type: mongoose.Schema.Types.ObjectId, ref: 'food', required: true }, // Link this comment to the reel.
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true }, // Identify the authenticated author.
  body: { type: String, required: true, trim: true, maxlength: 1000 }, // Store a short, readable comment.
}, { timestamps: true }); // Keep the comment creation and edit timestamps.

commentSchema.index({ food: 1, createdAt: -1 }); // Load newest comments for a reel efficiently.

export default mongoose.model('comment', commentSchema); // Export the MongoDB comment collection model.
