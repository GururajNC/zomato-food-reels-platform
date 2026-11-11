import foodModel from '../models/food.model.js'; // Find the food item the customer wants to order.
import orderModel from '../models/order.model.js'; // Create, read, and update order records.
import notificationModel from '../models/notification.model.js'; // Alert customers and partners when orders change.

async function placeOrder(req, res) { // Validate a customer's request and send it to the food partner's order queue.
  try { // Return a clear API response if validation or MongoDB operations fail.
    const { foodId, quantity, deliveryAddress, phone, note = '' } = req.body; // Read the checkout fields from the request body.
    const parsedQuantity = Number(quantity); // Convert the submitted quantity into a number.
    if (!foodId || !Number.isInteger(parsedQuantity) || parsedQuantity < 1 || parsedQuantity > 99) { // Reject missing items and invalid quantities.
      return res.status(400).json({ message: 'Choose a food item and a quantity from 1 to 99.' }); // Explain how to correct the form.
    } // Finish order quantity validation.
    if (!deliveryAddress?.trim() || deliveryAddress.trim().length > 500 || !phone?.trim() || phone.trim().length > 30) { // Require usable delivery details.
      return res.status(400).json({ message: 'Enter a delivery address and phone number.' }); // Tell the customer which details are needed.
    } // Finish delivery details validation.
    if (note.length > 500) return res.status(400).json({ message: 'Order notes must be 500 characters or fewer.' }); // Limit optional instructions.
    const food = await foodModel.findById(foodId); // Load the food listing to identify its partner and price.
    if (!food || !food.foodPartner) return res.status(404).json({ message: 'This food item is no longer available.' }); // Do not create orders for deleted listings.
    const unitPrice = Number.isFinite(food.price) ? food.price : null; // Snapshot a price only when the listing has one.
    const order = await orderModel.create({ // Save the order so the partner can see it in their dashboard.
      user: req.user._id, // Attach the authenticated customer to this order.
      foodPartner: food.foodPartner, // Route the order to the listing owner.
      food: food._id, // Keep a reference to the selected food listing.
      itemName: food.name, // Preserve the food name as it appeared when ordered.
      quantity: parsedQuantity, // Store the validated quantity.
      unitPrice, // Store the price snapshot or null for older listings without prices.
      amount: unitPrice === null ? null : unitPrice * parsedQuantity, // Calculate a total only when a price is known.
      deliveryAddress: deliveryAddress.trim(), // Save a cleaned delivery address.
      phone: phone.trim(), // Save a cleaned contact number.
      note: note.trim(), // Save optional delivery instructions.
    }); // Finish creating the order record.
    await notificationModel.create({ foodPartner: food.foodPartner, order: order._id, message: `New order: ${order.itemName} × ${order.quantity}.` }); // Notify the food partner's in-app inbox.
    return res.status(201).json({ message: 'Order sent to the food partner.', order }); // Confirm that the request was received.
  } catch (error) { // Handle database failures without leaking internal details.
    console.error('[orders] placing order failed:', error.message); // Log the cause for the backend operator.
    return res.status(500).json({ message: 'Could not place your order. Please try again.' }); // Give the customer a recoverable error.
  } // Finish order placement error handling.
} // Finish placing an order.

async function getUserOrders(req, res) { // Return only the signed-in user's order history.
  try { // Catch database errors and return a useful message.
    const orders = await orderModel.find({ user: req.user._id }).sort({ createdAt: -1 }).populate('foodPartner', 'name city'); // Load newest orders and safe partner display fields.
    return res.json({ orders }); // Send the customer's order list.
  } catch (error) { // Handle a failed order-history query.
    console.error('[orders] loading user orders failed:', error.message); // Log the underlying database error.
    return res.status(500).json({ message: 'Could not load your orders.' }); // Return a readable API failure.
  } // Finish order-history error handling.
} // Finish loading a user's orders.

async function getPartnerOrders(req, res) { // Return only orders addressed to the signed-in partner.
  try { // Catch database errors and return a useful message.
    const orders = await orderModel.find({ foodPartner: req.foodPartner._id }).sort({ createdAt: -1 }).populate('user', 'fullName email'); // Load newest orders and safe customer details.
    return res.json({ orders }); // Send incoming orders to the partner dashboard.
  } catch (error) { // Handle a failed incoming-order query.
    console.error('[orders] loading partner orders failed:', error.message); // Log the underlying database error.
    return res.status(500).json({ message: 'Could not load incoming orders.' }); // Return a readable API failure.
  } // Finish incoming-order error handling.
} // Finish loading partner orders.

async function updatePartnerOrder(req, res) { // Let a partner accept, prepare, deliver, complete, or reject their own order.
  try { // Validate the requested transition and handle database errors.
    const allowedStatuses = ['accepted', 'preparing', 'out_for_delivery', 'completed', 'rejected']; // List statuses partners are allowed to set.
    const { status } = req.body; // Read the requested new order status.
    if (!allowedStatuses.includes(status)) return res.status(400).json({ message: 'Choose a valid order status.' }); // Reject unknown status values.
    const order = await orderModel.findOneAndUpdate( // Update only an order owned by this authenticated partner.
      { _id: req.params.id, foodPartner: req.foodPartner._id }, // Prevent partners from changing another partner's orders.
      { $set: { status } }, // Save the new lifecycle status.
      { new: true }, // Return the updated order document.
    ).populate('user', 'fullName email'); // Include the customer display details for the dashboard.
    if (!order) return res.status(404).json({ message: 'Order not found for this partner.' }); // Do not reveal or update another partner's order.
    await notificationModel.create({ user: order.user._id || order.user, order: order._id, message: `Your ${order.itemName} order is now ${status.replaceAll('_', ' ')}.` }); // Tell the customer about the status change.
    return res.json({ message: 'Order status updated.', order }); // Confirm the status change to the partner.
  } catch (error) { // Handle database or validation errors.
    console.error('[orders] updating partner order failed:', error.message); // Log a concise server diagnostic.
    return res.status(500).json({ message: 'Could not update the order.' }); // Return a readable API failure.
  } // Finish order update error handling.
} // Finish updating a partner order.

export default { placeOrder, getUserOrders, getPartnerOrders, updatePartnerOrder }; // Export the order actions for their API routes.
