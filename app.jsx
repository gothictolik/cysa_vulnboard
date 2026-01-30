import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  ShieldAlert, 
  ExternalLink, 
  BarChart3, 
  AlertTriangle, 
  Calendar, 
  Filter,
  ChevronLeft,
  ChevronRight,
  Info,
  Download,
  Database
} from 'lucide-react';

// --- Components ---

const StatCard = ({ title, value, icon: Icon, colorClass }) => (
  <div className="bg-white dark:bg-slate-800 p-6 rounded-xl shadow-sm border border-slate-200 dark:border-slate-700 flex items-center space-x-4">
    <div className={`p-3 rounded-lg ${colorClass}`}>
      <Icon size={24} className="text-white" />
    </div>
    <div>
      <p className="text-sm text-slate-500 dark:text-slate-400 font-medium">{title}</p>
      <p className="text-2xl font-bold text-slate-900 dark:text-white">{value}</p>
    </div>
  </div>
);

const VulnerabilityModal = ({ vuln, isOpen, onClose }) => {
  if (!isOpen || !vuln) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm" onClick={onClose}>
      <div 
        className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200"
        onClick={e => e.stopPropagation()}
      >
        <div className="bg-indigo-600 p-6 text-white flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold">{vuln.cveID}</h2>
            <p className="text-indigo-100">{vuln.vendorProject} - {vuln.product}</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/10 rounded-full transition-colors">
            <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path d="M6 18L18 6M6 6l12 12"></path></svg>
          </button>
        </div>
        <div className="p-8 space-y-6 max-h-[70vh] overflow-y-auto">
          <section>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-2">Description</h3>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed">{vuln.shortDescription}</p>
          </section>
          
          <div className="grid grid-cols-2 gap-6">
            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-2">Vulnerability Name</h3>
              <p className="text-slate-900 dark:text-white font-medium">{vuln.vulnerabilityName}</p>
            </section>
            <section>
              <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400 mb-2">Required Action</h3>
              <p className="text-slate-900 dark:text-white font-medium">{vuln.requiredAction}</p>
            </section>
          </div>

          <div className="grid grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
            <div>
              <p className="text-xs text-slate-400 mb-1">Date Added to Catalog</p>
              <div className="flex items-center text-slate-900 dark:text-white">
                <Calendar size={16} className="mr-2 text-indigo-500" />
                {vuln.dateAdded}
              </div>
            </div>
            <div>
              <p className="text-xs text-slate-400 mb-1">Due Date for Action</p>
              <div className="flex items-center text-slate-900 dark:text-white">
                <AlertTriangle size={16} className="mr-2 text-amber-500" />
                {vuln.dueDate}
              </div>
            </div>
          </div>

          <div className="pt-6">
            <a 
              href={vuln.notes} 
              target="_blank" 
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center w-full py-3 px-4 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-900 dark:text-white rounded-lg font-semibold transition-colors"
            >
              <ExternalLink size={18} className="mr-2" />
              View Official NIST/CISA Notes
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};

export default function App() {
  const [data, setData] = useState({ vulnerabilities: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedVuln, setSelectedVuln] = useState(null);
  const itemsPerPage = 10;

  useEffect(() => {
    const fetchData = async () => {
      try {
        const targetUrl = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json';
        // Using a CORS proxy for the preview environment
        const proxyUrl = `https://api.allorigins.win/raw?url=${encodeURIComponent(targetUrl)}`;
        
        const response = await fetch(proxyUrl);
        if (!response.ok) throw new Error('Failed to fetch data from CISA feed via proxy.');
        
        const json = await response.json();
        setData(json);
        setLoading(false);
      } catch (err) {
        console.error("Fetch error:", err);
        setError("Could not load the CISA feed. This is usually due to CORS restrictions or a temporary network issue.");
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const filteredVulnerabilities = useMemo(() => {
    return (data.vulnerabilities || []).filter(v => 
      v.cveID.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.vendorProject.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.product.toLowerCase().includes(searchTerm.toLowerCase()) ||
      v.vulnerabilityName.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [data.vulnerabilities, searchTerm]);

  const stats = useMemo(() => {
    if (!data.vulnerabilities || data.vulnerabilities.length === 0) return null;
    
    const sorted = [...data.vulnerabilities].sort((a, b) => new Date(b.dateAdded) - new Date(a.dateAdded));
    
    const vendorMap = {};
    data.vulnerabilities.forEach(v => {
      vendorMap[v.vendorProject] = (vendorMap[v.vendorProject] || 0) + 1;
    });
    const topVendor = Object.entries(vendorMap).sort((a, b) => b[1] - a[1])[0];

    return {
      total: data.vulnerabilities.length,
      latest: sorted[0].cveID,
      topVendor: topVendor[0],
      topVendorCount: topVendor[1]
    };
  }, [data.vulnerabilities]);

  const totalPages = Math.ceil(filteredVulnerabilities.length / itemsPerPage);
  const currentItems = filteredVulnerabilities.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center space-y-4">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-slate-500 animate-pulse font-medium">Fetching CISA Vulnerability Feed...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center p-4">
        <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl max-w-md text-center border border-slate-200 dark:border-slate-800 shadow-xl">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="text-red-600 dark:text-red-400" size={32} />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white mb-2">Connection Blocked</h2>
          <p className="text-slate-600 dark:text-slate-400 mb-6 text-sm leading-relaxed">
            {error} 
            <br/><br/>
            <span className="italic text-xs">Note: CISA's servers often block direct requests from preview browsers. The proxy is now active to resolve this.</span>
          </p>
          <button 
            onClick={() => window.location.reload()}
            className="w-full px-6 py-3 bg-indigo-600 text-white rounded-xl font-semibold hover:bg-indigo-700 transition-colors shadow-lg shadow-indigo-500/20"
          >
            Retry Connection
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 font-sans selection:bg-indigo-100 selection:text-indigo-900">
      
      {/* Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-40 backdrop-blur-md bg-white/80 dark:bg-slate-900/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="bg-indigo-600 p-2 rounded-lg shadow-inner">
              <ShieldAlert className="text-white" size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">CISA KEV Monitor</h1>
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Real-time Threat Intelligence</p>
            </div>
          </div>
          <div className="hidden md:flex items-center space-x-4">
            <div className="flex items-center px-3 py-1 bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 rounded-full text-xs font-semibold border border-green-100 dark:border-green-900/30">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
              Feed Live: {data.dateReleased || 'Updated'}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        
        {/* Top Stats */}
        {stats && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard 
              title="Known Vulnerabilities" 
              value={stats.total} 
              icon={Database} 
              colorClass="bg-indigo-500" 
            />
            <StatCard 
              title="Latest Entry" 
              value={stats.latest} 
              icon={AlertTriangle} 
              colorClass="bg-rose-500" 
            />
            <StatCard 
              title="Most Impacted Vendor" 
              value={stats.topVendor} 
              icon={BarChart3} 
              colorClass="bg-amber-500" 
            />
            <StatCard 
              title="Vulnerability Count" 
              value={stats.topVendorCount} 
              icon={Info} 
              colorClass="bg-blue-500" 
            />
          </div>
        )}

        {/* Search & Actions */}
        <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:max-w-md group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-indigo-500 transition-colors" size={20} />
            <input 
              type="text" 
              placeholder="Search by CVE ID, Vendor, or Product..." 
              className="w-full pl-10 pr-4 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center space-x-2 w-full md:w-auto">
            <button 
              onClick={() => {
                const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = 'cisa-kev-data.json';
                a.click();
              }}
              className="flex-1 md:flex-none flex items-center justify-center space-x-2 px-4 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all shadow-lg shadow-indigo-500/20 text-sm font-medium active:scale-95"
            >
              <Download size={18} />
              <span>Export Feed</span>
            </button>
          </div>
        </div>

        {/* Table Section */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">CVE ID</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Vendor & Product</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Vulnerability Name</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500">Added Date</th>
                  <th className="px-6 py-4 text-xs font-bold uppercase tracking-wider text-slate-500 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {currentItems.length > 0 ? currentItems.map((vuln) => (
                  <tr 
                    key={vuln.cveID} 
                    className="hover:bg-indigo-50/30 dark:hover:bg-indigo-900/10 transition-colors cursor-pointer group"
                    onClick={() => setSelectedVuln(vuln)}
                  >
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 dark:bg-indigo-900/40 text-indigo-700 dark:text-indigo-300">
                        {vuln.cveID}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{vuln.vendorProject}</span>
                        <span className="text-xs text-slate-500">{vuln.product}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm line-clamp-1 max-w-xs text-slate-600 dark:text-slate-400">
                        {vuln.vulnerabilityName}
                      </p>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center text-sm text-slate-500">
                        <Calendar size={14} className="mr-1.5 opacity-50" />
                        {vuln.dateAdded}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button className="p-2 text-slate-400 hover:text-indigo-500 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded-lg transition-all opacity-0 group-hover:opacity-100">
                        <ExternalLink size={18} />
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="5" className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center">
                        <div className="bg-slate-100 dark:bg-slate-800 p-4 rounded-full mb-4">
                          <Search size={32} className="text-slate-400" />
                        </div>
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-white">No vulnerabilities found</h3>
                        <p className="text-slate-500 max-w-xs mt-1">Try adjusting your search terms or filters to find what you're looking for.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/30 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Showing <span className="font-medium">{(currentPage - 1) * itemsPerPage + 1}</span> to <span className="font-medium">{Math.min(currentPage * itemsPerPage, filteredVulnerabilities.length)}</span> of <span className="font-medium">{filteredVulnerabilities.length}</span> entries
              </p>
              <div className="flex space-x-2">
                <button 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-30 hover:bg-white dark:hover:bg-slate-800 transition-colors"
                >
                  <ChevronLeft size={20} />
                </button>
                <div className="flex items-center px-4 text-sm font-semibold">
                  Page {currentPage} of {totalPages}
                </div>
                <button 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg disabled:opacity-30 hover:bg-white dark:hover:bg-slate-800 transition-colors"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-t border-slate-200 dark:border-slate-800 mt-12">
        <div className="flex flex-col md:flex-row justify-between items-center text-slate-500 text-sm">
          <p>© 2024 Cybersecurity & Infrastructure Security Agency (CISA) Feed Integration</p>
          <div className="flex space-x-6 mt-4 md:mt-0 font-medium">
            <a href="https://www.cisa.gov/known-exploited-vulnerabilities-catalog" target="_blank" className="hover:text-indigo-500 transition-colors">Catalog Info</a>
            <p>Data Version: {data.catalogVersion || 'N/A'}</p>
          </div>
        </div>
      </footer>

      <VulnerabilityModal 
        vuln={selectedVuln} 
        isOpen={!!selectedVuln} 
        onClose={() => setSelectedVuln(null)} 
      />
    </div>
  );
}