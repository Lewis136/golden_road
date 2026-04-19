// app/resources/page.tsx
import { FileText, Download } from 'lucide-react';

export default function ResourcesPage() {
  const documents = [
    { title: "Nexus Bitcoin ETF Factsheet", date: "Apr 2026", size: "1.2 MB" },
    { title: "Prospectus & Risk Disclosure", date: "Mar 2026", size: "4.5 MB" },
    { title: "Quarterly Market Outlook", date: "Jan 2026", size: "2.8 MB" },
    { title: "Custody & Security Architecture", date: "Feb 2026", size: "0.9 MB" },
  ];

  return (
    <div className="min-h-screen bg-[#050505] text-white p-8 md:p-24">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold mb-2">Institutional Resources</h1>
        <p className="text-gray-500 mb-12">Official documents, regulatory filings, and educational materials.</p>

        <div className="grid gap-4">
          {documents.map((doc, i) => (
            <div key={i} className="group bg-[#0f0f0f] border border-white/5 p-6 rounded-3xl flex justify-between items-center hover:border-blue-500/50 transition-all cursor-pointer">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-blue-500/10 rounded-2xl text-blue-500">
                  <FileText className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="font-bold group-hover:text-blue-400 transition-colors">{doc.title}</h3>
                  <p className="text-xs text-gray-500 mt-1 uppercase tracking-widest">{doc.date} • {doc.size}</p>
                </div>
              </div>
              <Download className="w-5 h-5 text-gray-600 group-hover:text-white transition-colors" />
            </div>
          ))}
        </div>

        <div className="mt-16 p-8 bg-blue-600 rounded-[2.5rem] flex flex-col md:flex-row justify-between items-center gap-6">
          <div>
            <h2 className="text-2xl font-bold italic">Need dedicated support?</h2>
            <p className="text-blue-100 text-sm">Our institutional team is available 24/7 for tailored inquiries.</p>
          </div>
          <button className="bg-white text-blue-600 px-8 py-4 rounded-2xl font-bold hover:scale-105 transition-transform shrink-0">
            Contact Relations
          </button>
        </div>
      </div>
    </div>
  );
}
