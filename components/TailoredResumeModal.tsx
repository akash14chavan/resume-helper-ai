import React, { useRef } from 'react';
import ReactMarkdown from 'react-markdown';
import { X, Copy, Download, Check, Printer, TrendingUp } from 'lucide-react';

interface Props {
  content: string;
  score?: number;
  onClose: () => void;
}

export const TailoredResumeModal: React.FC<Props> = ({ content, score, onClose }) => {
  const [copied, setCopied] = React.useState(false);
  const contentRef = useRef<HTMLDivElement>(null);

  const handleCopy = () => {
    navigator.clipboard.writeText(content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadMD = () => {
    const element = document.createElement("a");
    const file = new Blob([content], {type: 'text/markdown'});
    element.href = URL.createObjectURL(file);
    element.download = "tailored_resume.md";
    document.body.appendChild(element);
    element.click();
    document.body.removeChild(element);
  };

  const handleExportPDF = () => {
    if (!contentRef.current) return;

    const resumeHtml = contentRef.current.innerHTML;
    const printWindow = window.open('', '_blank');

    if (printWindow) {
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Resume - Export</title>
            <link href="https://fonts.googleapis.com/css2?family=Merriweather:wght@300;400;700&family=Open+Sans:wght@400;600;700&display=swap" rel="stylesheet">
            <style>
              @page {
                size: A4;
                margin: 20mm;
              }
              body {
                font-family: 'Merriweather', serif;
                color: #1e293b;
                line-height: 1.6;
                font-size: 11pt;
                max-width: 210mm;
                margin: 0 auto;
                padding: 20px;
              }
              /* Professional Resume Styling */
              h1 {
                font-family: 'Open Sans', sans-serif;
                font-size: 24pt;
                font-weight: 700;
                text-transform: uppercase;
                color: #0f172a;
                margin-bottom: 5px;
                border-bottom: 2px solid #0f172a;
                padding-bottom: 10px;
                letter-spacing: 0.5px;
              }
              h2 {
                font-family: 'Open Sans', sans-serif;
                font-size: 14pt;
                font-weight: 700;
                text-transform: uppercase;
                color: #334155;
                margin-top: 20px;
                margin-bottom: 10px;
                border-bottom: 1px solid #cbd5e1;
                padding-bottom: 4px;
              }
              h3 {
                font-family: 'Open Sans', sans-serif;
                font-size: 12pt;
                font-weight: 600;
                color: #0f172a;
                margin-top: 15px;
                margin-bottom: 2px;
              }
              p {
                margin-bottom: 8px;
              }
              ul {
                padding-left: 20px;
                margin-bottom: 10px;
              }
              li {
                margin-bottom: 4px;
              }
              a {
                color: #2563eb;
                text-decoration: none;
              }
              strong {
                font-weight: 700;
                color: #0f172a;
              }
              /* Print Specifics */
              @media print {
                body {
                  padding: 0;
                  -webkit-print-color-adjust: exact;
                }
              }
            </style>
          </head>
          <body>
            ${resumeHtml}
          </body>
        </html>
      `);
      printWindow.document.close();
      printWindow.focus();
      // Small delay to ensure styles load
      setTimeout(() => {
        printWindow.print();
        printWindow.close();
      }, 500);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white w-full max-w-4xl h-[90vh] rounded-xl shadow-2xl flex flex-col animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="p-4 border-b border-slate-200 flex flex-col sm:flex-row items-start sm:items-center justify-between bg-slate-50 rounded-t-xl flex-shrink-0 gap-4">
          <div className="flex items-center gap-3">
             <div className="bg-indigo-100 p-2 rounded-lg">
               <Copy className="w-5 h-5 text-indigo-600" />
             </div>
             <div>
               <h3 className="font-bold text-slate-800 flex items-center gap-2">
                 Tailored Resume Version
                 {score !== undefined && (
                    <span className={`text-xs px-2 py-0.5 rounded-full border ${
                        score >= 80 ? 'bg-green-100 text-green-700 border-green-200' :
                        score >= 60 ? 'bg-amber-100 text-amber-700 border-amber-200' :
                        'bg-red-100 text-red-700 border-red-200'
                    } flex items-center gap-1`}>
                       <TrendingUp className="w-3 h-3" /> {score}% Match
                    </span>
                 )}
               </h3>
               <p className="text-xs text-slate-500">Optimized for keywords and role alignment</p>
             </div>
          </div>
          <div className="flex items-center gap-2 self-end sm:self-auto">
            <button 
              onClick={handleCopy}
              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg flex items-center gap-1.5 transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-green-600" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? "Copied" : "Copy Text"}
            </button>
            <button 
              onClick={handleDownloadMD}
              className="hidden sm:flex px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 rounded-lg items-center gap-1.5 transition-colors"
            >
              <Download className="w-3.5 h-3.5" />
              MD
            </button>
            <button 
              onClick={handleExportPDF}
              className="px-3 py-1.5 text-xs font-medium bg-indigo-600 border border-indigo-600 text-white hover:bg-indigo-700 rounded-lg flex items-center gap-1.5 transition-colors shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              Export PDF
            </button>
            <button 
              onClick={onClose}
              className="p-2 hover:bg-slate-200 rounded-full transition-colors ml-2"
            >
              <X className="w-5 h-5 text-slate-500" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-8 bg-white" ref={contentRef}>
          <div className="prose prose-slate max-w-none prose-headings:text-slate-800 prose-p:text-slate-600 prose-li:text-slate-600">
             <ReactMarkdown>{content}</ReactMarkdown>
          </div>
        </div>

      </div>
    </div>
  );
};