import commentModel from '../models/comment.model.js'; // Persist and query reel comments.
import foodModel from '../models/food.model.js'; // Update comment, view, and rating counters on food reels.
import orderModel from '../models/order.model.js'; // Confirm a customer completed an order before reviewing.

async function listComments(req, res) { // Return recent comments for one public food reel.
  try { // Convert database failures into a readable API response.
    const comments = await commentModel.find({ food: req.params.foodId }).sort({ createdAt: -1 }).limit(100).populate('user', 'fullName profilePhoto'); // Load recent comments with safe author fields.
    return res.json({ comments }); // Send comments to the reel dialog.
  } catch (error) { // Handle an unavailable comment collection.
    console.error('[comments] loading comments failed:', error.message); // Keep a concise diagnostic in backend logs.
    return res.status(500).json({ message: 'Could not load comments.' }); // Explain why the comment list is unavailable.
  } // Finish comment-list error handling.
} // Finish listing reel comments.

async function addComment(req, res) { // Save a comment written by the signed-in user.
  try { // Validate the request and handle storage failures.
    const body = typeof req.body.body === 'string' ? req.body.body.trim() : ''; // Accept only text and remove extra outer spaces.
    if (!body || body.length > 1000) return res.status(400).json({ message: 'Write a comment up to 1,000 characters.' }); // Enforce a useful comment length.
    const food = await foodModel.findById(req.params.foodId).select('_id'); // Confirm that the target reel still exists.
    if (!food) return res.status(404).json({ message: 'This reel could not be found.' }); // Avoid comments on deleted food items.
    const comment = await commentModel.create({ food: food._id, user: req.user._id, body }); // Save the comment and author relationship.
    await foodModel.updateOne({ _id: food._id }, { $inc: { commentsCount: 1 } }); // Keep the feed comment total synchronized.
    await comment.populate('user', 'fullName profilePhoto'); // Return the author details without another request.
    return res.status(201).json({ comment }); // Return the saved comment to append in the dialog.
  } catch (error) { // Handle comment persistence failures.
    console.error('[comments] creating comment failed:', error.message); // Log the failure without returning internals.
    return res.status(500).json({ message: 'Could not post your comment.' }); // Give the user a retryable error.
  } // Finish comment-create error handling.
} // Finish adding a reel comment.

async function recordView(req, res) { // Increment one food reel's view total.
  try { // Handle an invalid reel or a database failure.
    const food = await foodModel.findByIdAndUpdate(req.params.foodId, { $inc: { viewsCount: 1 } }, { new: true }).select('viewsCount'); // Atomically add a view and return the new count.
    if (!food) return res.status(404).json({ message: 'This reel could not be found.' }); // Reject views for deleted reels.
    return res.json({ viewsCount: food.viewsCount }); // Return the count for partner analytics.
  } catch (error) { // Handle view-counter failures without breaking playback.
    console.error('[reels] recording view failed:', error.message); // Keep the underlying reason in server logs.
    return res.status(500).json({ message: 'Could not record this view.' }); // Return an API error the feed can ignore.
  } // Finish view tracking error handling.
} // Finish recording a reel view.

async function reviewCompletedOrder(req, res) { // Allow the customer to rate and review only their completed order.
  try { // Validate ownership, completion, rating, and review text.
    const rating = Number(req.body.rating); // Convert the submitted star value into a number.
    const reviewText = typeof req.body.reviewText === 'string' ? req.body.reviewText.trim() : ''; // Normalize optional review text.
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return res.status(400).json({ message: 'Choose a rating from 1 to 5 stars.' }); // Accept only whole-star ratings.
    if (reviewText.length > 1000) return res.status(400).json({ message: 'Reviews must be 1,000 characters or fewer.' }); // Limit review text length.
    const order = await orderModel.findOne({ _id: req.params.orderId, user: req.user._id, status: 'completed' }); // Require the current user's completed order.
    if (!order) return res.status(404).json({ message: 'Only completed orders can be reviewed.' }); // Do not allow fake or premature reviews.
    order.rating = rating; // Save the user's star rating on the order.
    order.reviewText = reviewText; // Save the user's written feedback.
    await order.save(); // Persist the review before recalculating the food average.
    const [summary] = await orderModel.aggregate([ // Calculate the food's average from all completed orders with ratings.
      { $match: { food: order.food, status: 'completed', rating: { $ne: null } } }, // Include only valid completed-order reviews for this item.
      { $group: { _id: '$food', average: { $avg: '$rating' }, count: { $sum: 1 } } }, // Compute the mean rating and number of reviews.
    ]); // Finish the rating summary query.
    await foodModel.updateOne({ _id: order.food }, { $set: { ratingAverage: summary?.average || 0, ratingCount: summary?.count || 0 } }); // Cache the average on the reel for the feed.
    return res.json({ message: 'Thanks for reviewing your order.', rating, reviewText }); // Confirm the saved review.
  } catch (error) { // Handle order or review storage errors.
    console.error('[reviews] saving review failed:', error.message); // Log the cause for debugging.
    return res.status(500).json({ message: 'Could not save your review.' }); // Tell the user the review needs retrying.
  } // Finish review error handling.
} // Finish reviewing a completed order.

async function listReviews(req, res) { // Return public customer reviews for one food item.
  try { // Handle unavailable order data cleanly.
    const reviews = await orderModel.find({ food: req.params.foodId, status: 'completed', rating: { $ne: null } }).sort({ updatedAt: -1 }).limit(100).populate('user', 'fullName profilePhoto').select('rating reviewText updatedAt user'); // Load recent review fields and author names.
    return res.json({ reviews }); // Send the reviews for a reel's review panel.
  } catch (error) { // Handle a failed review lookup.
    console.error('[reviews] loading reviews failed:', error.message); // Preserve the reason in server logs.
    return res.status(500).json({ message: 'Could not load reviews.' }); // Return a readable API failure.
  } // Finish review lookup error handling.
} // Finish listing food reviews.

export default { listComments, addComment, recordView, reviewCompletedOrder, listReviews }; // Export social and review actions to the routes.
