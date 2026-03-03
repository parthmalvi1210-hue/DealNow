import { useState } from 'react'
import Register from './Register'
import Login from './Login'
import ChangePassword from './ChangePassword'
import CustomerHome from './CustomerHome'
import ServiceSelection from './ServiceSelection'

function App() {
  const [currentPage, setCurrentPage] = useState('register')

  return (
    <>
      {currentPage === 'register' && <Register setCurrentPage={setCurrentPage} />}
      {currentPage === 'login' && <Login setCurrentPage={setCurrentPage} />}
      {currentPage === 'changePassword' && <ChangePassword setCurrentPage={setCurrentPage} />}
      {currentPage === 'customerHome' && <CustomerHome setCurrentPage={setCurrentPage} />}
      {currentPage === 'serviceSelection' && <ServiceSelection setCurrentPage={setCurrentPage} />}
    </>
  )
}

export default App