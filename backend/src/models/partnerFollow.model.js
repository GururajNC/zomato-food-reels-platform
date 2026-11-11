import mongoose from 'mongoose'; // Load Mongoose so follow records can reference account IDs.

const partnerFollowSchema = new mongoose.Schema({ // Define one record for each user-to-partner follow.
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true }, // Store the user who follows the partner.
  foodPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'foodPartner', required: true }, // Store the partner being followed.
}, { timestamps: true }); // Keep the time when a follow was created.

partnerFollowSchema.index({ user: 1, foodPartner: 1 }, { unique: true }); // Prevent duplicate follows by the same user.

export default mongoose.model('partnerFollow', partnerFollowSchema); // Export the model for follow controllers.
