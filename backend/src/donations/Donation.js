import mongoose from 'mongoose';

const donationSchema = new mongoose.Schema({
  alumni: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  amount: { type: Number, required: true },
  currency: { type: String, required: true },
  date: { type: Date, default: Date.now },
  paymentProvider: { type: String, enum: ['razorpay', 'stripe'], required: true },
  receiptUrl: { type: String },
});

const Donation = mongoose.model('Donation', donationSchema);

export default Donation;
