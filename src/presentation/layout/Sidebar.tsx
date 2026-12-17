import { useState } from 'react'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../application/AuthContext'
import { ActionSheet } from '../components/ActionSheet'
import { LOGOUT_ICON, MORE_ICON, NAV_ITEMS } from './navItems'
import './Sidebar.css'

const STORAGE_KEY = 'sidebar-collapsed'

export function Sidebar() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [moreOpen, setMoreOpen] = useState(false)
  const secondary = NAV_ITEMS.filter((i) => !i.primary)
  const moreActive = secondary.some((i) => (i.to === '/' ? pathname === '/' : pathname.startsWith(i.to)))
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(STORAGE_KEY) === '1')

  function toggle() {
    setCollapsed((c) => {
      localStorage.setItem(STORAGE_KEY, c ? '0' : '1')
      return !c
    })
  }

  return (
    <aside className={`sidebar${collapsed ? ' sidebar--collapsed' : ''}`}>
      <div className="sidebar__top">
        {!collapsed && (
          <div className="sidebar__logo">
            <img src="/fidelis.png" alt="" height="48" />
            <span>FIDELIS</span>
          </div>
        )}
        <button
          type="button"
          className="sidebar__toggle"
          onClick={toggle}
          aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}
          aria-expanded={!collapsed}
        >
          {collapsed ? '►' : '◄'}
        </button>
      </div>

      <nav className="sidebar__nav" aria-label="Menu principal">
        <ul>
          {NAV_ITEMS.map((item) => (
            <li key={item.to} className={item.primary ? undefined : 'sidebar__item--secondary'}>
              <NavLink to={item.to} end={item.to === '/'} className="sidebar__link" title={item.label}>
                {item.icon}
                <span className="sidebar__text">{item.label}</span>
              </NavLink>
            </li>
          ))}
          {/* No mobile, o que não é aba fixa (e o "Sair") fica atrás do "Mais". */}
          <li className="sidebar__more-mobile">
            <button type="button" className={`sidebar__link${moreActive ? ' active' : ''}`} onClick={() => setMoreOpen(true)}>
              {MORE_ICON}
              <span className="sidebar__text">Mais</span>
            </button>
          </li>
        </ul>
      </nav>

      <div className="sidebar__footer">
        {user && !collapsed && (
          <NavLink to="/perfil" className="sidebar__user" title={`Meu perfil · ${user.email}`}>
            {user.pictureUrl && <img src={user.pictureUrl} alt="" width="32" height="32" referrerPolicy="no-referrer" />}
            <span>{user.name}</span>
          </NavLink>
        )}
        <button type="button" className="sidebar__link" onClick={logout} title="Sair">
          {LOGOUT_ICON}
          <span className="sidebar__text">Sair</span>
        </button>
      </div>
      <ActionSheet open={moreOpen} title="Mais opções" onClose={() => setMoreOpen(false)}
        actions={[
          ...secondary.map((i) => ({ label: i.label, onSelect: () => navigate(i.to) })),
          { label: 'Sair', destructive: true, onSelect: () => void logout() },
        ]} />
    </aside>
  )
}
