import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import './AppLayout.css'

export function AppLayout() {
  return (
    <div className="app">
      <Sidebar />
      <div className="app__content">
        <Outlet />
      </div>
    </div>
  )
}
