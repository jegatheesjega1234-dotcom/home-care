const express = require('express')
const cors = require('cors')
const mongoose = require('mongoose')
require('dotenv').config()

const Customer = require('./customer')
const Booking = require('./booking')
const Provider = require('./provider')
const Service = require('./service')

const app = express()

// Middleware
app.use(cors())
app.use(express.json())

app.use((req, res, next) => {
  console.log(req.method, req.url)
  next()
})

// MongoDB Connection
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('MongoDB Connected Successfully!'))
  .catch(error => console.error('MongoDB Connection Error:', error.message))

// Homepage
app.get('/', (req, res) => {
  res.send('Welcome to Home Care Backend!')
})

// Default Services
const defaultServices = [
  'Plumbing',
  'Electrician',
  'Cleaning',
  'AC Repair',
  'Painting',
  'Carpentry'
]

// Get All Services
app.get('/api/services', async (req, res) => {
  try {
    let services = await Service.find().sort({ createdAt: 1 })

    if (services.length === 0) {
      await Service.insertMany(defaultServices.map(name => ({ name })))
      services = await Service.find().sort({ createdAt: 1 })
    }

    res.json(services)
  } catch (error) {
    console.error('Get Services Error:', error.message)
    res.status(500).json({ message: 'Error loading services' })
  }
})

// Admin - Add Service
app.post('/api/admin/services', async (req, res) => {
  try {
    const { name } = req.body

    if (!name || !name.trim()) {
      return res.status(400).json({
        message: 'Please enter service name'
      })
    }

    const serviceName = name.trim()

    const existingService = await Service.findOne({
      name: { $regex: `^${serviceName}$`, $options: 'i' }
    })

    if (existingService) {
      return res.status(400).json({
        message: 'Service already exists'
      })
    }

    const service = new Service({ name: serviceName })
    await service.save()

    res.status(201).json({
      message: 'Service added successfully!',
      service
    })
  } catch (error) {
    console.error('Add Service Error:', error.message)
    res.status(500).json({ message: 'Could not add service' })
  }
})

// Admin - Delete Service
app.delete('/api/admin/services/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ message: 'Invalid service ID' })
    }

    const service = await Service.findByIdAndDelete(req.params.id)

    if (!service) {
      return res.status(404).json({ message: 'Service not found' })
    }

    res.json({ message: 'Service deleted successfully!' })
  } catch (error) {
    console.error('Delete Service Error:', error.message)
    res.status(500).json({ message: 'Could not delete service' })
  }
})

// Customer Registration
app.post('/api/register', async (req, res) => {
  try {
    const { name, email, password, phone } = req.body

    if (!name || !email || !password || !phone) {
      return res.status(400).json({
        message: 'Please fill all fields'
      })
    }

    const cleanPhone = String(phone).trim()

    if (!/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: 'Enter a valid mobile number'
      })
    }

    const cleanEmail = email.trim().toLowerCase()

    const existingCustomer = await Customer.findOne({
      email: cleanEmail
    })

    if (existingCustomer) {
      return res.status(400).json({
        message: 'Email already registered'
      })
    }

    const customer = new Customer({
      name: name.trim(),
      email: cleanEmail,
      password,
      phone: cleanPhone
    })

    await customer.save()

    res.status(201).json({
      message: 'Registration successful!',
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone
      }
    })
  } catch (error) {
    console.error('Registration Error:', error.message)
    res.status(500).json({ message: 'Registration failed' })
  }
})

// Provider Registration
app.post('/api/provider/register', async (req, res) => {
  try {
    const { name, email, password, phone, service } = req.body

    if (!name || !email || !password || !phone || !service) {
      return res.status(400).json({
        message: 'Please fill all fields'
      })
    }

    const cleanPhone = String(phone).trim()

    if (!/^\+?[0-9]{10,15}$/.test(cleanPhone)) {
      return res.status(400).json({
        message: 'Enter a valid mobile number'
      })
    }

    const cleanEmail = email.trim().toLowerCase()

    const existingProvider = await Provider.findOne({
      email: cleanEmail
    })

    if (existingProvider) {
      return res.status(400).json({
        message: 'Provider email already registered'
      })
    }

    const provider = new Provider({
      name: name.trim(),
      email: cleanEmail,
      password,
      phone: cleanPhone,
      service: service.trim()
    })

    await provider.save()

    res.status(201).json({
      message: 'Provider registration successful!',
      provider: {
        id: provider._id,
        name: provider.name,
        email: provider.email,
        phone: provider.phone,
        service: provider.service
      }
    })
  } catch (error) {
    console.error('Provider Registration Error:', error.message)
    res.status(500).json({
      message: 'Provider registration failed'
    })
  }
})

// Provider Login
app.post('/api/provider/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        message: 'Please enter email and password'
      })
    }

    const provider = await Provider.findOne({
      email: email.trim().toLowerCase()
    })

    if (!provider || provider.password !== password) {
      return res.status(401).json({
        message: 'Invalid provider email or password'
      })
    }

    res.json({
      message: 'Provider login successful!',
      provider: {
        id: provider._id,
        name: provider.name,
        email: provider.email,
        phone: provider.phone,
        service: provider.service
      }
    })
  } catch (error) {
    console.error('Provider Login Error:', error.message)
    res.status(500).json({ message: 'Provider login failed' })
  }
})

// Customer Login
app.post('/api/login', async (req, res) => {
  try {
    const { email, password } = req.body

    if (!email || !password) {
      return res.status(400).json({
        message: 'Please enter email and password'
      })
    }

    const customer = await Customer.findOne({
      email: email.trim().toLowerCase()
    })

    if (!customer || customer.password !== password) {
      return res.status(401).json({
        message: 'Invalid email or password'
      })
    }

    res.json({
      message: 'Login successful!',
      customer: {
        id: customer._id,
        name: customer.name,
        email: customer.email,
        phone: customer.phone || ''
      }
    })
  } catch (error) {
    console.error('Login Error:', error.message)
    res.status(500).json({ message: 'Login failed' })
  }
})

// Admin Login
app.post('/api/admin/login', (req, res) => {
  const { email, password } = req.body

  if (
    email === 'admin@homecare.com' &&
    password === 'admin123'
  ) {
    return res.json({
      message: 'Admin login successful!'
    })
  }

  res.status(401).json({
    message: 'Invalid admin email or password'
  })
})

// Admin - Get All Customers
app.get('/api/admin/customers', async (req, res) => {
  try {
    const customers = await Customer.find().select('-password')
    res.json(customers)
  } catch (error) {
    console.error(error.message)
    res.status(500).json({ message: 'Error loading customers' })
  }
})

// Admin - Get All Providers
app.get('/api/admin/providers', async (req, res) => {
  try {
    const providers = await Provider.find().select('-password')
    res.json(providers)
  } catch (error) {
    console.error(error.message)
    res.status(500).json({ message: 'Error loading providers' })
  }
})

// Get Customer / Provider Bookings
app.get('/api/bookings', async (req, res) => {
  try {
    const { email, service, providerEmail } = req.query

    const filter = {}

    if (email) {
      filter.customerEmail = email.trim().toLowerCase()
    }

    if (providerEmail) {
      filter.providerEmail = providerEmail.trim().toLowerCase()
    }

    if (service) {
      filter.service = service
    }

    const bookings = await Booking.find(filter).sort({
      createdAt: -1
    })

    // Customer sees provider contact only after acceptance.
    if (email) {
      const safeBookings = bookings.map(booking => {
        const item = booking.toObject()

        if (item.status !== 'Accepted') {
          item.providerPhone = ''
          item.providerName = ''
        }

        return item
      })

      return res.json(safeBookings)
    }

    // Provider sees customer contact only for accepted jobs assigned to them.
    if (providerEmail) {
      const safeBookings = await Promise.all(
        bookings.map(async booking => {
          const item = booking.toObject()

          if (item.status === 'Accepted') {
            if (!item.customerPhone) {
              const customer = await Customer.findOne({
                email: item.customerEmail.trim().toLowerCase()
              })

              item.customerPhone = customer?.phone || ''
            }
          } else {
            item.customerPhone = ''
          }

          return item
        })
      )

      return res.json(safeBookings)
    }

    // Service-only lookup: do not expose phone numbers.
    const safeBookings = bookings.map(booking => {
      const item = booking.toObject()
      item.customerPhone = ''
      item.providerPhone = ''
      return item
    })

    res.json(safeBookings)
  } catch (error) {
    console.error('Get Bookings Error:', error.message)
    res.status(500).json({ message: 'Error loading bookings' })
  }
})

// Admin - Get All Bookings
app.get('/api/admin/bookings', async (req, res) => {
  try {
    const bookings = await Booking.find().sort({
      createdAt: -1
    })

    res.json(bookings)
  } catch (error) {
    console.error(error.message)
    res.status(500).json({ message: 'Error loading all bookings' })
  }
})

// Create New Booking
app.post('/api/bookings', async (req, res) => {
  try {
    const {
      customerEmail,
      service,
      address,
      bookingDate
    } = req.body

    if (!customerEmail || !service || !address || !bookingDate) {
      return res.status(400).json({
        message: 'Please fill all booking fields'
      })
    }

    const customer = await Customer.findOne({
      email: customerEmail.trim().toLowerCase()
    })

    if (!customer) {
      return res.status(404).json({
        message: 'Customer account not found'
      })
    }

    if (!customer.phone) {
      return res.status(400).json({
        message: 'Please add your mobile number to your profile'
      })
    }

    const booking = new Booking({
      customerName: customer.name,
      customerEmail: customer.email,
      customerPhone: customer.phone,
      service,
      address,
      bookingDate,
      status: 'Pending'
    })

    await booking.save()

    res.status(201).json({
      message: 'Booking successful!',
      booking
    })
  } catch (error) {
    console.error('Booking Error:', error.message)
    res.status(500).json({ message: 'Booking failed' })
  }
})

// Update Booking Status / Provider Accept or Reject
app.put('/api/bookings/:id', async (req, res) => {
  try {
    const { status, providerEmail } = req.body

    if (!['Accepted', 'Rejected'].includes(status)) {
      return res.status(400).json({
        message: 'Invalid booking status'
      })
    }

    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({
        message: 'Invalid booking ID'
      })
    }

    const booking = await Booking.findById(req.params.id)

    if (!booking) {
      return res.status(404).json({
        message: 'Booking not found'
      })
    }

    // A provider must be identified when accepting a booking.
    if (status === 'Accepted' && !providerEmail) {
      return res.status(400).json({
        message: 'Provider email is missing. Please log in as a provider and try again.'
      })
    }

    // Provider action
    if (providerEmail) {
      const cleanProviderEmail = providerEmail.trim().toLowerCase()

      const provider = await Provider.findOne({
        email: cleanProviderEmail
      })

      if (!provider) {
        return res.status(404).json({
          message: 'Provider account not found'
        })
      }

      const providerService = String(provider.service || '')
        .trim()
        .toLowerCase()

      const bookingService = String(booking.service || '')
        .trim()
        .toLowerCase()

      if (providerService !== bookingService) {
        return res.status(403).json({
          message: 'You cannot update a booking for another service'
        })
      }

      if (booking.status !== 'Pending') {
        return res.status(400).json({
          message: 'This booking has already been processed'
        })
      }

      if (status === 'Accepted') {
        booking.providerName = provider.name
        booking.providerEmail = provider.email
        booking.providerPhone = provider.phone || ''
      }
    }

    booking.status = status

    await booking.save()

    console.log('Booking Updated:', {
      bookingId: booking._id,
      status: booking.status,
      providerName: booking.providerName,
      providerEmail: booking.providerEmail,
      providerPhone: booking.providerPhone
    })

    res.json({
      message: 'Booking status updated successfully!',
      booking
    })
  } catch (error) {
    console.error('Update Booking Error:', error.message)
    res.status(500).json({
      message: 'Could not update booking status'
    })
  }
})

// Start Server
const PORT = process.env.PORT || 5000

app.listen(PORT, () => {
  console.log(`Home Care server running on port ${PORT}`)
})
