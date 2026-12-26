import { Outlet } from 'react-router-dom'
import { ChatbotLauncher } from '../assistant/ChatbotLauncher'
import { Sidebar } from './Sidebar'
import './AppLayout.css'

export function AppLayout() {
  return (
    <div className="app app--chatbot">
      <Sidebar />
      <div className="app__content">
        <Outlet />
      </div>
      <ChatbotLauncher />
    </div>
  )
}
