import React, { useState } from 'react';
import { ResumeAnalysis } from '../types';
import { Clock, Trash2, BrainCircuit } from 'lucide-react';

interface Props {
  history: ResumeAnalysis[];
  onSelect: (item: ResumeAnalysis) => void;
  onClear: () => void;
  selectedId?: string;
}

export const MemorySidebar: React.FC<Props> = ({ history, onSelect, onClear, selectedId }) => {
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  const handleClearClick = () => {
    if (isConfirmingClear) {
      onClear();
      setIsConfirmingClear(false);
    } else {
      setIsConfirmingClear(true);
      // Reset confirmation after 3 seconds if not clicked
      setTimeout(() => setIsConfirmingClear(false), 3000);
    }
  };

  return (
    <div className="w-full md:w-80 bg-white border-r border-slate-200 h-full flex flex-col">
      <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center gap-2">
        <BrainCircuit className="w-5 h-5 text-indigo-600" />
        <h2 className="font-semibold text-slate-800">Memory Bank</h2>
        <span className="text-xs bg-slate-200 px-2 py-0.5 rounded-full ml-auto text-slate-600">
          {history.length}
        </span>
      </div>

      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {history.length === 0 ? (
          <div className="text-center py-10 text-slate-400 text-sm">
            No analysis history found.
          </div>
        ) : (
          history.map((item) => (
            <button
              key={item.id}
              onClick={() => onSelect(item)}
              className={`w-full text-left p-3 rounded-lg border transition-all duration-200 group relative
                ${selectedId === item.id 
                  ? 'border-indigo-500 bg-indigo-50 shadow-sm' 
                  : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'
                }`}
            >
              <div className="flex justify-between items-start mb-1">
                <h3 className="font-medium text-slate-800 truncate pr-2 text-sm" title={item.jobTitle}>
                  {item.jobTitle || "Untitled Position"}
                </h3>
                <span className={`text-xs font-bold px-1.5 py-0.5 rounded ${
                  item.overallScore >= 80 ? 'bg-green-100 text-green-700' :
                  item.overallScore >= 60 ? 'bg-yellow-100 text-yellow-700' :
                  'bg-red-100 text-red-700'
                }`}>
                  {item.overallScore}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate mb-2">{item.companyName}</p>
              
              <div className="flex items-center text-[10px] text-slate-400">
                <Clock className="w-3 h-3 mr-1" />
                {new Date(item.timestamp).toLocaleDateString()}
              </div>
            </button>
          ))
        )}
      </div>

      <div className="p-4 border-t border-slate-200 bg-slate-50">
        <button 
          onClick={handleClearClick}
          className={`flex items-center justify-center w-full text-xs py-2 rounded transition-all duration-200 
            ${isConfirmingClear 
              ? 'bg-red-600 text-white hover:bg-red-700 font-bold' 
              : 'text-red-500 hover:text-red-700 hover:bg-red-50'}`}
        >
          <Trash2 className={`w-3 h-3 mr-1.5 ${isConfirmingClear ? 'animate-bounce' : ''}`} />
          {isConfirmingClear ? "Confirm Delete All?" : "Clear Memory"}
        </button>
      </div>
    </div>
  );
};