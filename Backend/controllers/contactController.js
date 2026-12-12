import mongoose from 'mongoose';

const contactMessageSchema = new mongoose.Schema({
  name: { type: String, required: true, maxlength: 120 },
  email: { type: String, required: true, maxlength: 254 },
  message: { type: String, required: true, maxlength: 5000 },
  createdAt: { type: Date, default: Date.now, immutable: true }
}, { versionKey: false });
contactMessageSchema.index({ createdAt: -1, _id: -1 });
contactMessageSchema.index({ name: 1, _id: 1 }, { collation: { locale: 'en', strength: 2 } });
const ContactMessage = mongoose.model('ContactMessage', contactMessageSchema);

export const handleContactForm = async (req, res) => {
  try {
    const [name, email, message] = ['name', 'email', 'message'].map(field =>
      typeof req.body?.[field] === 'string' ? req.body[field].trim() : ''
    );

    // Validation
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: 'All fields (name, email, message) are required'
      });
    }

    if (name.length > 120 || email.length > 254 || message.length > 5000) {
      return res.status(400).json({ success: false, message: 'One or more fields exceed the length limit.' });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid email address'
      });
    }

    const saved = await ContactMessage.create({ name, email, message });

    // Success response
    res.status(200).json({
      success: true,
      message: 'Thank you for your message! I will get back to you soon.',
      data: {
        name,
        email,
        timestamp: saved.createdAt.toISOString()
      }
    });

  } catch (error) {
    console.error('Could not store contact form submission.', error.name);
    res.status(500).json({
      success: false,
      message: 'Internal server error. Please try again later.'
    });
  }
};

const pageSize = 20;
const sortOrders = new Map([
  ['newest', { createdAt: -1, _id: -1 }],
  ['oldest', { createdAt: 1, _id: 1 }],
  ['sender', { name: 1, _id: 1 }]
]);

export async function listContactMessages(req, res) {
  res.set('Cache-Control', 'no-store');
  const { search = '', sort = 'newest', page = '1' } = req.query;
  if (typeof search !== 'string' || search.length > 120 || !sortOrders.has(sort)
    || typeof page !== 'string' || !/^[1-9]\d{0,5}$/.test(page)) {
    return res.status(400).json({ message: 'Invalid message filters.' });
  }

  const term = search.trim();
  const pattern = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const filter = term ? {
    $or: ['name', 'email', 'message'].map(field => ({ [field]: { $regex: pattern, $options: 'i' } }))
  } : {};
  const query = ContactMessage.find(filter)
    .select('name email message createdAt')
    .sort(sortOrders.get(sort))
    .skip((Number(page) - 1) * pageSize)
    .limit(pageSize + 1)
    .lean();
  if (sort === 'sender') query.collation({ locale: 'en', strength: 2 });

  const messages = await query;
  res.json({ messages: messages.slice(0, pageSize), hasMore: messages.length > pageSize });
}
