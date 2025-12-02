import React, { useState, useEffect, useRef } from 'react';
import { processApplication, runIterativeWriterLoop, fileToBase64 } from './services/gemini';
import { saveAnalysis, getHistory, clearHistory } from './services/storage';
import { ResumeAnalysis, AgentStatus } from './types';
import { MemorySidebar } from './components/MemorySidebar';
import { AnalysisView } from './components/AnalysisView';
import { TailoredResumeModal } from './components/TailoredResumeModal';
import { Upload, FileText, Loader2, PlayCircle, Menu, X, Bot, Sparkles } from 'lucide-react';

const App: React.FC = () => {
  const [history, setHistory] = useState<ResumeAnalysis[]>([]);
  const [currentAnalysis, setCurrentAnalysis] = useState<ResumeAnalysis | null>(null);
  
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState('');
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGeneratingResume, setIsGeneratingResume] = useState(false);
  const [generationStatus, setGenerationStatus] = useState("Initializing...");
  const [showTailoredModal, setShowTailoredModal] = useState(false);
  
  const [statusMessage, setStatusMessage] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false); // Mobile sidebar toggle

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setHistory(getHistory());
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleRunAnalysis = async () => {
    if (!file || !jobDescription.trim()) return;

    setIsProcessing(true);
    setCurrentAnalysis(null);
    setStatusMessage("Initializing agents...");

    try {
      const result = await processApplication(file, jobDescription, (msg) => {
        setStatusMessage(msg);
      });
      
      setCurrentAnalysis(result);
      saveAnalysis(result);
      setHistory(getHistory());
      setStatusMessage("");
    } catch (error) {
      console.error(error);
      setStatusMessage("Error: Failed to process. Please check your API key and try again.");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleGenerateTailoredResume = async () => {
    if (!currentAnalysis || !file || !jobDescription) return;

    setIsGeneratingResume(true);
    setGenerationStatus("Initializing Writer Agent...");

    try {
      // If we already have it in memory, just show it
      if (currentAnalysis.tailoredContent) {
        setShowTailoredModal(true);
        setIsGeneratingResume(false);
        return;
      }

      // Otherwise, call the iterative loop agent
      const base64 = await fileToBase64(file);
      
      const { content, score } = await runIterativeWriterLoop(
        base64, 
        jobDescription,
        (msg) => setGenerationStatus(msg)
      );
      
      // Update local state and storage
      const updatedAnalysis: ResumeAnalysis = { 
        ...currentAnalysis, 
        tailoredContent: content,
        tailoredScore: score
      };
      
      setCurrentAnalysis(updatedAnalysis);
      saveAnalysis(updatedAnalysis); // Updates the record in storage
      setHistory(getHistory());
      
      setShowTailoredModal(true);
    } catch (e) {
      console.error("Failed to generate tailored resume", e);
      alert("Failed to generate tailored resume. Please try again.");
    } finally {
      setIsGeneratingResume(false);
    }
  };

  const loadFromHistory = (item: ResumeAnalysis) => {
    setCurrentAnalysis(item);
    // If loading from history, we might not have the original File object to re-run tailored agent if it wasn't saved.
    // Ideally, we'd persist the tailored content.
    if (window.innerWidth < 768) setSidebarOpen(false);
  };

  const handleClearHistory = () => {
    clearHistory();
    setHistory([]);
    setCurrentAnalysis(null);
  };

  return (
    <div className="flex h-screen bg-slate-50 overflow-hidden">
      
      {/* Sidebar - Desktop */}
      <div className="hidden md:block h-full">
        <MemorySidebar 
          history={history} 
          onSelect={loadFromHistory} 
          onClear={handleClearHistory} 
          selectedId={currentAnalysis?.id}
        />
      </div>

      {/* Sidebar - Mobile Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex md:hidden">
          <div className="w-80 h-full">
             <MemorySidebar 
                history={history} 
                onSelect={loadFromHistory} 
                onClear={handleClearHistory}
                selectedId={currentAnalysis?.id}
             />
          </div>
          <div className="flex-1 bg-black/50 backdrop-blur-sm" onClick={() => setSidebarOpen(false)}></div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col h-full overflow-hidden relative">
        
        {/* Top Navigation */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 flex-shrink-0 z-10">
          <div className="flex items-center gap-3">
            <button className="md:hidden p-2 -ml-2 text-slate-500" onClick={() => setSidebarOpen(true)}>
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-indigo-600">
               <Bot className="w-6 h-6" />
               <span className="font-bold text-lg tracking-tight text-slate-900">ResumeAI <span className="text-indigo-600">Architect</span></span>
            </div>
          </div>
          <div className="flex items-center gap-4">
             <button 
               onClick={() => {
                 setFile(null); 
                 setJobDescription(''); 
                 setCurrentAnalysis(null);
               }}
               className="text-sm font-medium text-slate-500 hover:text-indigo-600 transition-colors flex items-center"
             >
               <Sparkles className="w-4 h-4 mr-1.5" />
               New Analysis
             </button>
          </div>
        </header>

        {/* Scrollable Area */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 relative">
          
          {!currentAnalysis && !isProcessing && (
            <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in zoom-in-95 duration-500 mt-10">
              
              <div className="text-center space-y-2 mb-10">
                <h2 className="text-3xl font-bold text-slate-900">Optimize your career path</h2>
                <p className="text-slate-500">
                  Upload your resume and a job description. Our multi-agent system will grade your fit, 
                  analyze market data, and provide tailored advice.
                </p>
              </div>

              {/* Upload Card */}
              <div className="bg-white p-8 rounded-xl shadow-sm border border-slate-200 transition-all hover:shadow-md">
                <div className="space-y-6">
                  
                  {/* File Input */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">1. Upload Resume (PDF)</label>
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-lg p-8 flex flex-col items-center justify-center cursor-pointer transition-colors
                        ${file ? 'border-indigo-300 bg-indigo-50/50' : 'border-slate-300 hover:border-indigo-400 hover:bg-slate-50'}`}
                    >
                      <input 
                        type="file" 
                        accept="application/pdf" 
                        ref={fileInputRef}
                        className="hidden" 
                        onChange={handleFileUpload}
                      />
                      {file ? (
                        <>
                          <FileText className="w-10 h-10 text-indigo-600 mb-3" />
                          <p className="text-sm font-medium text-slate-900">{file.name}</p>
                          <p className="text-xs text-slate-500 mt-1">{(file.size / 1024 / 1024).toFixed(2)} MB</p>
                        </>
                      ) : (
                        <>
                          <Upload className="w-10 h-10 text-slate-400 mb-3" />
                          <p className="text-sm font-medium text-slate-600">Click to upload PDF</p>
                          <p className="text-xs text-slate-400 mt-1">Max 20MB</p>
                        </>
                      )}
                    </div>
                  </div>

                  {/* JD Input */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-2">2. Paste Job Description</label>
                    <textarea 
                      className="w-full h-40 rounded-lg border border-slate-300 p-3 text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 transition-shadow resize-none"
                      placeholder="Paste the full job description here..."
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                    ></textarea>
                  </div>

                  <button
                    disabled={!file || !jobDescription}
                    onClick={handleRunAnalysis}
                    className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-medium rounded-lg shadow-sm transition-all flex items-center justify-center gap-2 text-sm"
                  >
                    <PlayCircle className="w-5 h-5" />
                    Start Multi-Agent Analysis
                  </button>

                </div>
              </div>
            </div>
          )}

          {/* Loading State */}
          {isProcessing && (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/80 backdrop-blur-sm z-20">
               <div className="w-16 h-16 relative">
                 <div className="absolute inset-0 border-4 border-slate-200 rounded-full"></div>
                 <div className="absolute inset-0 border-4 border-indigo-600 rounded-full border-t-transparent animate-spin"></div>
               </div>
               <h3 className="mt-6 font-semibold text-lg text-slate-800">AI Agents Working</h3>
               <p className="text-slate-500 mt-2 text-sm animate-pulse">{statusMessage}</p>
               
               {/* Visualizer of steps */}
               <div className="mt-8 flex gap-3">
                 <div className={`h-2 w-2 rounded-full ${statusMessage.includes("Analyst") ? 'bg-indigo-600 animate-bounce' : 'bg-slate-300'}`}></div>
                 <div className={`h-2 w-2 rounded-full ${statusMessage.includes("Researcher") ? 'bg-indigo-600 animate-bounce delay-100' : 'bg-slate-300'}`}></div>
                 <div className={`h-2 w-2 rounded-full ${statusMessage.includes("Synthesizing") ? 'bg-indigo-600 animate-bounce delay-200' : 'bg-slate-300'}`}></div>
               </div>
            </div>
          )}

          {/* Results View */}
          {currentAnalysis && !isProcessing && (
            <div className="max-w-5xl mx-auto pb-10">
              <AnalysisView 
                data={currentAnalysis} 
                onGenerateTailoredResume={handleGenerateTailoredResume}
                isGeneratingResume={isGeneratingResume}
              />
            </div>
          )}

        </main>
      </div>

      {/* Generating Overlay (Loop Agent) */}
      {isGeneratingResume && !showTailoredModal && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm">
           <div className="bg-white p-6 rounded-xl shadow-xl max-w-sm w-full text-center">
             <div className="mx-auto w-12 h-12 border-4 border-indigo-100 border-t-indigo-600 rounded-full animate-spin mb-4"></div>
             <h3 className="font-bold text-slate-800 mb-1">Tailoring Resume</h3>
             <p className="text-sm text-slate-500 animate-pulse">{generationStatus}</p>
             <div className="mt-4 text-xs text-slate-400">
               Iteratively refining against job criteria...
             </div>
           </div>
        </div>
      )}

      {/* Modal for Tailored Resume */}
      {showTailoredModal && currentAnalysis?.tailoredContent && (
        <TailoredResumeModal 
          content={currentAnalysis.tailoredContent} 
          score={currentAnalysis.tailoredScore}
          onClose={() => setShowTailoredModal(false)} 
        />
      )}

    </div>
  );
};

export default App;