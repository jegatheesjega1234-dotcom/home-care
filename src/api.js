import axios from 'axios'

const API = axios.create({
  baseURL: 'https://home-care-dkib.onrender.com'
})

export default API
