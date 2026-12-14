import { useState, useEffect, useCallback } from 'react'
import API from './api'
import './App.css'

function App() {
  const [page, setPage] = useState('home')
  const [role, setRole] = useState('Customer')
  const [active, setActive] = useState('Dashboard')

  const [name, setName] = useState('Customer')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [phone, setPhone] = useState('')

  const [providerService, setProviderService] = useState('')
  const [message, setMessage] = useState('')

  const [selectedService, setSelectedService] = useState('')
  const [address, setAddress] = useState('')
  const [bookingDate, setBookingDate] = useState('')

  const [backendServices, setBackendServices] = useState([])
  const [myBookings, setMyBookings] = useState([])
  const [providerBookings, setProviderBookings] = useState([])

  // Admin states
  const [adminCustomers, setAdminCustomers] = useState([])
  const [adminProviders, setAdminProviders] = useState([])
  const [adminBookings, setAdminBookings] = useState([])
  const [newService, setNewService] = useState('')

  // Load Admin Data
  useEffect(() => {
    if (page === 'admin') {
      API.get('/api/admin/customers')
        .then(response => setAdminCustomers(response.data))
        .catch(error => console.error('Error loading customers:', error))

      API.get('/api/admin/providers')
        .then(response => setAdminProviders(response.data))
        .catch(error => console.error('Error loading providers:', error))

      API.get('/api/admin/bookings')
        .then(response => setAdminBookings(response.data))
        .catch(error => console.error('Error loading bookings:', error))
    }
  }, [page])

  // Load Services
  useEffect(() => {
    API.get('/api/services')
      .then(response => setBackendServices(response.data))
      .catch(error => console.error('Error loading services:', error))
  }, [])

  // Load Customer Bookings
  const loadCustomerBookings = useCallback(async () => {
    if (!email) return

    try {
      const response = await API.get(
        `/api/bookings?email=${encodeURIComponent(email)}`
      )
      setMyBookings(response.data)
    } catch (error) {
      console.error('Error loading customer bookings:', error)
    }
  }, [email])

  useEffect(() => {
    if (page === 'dashboard') {
      loadCustomerBookings()
    }
  }, [page, active, loadCustomerBookings])

  // Load Provider Bookings
  const loadProviderBookings = useCallback(async () => {
    if (!providerService || !email) return

    try {
      // Get requests for the provider's service.
      const serviceResponse = await API.get(
        `/api/bookings?service=${encodeURIComponent(providerService)}`
      )

      // Get bookings assigned to this provider.
      const assignedResponse = await API.get(
        `/api/bookings?providerEmail=${encodeURIComponent(email)}`
      )

      const pendingBookings = serviceResponse.data.filter(
        booking => booking.status === 'Pending'
      )

      const assignedBookings = assignedResponse.data.filter(
        booking => booking.providerEmail?.toLowerCase() === email.toLowerCase()
      )

      // Combine pending requests and this provider's assigned jobs.
      const combined = [
        ...pendingBookings,
        ...assignedBookings.filter(
          assigned => !pendingBookings.some(
            pending => pending._id === assigned._id
          )
        )
      ]

      setProviderBookings(combined)
    } catch (error) {
      console.error('Error loading provider bookings:', error)
    }
  }, [providerService, email])

  useEffect(() => {
    if (page === 'provider') {
      loadProviderBookings()
    }
  }, [page, active, loadProviderBookings])

  // Service Icons
  const serviceIcons = {
    Plumbing: '🔧',
    Electrician: '⚡',
    Cleaning: '🧹',
    'AC Repair': '❄️',
    Painting: '🎨',
    Carpentry: '🪚'
  }

  const services = backendServices.map(item => [
    serviceIcons[item.name] || '🏠',
    item.name
  ])

  // Login Function
  const login = async (e) => {
    e.preventDefault()

    if (role === 'Admin') {
      try {
        const response = await API.post('/api/admin/login', {
          email,
          password
        })

        setMessage(response.data.message)
        setActive('Dashboard')
        setPage('admin')
      } catch (error) {
        setMessage(error.response?.data?.message || 'Admin login failed')
      }

      return
    }

    if (role === 'Provider') {
      try {
        const response = await API.post('/api/provider/login', {
          email,
          password
        })

        const provider = response.data.provider

        setName(provider.name)
        setEmail(provider.email)
        setPhone(provider.phone || '')
        setProviderService(provider.service)
        setMessage(response.data.message)
        setActive('Dashboard')
        setPage('provider')
      } catch (error) {
        setMessage(error.response?.data?.message || 'Provider login failed')
      }

      return
    }

    try {
      const response = await API.post('/api/login', {
        email,
        password
      })

      const customer = response.data.customer

      setName(customer.name)
      setEmail(customer.email)
      setPhone(customer.phone || '')
      setMessage(response.data.message)
      setActive('Dashboard')
      setPage('dashboard')
    } catch (error) {
      setMessage(error.response?.data?.message || 'Login failed')
    }
  }

  // Provider Update Booking Status
  const updateJob = async (id, status) => {
    try {
      const response = await API.put(`/api/bookings/${id}`, {
        status,
        providerEmail: email
      })

      alert(response.data.message)
      await loadProviderBookings()
    } catch (error) {
      alert(error.response?.data?.message || 'Could not update booking status')
    }
  }

  // Admin Update Booking Status
  const updateAdminBooking = async (id, status) => {
    try {
      const response = await API.put(`/api/bookings/${id}`, {
        status
      })

      setAdminBookings(previousBookings =>
        previousBookings.map(booking =>
          booking._id === id ? response.data.booking : booking
        )
      )

      alert(response.data.message)
    } catch (error) {
      alert(error.response?.data?.message || 'Could not update booking')
    }
  }

  // Admin Add Service
  const addService = async (e) => {
    e.preventDefault()

    try {
      const response = await API.post('/api/admin/services', {
        name: newService
      })

      alert(response.data.message)
      setNewService('')

      const updatedServices = await API.get('/api/services')
      setBackendServices(updatedServices.data)
    } catch (error) {
      alert(error.response?.data?.message || 'Could not add service')
    }
  }

  // Admin Delete Service
  const deleteService = async (id) => {
    const confirmDelete = window.confirm(
      'Are you sure you want to delete this service?'
    )

    if (!confirmDelete) return

    try {
      const response = await API.delete(`/api/admin/services/${id}`)

      alert(response.data.message)

      const updatedServices = await API.get('/api/services')
      setBackendServices(updatedServices.data)
    } catch (error) {
      alert(error.response?.data?.message || 'Could not delete service')
    }
  }

  // Registration Function
  const register = async (e) => {
    e.preventDefault()

    try {
      if (role === 'Provider') {
        const response = await API.post('/api/provider/register', {
          name,
          email,
          password,
          phone,
          service: providerService
        })

        setMessage(response.data.message)
        setPage('login')

        setName('Customer')
        setEmail('')
        setPassword('')
        setPhone('')
        setProviderService('')

        return
      }

      const response = await API.post('/api/register', {
        name,
        email,
        password,
        phone
      })

      setMessage(response.data.message)
      setPage('login')

      setName('Customer')
      setEmail('')
      setPassword('')
      setPhone('')
    } catch (error) {
      setMessage(error.response?.data?.message || 'Registration failed')
    }
  }

  // Create Customer Booking
  const createBooking = async (e) => {
    e.preventDefault()

    try {
      const response = await API.post('/api/bookings', {
        customerName: name,
        customerEmail: email,
        service: selectedService,
        address,
        bookingDate
      })

      setMessage(response.data.message)
      alert('Booking successful!')

      setSelectedService('')
      setAddress('')
      setBookingDate('')

      await loadCustomerBookings()
      setActive('My Bookings')
    } catch (error) {
      alert(error.response?.data?.message || 'Booking failed')
    }
  }

  // Logout
  const logout = () => {
    setPage('home')
    setActive('Dashboard')
    setPassword('')
    setEmail('')
    setPhone('')
    setName('Customer')
    setProviderService('')
    setProviderBookings([])
    setMyBookings([])
    setMessage('')
  }

  return (
    <>
      {/* HEADER */}
      <header>
        <h2>🏠 Home Care</h2>

        <nav>
          <a href="#" onClick={() => setPage('home')}>Home</a>
          <a href="#" onClick={() => setPage('login')}>Login</a>
          <a href="#" onClick={() => setPage('register')}>Register</a>
        </nav>
      </header>

      {/* HOME PAGE */}
      {page === 'home' && (
        <>
          <section className="hero">
            <h1>Your Home, Our Responsibility</h1>
            <p>Book trusted professionals for all your home needs.</p>

            <button onClick={() => setPage('login')}>
              Get Started
            </button>
          </section>

          <section className="services">
            <h2>Our Services</h2>

            <div className="service-list">
              {services.map(service => (
                <div className="service" key={service[1]}>
                  <span>{service[0]}</span>
                  <h3>{service[1]}</h3>

                  <button onClick={() => setPage('login')}>
                    Book Now
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="about">
            <h2>About Home Care</h2>
            <p>We connect customers with trusted home service providers.</p>
          </section>
        </>
      )}

      {/* LOGIN PAGE */}
      {page === 'login' && (
        <section className="auth-container">
          <h2>Welcome Back!</h2>
          <p>Login to your Home Care account</p>

          {message && <p>{message}</p>}

          <form onSubmit={login}>
            <input
              type="email"
              placeholder="Email Address"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <input
              type="password"
              placeholder="Password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />

            <select
              value={role}
              onChange={e => setRole(e.target.value)}
            >
              <option value="Customer">Customer</option>
              <option value="Provider">Provider</option>
              <option value="Admin">Admin</option>
            </select>

            <button type="submit">Login</button>
          </form>

          <p>
            Don't have an account?
            <span onClick={() => setPage('register')}> Register</span>
          </p>
        </section>
      )}

      {/* REGISTER PAGE */}
      {page === 'register' && (
        <section className="auth-container">
          <h2>Create Account</h2>
          <p>Join Home Care today</p>

          {message && <p>{message}</p>}

          <form onSubmit={register}>
            <input
              placeholder="Full Name"
              value={name === 'Customer' ? '' : name}
              required
              onChange={e => setName(e.target.value)}
            />

            <input
              type="email"
              placeholder="Email Address"
              value={email}
              required
              onChange={e => setEmail(e.target.value)}
            />

            <input
              type="tel"
              placeholder="Phone Number"
              value={phone}
              required
              onChange={e => setPhone(e.target.value)}
            />

            <input
              type="password"
              placeholder="Create Password"
              value={password}
              required
              onChange={e => setPassword(e.target.value)}
            />

            <select
              value={role}
              onChange={e => setRole(e.target.value)}
            >
              <option value="Customer">Customer</option>
              <option value="Provider">Provider</option>
            </select>

            {role === 'Provider' && (
              <select
                value={providerService}
                onChange={e => setProviderService(e.target.value)}
                required
              >
                <option value="">Select Your Service</option>

                {services.map(s => (
                  <option key={s[1]} value={s[1]}>
                    {s[1]}
                  </option>
                ))}
              </select>
            )}

            <button type="submit">Register</button>
          </form>
        </section>
      )}

      {/* CUSTOMER DASHBOARD */}
      {page === 'dashboard' && (
        <div className="dashboard">
          <aside className="sidebar">
            <h2>🏠 Home Care</h2>

            {['Dashboard', 'Book Service', 'My Bookings', 'Profile'].map(item => (
              <button
                key={item}
                className={active === item ? 'active' : ''}
                onClick={() => setActive(item)}
              >
                {item}
              </button>
            ))}

            <button onClick={logout}>Logout</button>
          </aside>

          <main className="dashboard-content">
            <h1>Welcome, {name}!</h1>

            {active === 'Dashboard' && (
              <>
                <p>Your Customer Dashboard</p>
                <h2>Available Services</h2>

                <div className="service-list">
                  {services.map(service => (
                    <div className="service" key={service[1]}>
                      <span>{service[0]}</span>
                      <h3>{service[1]}</h3>

                      <button onClick={() => setActive('Book Service')}>
                        Book Now
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {active === 'Book Service' && (
              <>
                <h2>Book a Service</h2>

                <form className="booking-form" onSubmit={createBooking}>
                  <label>Select Service</label>

                  <select
                    value={selectedService}
                    onChange={e => setSelectedService(e.target.value)}
                    required
                  >
                    <option value="">Choose service</option>

                    {services.map(s => (
                      <option key={s[1]} value={s[1]}>
                        {s[1]}
                      </option>
                    ))}
                  </select>

                  <label>Address</label>

                  <input
                    type="text"
                    placeholder="Enter your address"
                    value={address}
                    onChange={e => setAddress(e.target.value)}
                    required
                  />

                  <label>Booking Date</label>

                  <input
                    type="date"
                    value={bookingDate}
                    onChange={e => setBookingDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                    required
                  />

                  <button type="submit">Confirm Booking</button>
                </form>
              </>
            )}

            {active === 'My Bookings' && (
              <div className="booking-list">
                <h2>My Bookings</h2>

                {myBookings.length === 0 ? (
                  <p>No bookings yet</p>
                ) : (
                  myBookings.map(booking => (
                    <div className="booking-card" key={booking._id}>
                      <h3>{booking.service}</h3>
                      <p>Address: {booking.address}</p>
                      <p>
                        Date: {new Date(booking.bookingDate).toLocaleDateString()}
                      </p>
                      <p>Status: {booking.status}</p>

                      {booking.status === 'Accepted' && (
                        <div className="contact-details">
                          <h4>Assigned Service Provider</h4>
                          <p>Name: {booking.providerName || 'Not available'}</p>
                          <p>
                            Mobile Number:{' '}
                            {booking.providerPhone || 'Not available'}
                          </p>
                        </div>
                      )}

                      {booking.status === 'Pending' && (
                        <p>Waiting for a provider to accept your booking.</p>
                      )}

                      {booking.status === 'Rejected' && (
                        <p>Your booking was rejected.</p>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {active === 'Profile' && (
              <>
                <h2>My Profile</h2>
                <p>Name: {name}</p>
                <p>Role: Customer</p>
                <p>Email: {email}</p>
                <p>Mobile Number: {phone || 'Not available'}</p>
              </>
            )}
          </main>
        </div>
      )}

      {/* PROVIDER DASHBOARD */}
      {page === 'provider' && (
        <div className="dashboard">
          <aside className="sidebar">
            <h2>🏠 Home Care</h2>

            {['Dashboard', 'New Requests', 'My Jobs', 'Earnings', 'Profile'].map(item => (
              <button
                key={item}
                className={active === item ? 'active' : ''}
                onClick={() => setActive(item)}
              >
                {item}
              </button>
            ))}

            <button onClick={logout}>Logout</button>
          </aside>

          <main className="dashboard-content">
            <h1>Provider Dashboard</h1>
            <p>Welcome, {name}!</p>
            <p>Your Service: {providerService}</p>

            {active === 'Dashboard' && (
              <div className="stats">
                <div>
                  New Requests
                  <h2>
                    {providerBookings.filter(j => j.status === 'Pending').length}
                  </h2>
                </div>

                <div>
                  Accepted Jobs
                  <h2>
                    {providerBookings.filter(j => j.status === 'Accepted').length}
                  </h2>
                </div>

                <div>
                  Rejected Jobs
                  <h2>
                    {providerBookings.filter(j => j.status === 'Rejected').length}
                  </h2>
                </div>
              </div>
            )}

            {active === 'New Requests' && (
              <>
                <h2>Customer Requests</h2>

                {providerBookings.filter(
                  booking => booking.status === 'Pending'
                ).length === 0 ? (
                  <p>No new requests.</p>
                ) : (
                  providerBookings
                    .filter(booking => booking.status === 'Pending')
                    .map(booking => (
                      <div className="job-card" key={booking._id}>
                        <h3>{booking.service}</h3>
                        <p>Customer: {booking.customerName}</p>
                        <p>Email: {booking.customerEmail}</p>
                        <p>Address: {booking.address}</p>
                        <p>
                          Date: {new Date(booking.bookingDate).toLocaleDateString()}
                        </p>
                        <p>Status: {booking.status}</p>

                        <button onClick={() =>
                          updateJob(booking._id, 'Accepted')
                        }>
                          Accept
                        </button>

                        <button
                          className="reject"
                          onClick={() =>
                            updateJob(booking._id, 'Rejected')
                          }
                        >
                          Reject
                        </button>
                      </div>
                    ))
                )}
              </>
            )}

            {active === 'My Jobs' && (
              <>
                <h2>My Jobs</h2>

                {providerBookings.filter(
                  booking => booking.status === 'Accepted'
                ).length === 0 ? (
                  <p>No accepted jobs yet.</p>
                ) : (
                  providerBookings
                    .filter(booking => booking.status === 'Accepted')
                    .map(booking => (
                      <div className="job-card" key={booking._id}>
                        <h3>{booking.service}</h3>
                        <p>Customer: {booking.customerName}</p>
                        <p>Email: {booking.customerEmail}</p>
                        <p>Address: {booking.address}</p>
                        <p>
                          Date: {new Date(booking.bookingDate).toLocaleDateString()}
                        </p>
                        <p>Status: {booking.status}</p>

                        <div className="contact-details">
                          <h4>Customer Contact Details</h4>
                          <p>
                            Mobile Number:{' '}
                            {booking.customerPhone || 'Not available'}
                          </p>
                        </div>
                      </div>
                    ))
                )}
              </>
            )}

            {active === 'Earnings' && (
              <>
                <h2>My Earnings</h2>

                <div className="stats">
                  <div>
                    Total Accepted Jobs
                    <h2>
                      {providerBookings.filter(
                        job => job.status === 'Accepted'
                      ).length}
                    </h2>
                  </div>

                  <div>
                    Total Earnings
                    <h2>
                      ₹{providerBookings.filter(
                        job => job.status === 'Accepted'
                      ).length * 500}
                    </h2>
                  </div>
                </div>
              </>
            )}

            {active === 'Profile' && (
              <>
                <h2>Provider Profile</h2>
                <p>Name: {name}</p>
                <p>Email: {email}</p>
                <p>Mobile Number: {phone || 'Not available'}</p>
                <p>Service: {providerService}</p>
              </>
            )}
          </main>
        </div>
      )}

      {/* ADMIN DASHBOARD */}
      {page === 'admin' && (
        <div className="dashboard">
          <aside className="sidebar">
            <h2>🏠 Home Care</h2>

            {['Dashboard', 'Customers', 'Providers', 'Bookings', 'Services'].map(item => (
              <button
                key={item}
                className={active === item ? 'active' : ''}
                onClick={() => setActive(item)}
              >
                {item}
              </button>
            ))}

            <button onClick={logout}>Logout</button>
          </aside>

          <main className="dashboard-content">
            <h1>Admin Dashboard</h1>

            {active === 'Dashboard' && (
              <>
                <p>Welcome to Home Care Administration</p>

                <div className="stats">
                  <div>
                    Total Customers
                    <h2>{adminCustomers.length}</h2>
                  </div>

                  <div>
                    Total Providers
                    <h2>{adminProviders.length}</h2>
                  </div>

                  <div>
                    Total Bookings
                    <h2>{adminBookings.length}</h2>
                  </div>
                </div>
              </>
            )}

            {active === 'Customers' && (
              <>
                <h2>Customer Management</h2>

                {adminCustomers.length === 0 ? (
                  <p>No customers found.</p>
                ) : (
                  adminCustomers.map(customer => (
                    <div className="job-card" key={customer._id}>
                      <h3>{customer.name}</h3>
                      <p>Email: {customer.email}</p>
                      <p>Phone: {customer.phone || 'Not available'}</p>
                    </div>
                  ))
                )}
              </>
            )}

            {active === 'Providers' && (
              <>
                <h2>Provider Management</h2>

                {adminProviders.length === 0 ? (
                  <p>No providers found.</p>
                ) : (
                  adminProviders.map(provider => (
                    <div className="job-card" key={provider._id}>
                      <h3>{provider.name}</h3>
                      <p>Email: {provider.email}</p>
                      <p>Phone: {provider.phone || 'Not available'}</p>
                      <p>Service: {provider.service}</p>
                    </div>
                  ))
                )}
              </>
            )}

            {active === 'Bookings' && (
              <>
                <h2>All Bookings</h2>

                {adminBookings.length === 0 ? (
                  <p>No bookings found.</p>
                ) : (
                  adminBookings.map(booking => (
                    <div className="job-card" key={booking._id}>
                      <h3>{booking.service}</h3>
                      <p>Customer: {booking.customerName}</p>
                      <p>Email: {booking.customerEmail}</p>
                      <p>Address: {booking.address}</p>
                      <p>
                        Date: {new Date(booking.bookingDate).toLocaleDateString()}
                      </p>
                      <p>Status: {booking.status}</p>

                      {booking.status === 'Accepted' && (
                        <>
                          <p>Provider: {booking.providerName || 'Not assigned'}</p>
                          <p>
                            Provider Phone: {booking.providerPhone || 'Not available'}
                          </p>
                        </>
                      )}

                      <button
                        onClick={() =>
                          updateAdminBooking(booking._id, 'Accepted')
                        }
                        disabled={booking.status === 'Accepted'}
                      >
                        Accept
                      </button>

                      <button
                        className="reject"
                        onClick={() =>
                          updateAdminBooking(booking._id, 'Rejected')
                        }
                        disabled={booking.status === 'Rejected'}
                      >
                        Reject
                      </button>
                    </div>
                  ))
                )}
              </>
            )}

            {active === 'Services' && (
              <>
                <h2>Service Management</h2>

                <form onSubmit={addService}>
                  <input
                    type="text"
                    placeholder="Enter new service name"
                    value={newService}
                    onChange={e => setNewService(e.target.value)}
                    required
                  />

                  <button type="submit">Add Service</button>
                </form>

                <h3>Available Services</h3>

                {backendServices.length === 0 ? (
                  <p>No services found.</p>
                ) : (
                  backendServices.map(service => (
                    <div className="job-card" key={service._id}>
                      <h3>
                        {serviceIcons[service.name] || '🏠'} {service.name}
                      </h3>

                      <button
                        className="reject"
                        onClick={() => deleteService(service._id)}
                      >
                        Delete Service
                      </button>
                    </div>
                  ))
                )}
              </>
            )}
          </main>
        </div>
      )}
    </>
  )
}

export default App
