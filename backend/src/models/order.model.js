import mongoose from 'mongoose'; // Load Mongoose to define and persist order documents.

const orderSchema = new mongoose.Schema({ // Define the details that must travel with a food order.
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'user', required: true }, // Identify the customer who placed the order.
  foodPartner: { type: mongoose.Schema.Types.ObjectId, ref: 'foodPartner', required: true }, // Route the order to the correct partner account.
  food: { type: mongoose.Schema.Types.ObjectId, ref: 'food', required: true }, // Link back to the reel and food listing.
  itemName: { type: String, required: true }, // Keep the ordered food name even if the listing changes.
  quantity: { type: Number, required: true, min: 1, max: 99 }, // Store how many portions the customer requested.
  unitPrice: { type: Number, default: null, min: 0 }, // Snapshot the partner's price when one is available.
  amount: { type: Number, default: null, min: 0 }, // Snapshot the calculated total when a price is available.
  deliveryAddress: { type: String, required: true, maxlength: 500 }, // Tell the partner where to deliver the order.
  phone: { type: String, required: true, maxlength: 30 }, // Give the partner a number for delivery coordination.
  note: { type: String, default: '', maxlength: 500 }, // Store optional customer instructions.
  status: { type: String, enum: ['placed', 'accepted', 'preparing', 'out_for_delivery', 'completed', 'rejected', 'cancelled'], default: 'placed' }, // Track the order lifecycle.
  rating: { type: Number, default: null, min: 1, max: 5 }, // Store a customer's rating after order completion.
  reviewText: { type: String, default: '', maxlength: 1000 }, // Store an optional written review for that rating.
}, { timestamps: true }); // Record when the order was created and last changed.

orderSchema.index({ foodPartner: 1, createdAt: -1 }); // Make the partner's incoming-order list quick to retrieve.
orderSchema.index({ user: 1, createdAt: -1 }); // Make the customer's order history quick to retrieve.

export default mongoose.model('order', orderSchema); // Export the order collection model.
