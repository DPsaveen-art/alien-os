export default function Dashboard() {
  return (
    <div>
      <h1 className="text-3xl font-bold text-green-400 mb-2">ANOMALY RESEARCH DASHBOARD</h1>
      <p className="text-gray-400 mb-8">Secure Terminal for Classified Investigation Management</p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <div className="alien-panel p-6 rounded-lg">
          <h3 className="text-lg font-semibold text-green-400 mb-2">System Status</h3>
          <p className="text-gray-300 text-sm">All systems operational</p>
          <div className="mt-4 text-xs text-green-400">
            ● DATABASE ONLINE<br/>
            ● SECURITY PROTOCOLS ACTIVE<br/>
            ● ENCRYPTION ENABLED
          </div>
        </div>
        
        <div className="alien-panel p-6 rounded-lg">
          <h3 className="text-lg font-semibold text-cyan-400 mb-2">Recent Activity</h3>
          <p className="text-gray-300 text-sm">No recent investigations</p>
          <div className="mt-4 text-xs text-gray-500">
            Last login: Current session<br/>
            Clearance Level: 4
          </div>
        </div>
        
        <div className="alien-panel p-6 rounded-lg">
          <h3 className="text-lg font-semibold text-yellow-400 mb-2">Alert Status</h3>
          <p className="text-gray-300 text-sm">No active alerts</p>
          <div className="mt-4 text-xs text-gray-500">
            Monitoring: 24/7<br/>
            Threat Level: Minimal
          </div>
        </div>
      </div>
    </div>
  )
}
