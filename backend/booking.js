const mongoose = require('mongoose')

const bookingSchema = new mongoose.Schema({
  customerName: {
    type: String,
    required: true
  },
  customerEmail: {
    type: String,
    required: true
  },
  customerPhone: {
    type: String,
    required: true
  },
  providerName: {
    type: String,
    default: ''
  },
  providerEmail: {
    type: String,
    default: ''
  },
  providerPhone: {
    type: String,
    default: ''
  },
  service: {
    type: String,
    required: true
  },
  address: {
    type: String,
    required: true
  },
  bookingDate: {
    type: Date,
    required: true
  },
  status: {
    type: String,
    default: 'Pending'
  }
}, {
  timestamps: true
})

const Booking = mongoose.model('Booking', bookingSchema)

module.exports = Booking
