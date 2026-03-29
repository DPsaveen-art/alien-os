import { Outlet, useLocation } from 'react-router-dom'

export default function Layout() {
  const location = useLocation()

  const isActiveNav = (path: string) => {
    if (path === '/' && location.pathname === '/') return true
    if (path !== '/' && location.pathname.startsWith(path)) return true
    return false
  }

  return (
    <div className="flex h-screen bg-gray-950 text-gray-100">
      {/* Sidebar */}
      <aside className="w-64 alien-sidebar">
        <div className="p-4">
          <h1 className="text-xl font-bold text-green-400">ANOMALY RESEARCH</h1>
          <p className="text-xs text-gray-500 mt-1">Classified Database System</p>
        </div>
        <nav className="px-4 pb-4">
          <ul className="space-y-1">
            <li><a href="/" className={`block px-3 py-2 text-sm font-medium rounded-md alien-nav-item ${isActiveNav('/') && location.pathname === '/' ? 'active' : ''}`}>Dashboard</a></li>
            <li><a href="/search" className={`block px-3 py-2 text-sm font-medium rounded-md alien-nav-item ${isActiveNav('/search') ? 'active' : ''}`}>Search</a></li>
            <li><a href="/import" className={`block px-3 py-2 text-sm font-medium rounded-md alien-nav-item ${isActiveNav('/import') ? 'active' : ''}`}>Import</a></li>
            <li><a href="/cases" className={`block px-3 py-2 text-sm font-medium rounded-md alien-nav-item ${isActiveNav('/cases') ? 'active' : ''}`}>Cases</a></li>
            <li><a href="/claims" className={`block px-3 py-2 text-sm font-medium rounded-md alien-nav-item ${isActiveNav('/claims') ? 'active' : ''}`}>Claims</a></li>
            <li><a href="/sources" className={`block px-3 py-2 text-sm font-medium rounded-md alien-nav-item ${isActiveNav('/sources') ? 'active' : ''}`}>Sources</a></li>
            <li><a href="/evidence" className={`block px-3 py-2 text-sm font-medium rounded-md alien-nav-item ${isActiveNav('/evidence') ? 'active' : ''}`}>Evidence</a></li>
            <li><a href="/people" className={`block px-3 py-2 text-sm font-medium rounded-md alien-nav-item ${isActiveNav('/people') ? 'active' : ''}`}>People</a></li>
            <li><a href="/notes" className={`block px-3 py-2 text-sm font-medium rounded-md alien-nav-item ${isActiveNav('/notes') ? 'active' : ''}`}>Notes</a></li>
            <li><a href="/compare" className={`block px-3 py-2 text-sm font-medium rounded-md alien-nav-item ${isActiveNav('/compare') ? 'active' : ''}`}>Compare</a></li>
            <li><a href="/data-tools" className={`block px-3 py-2 text-sm font-medium rounded-md alien-nav-item ${isActiveNav('/data-tools') ? 'active' : ''}`}>Data Tools</a></li>
          </ul>
        </nav>
      </aside>

      {/* Main content area */}
      <div className="flex-1 flex flex-col">
        {/* Header */}
        <header className="h-16 alien-header px-6 flex items-center justify-between">
          <h2 className="text-lg font-medium text-green-400">Secure Research Terminal</h2>
          <div className="text-xs text-gray-500">
            LEVEL 4 CLEARANCE // SYSTEM ACTIVE
          </div>
        </header>

        {/* Main content */}
        <main className="flex-1 overflow-auto p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
