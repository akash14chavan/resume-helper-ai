import React from 'react';
import { ResumeAnalysis } from '../types';
import ReactMarkdown from 'react-markdown';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { CheckCircle, AlertTriangle, TrendingUp, Search, DollarSign, MessageSquare, Award, Briefcase, Wand2, Gauge, PenTool, Feather } from 'lucide-react';

interface Props {
  data: ResumeAnalysis;
  onGenerateTailoredResume: () => void;
  isGeneratingResume: boolean;
}

export const AnalysisView: React.FC<Props> = ({ data, onGenerateTailoredResume, isGeneratingResume }) => {
  const chartData = [
    { name: 'Score', value: data.overallScore },
    { name: 'Gap', value: 100 - data.overallScore },
  ];

  const COLORS = data.overallScore >= 80 ? ['#22c55e', '#f1f5f9'] :
                 data.overallScore >= 60 ? ['#eab308', '#f1f5f9'] :
                 ['#ef4444', '#f1f5f9'];

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      
      {/* Header Card */}
      <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 flex flex-col md:flex-row gap-6 items-center">
        <div className="h-32 w-32 flex-shrink-0 relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={35}
                outerRadius={50}
                startAngle={90}
                endAngle={-270}
                dataKey="value"
                stroke="none"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(val: number) => val + '%'} />
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex items-center justify-center flex-col">
            <span className="text-2xl font-bold text-slate-800">{data.overallScore}</span>
            <span className="text-[10px] text-slate-400 uppercase tracking-wide">Score</span>
          </div>
        </div>

        <div className="flex-1 text-center md:text-left">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 mb-1">{data.jobTitle}</h1>
              <p className="text-slate-500 mb-4 text-sm font-medium">{data.companyName}</p>
              <div className="flex flex-wrap gap-2 justify-center md:justify-start">
                {data.skillsFound.slice(0, 5).map(skill => (
                  <span key={skill} className="px-2.5 py-1 bg-indigo-50 text-indigo-700 text-xs rounded-full border border-indigo-100">
                    {skill}
                  </span>
                ))}
                {data.skillsFound.length > 5 && (
                  <span className="px-2.5 py-1 bg-slate-100 text-slate-600 text-xs rounded-full">
                    +{data.skillsFound.length - 5} more
                  </span>
                )}
              </div>
            </div>
            
            <button
              onClick={onGenerateTailoredResume}
              disabled={isGeneratingResume}
              className="group flex items-center gap-2 px-4 py-2.5 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-all shadow-lg hover:shadow-xl disabled:opacity-70 disabled:cursor-not-allowed whitespace-nowrap"
            >
              {isGeneratingResume ? (
                <div className="animate-spin h-4 w-4 border-2 border-white/30 border-t-white rounded-full"></div>
              ) : (
                <Wand2 className="w-4 h-4 text-indigo-300 group-hover:text-white transition-colors" />
              )}
              {isGeneratingResume ? 'Optimizing...' : 'Generate Tailored Resume'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
        
        {/* Pros & Cons */}
        <div className="space-y-6">
          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
            <h3 className="font-semibold text-slate-800 mb-4 flex items-center">
              <CheckCircle className="w-4 h-4 text-green-500 mr-2" />
              Strengths
            </h3>
            <ul className="space-y-3">
              {data.pros.map((pro, i) => (
                <li key={i} className="flex items-start text-sm text-slate-600">
                  <div className="w-1.5 h-1.5 rounded-full bg-green-400 mt-1.5 mr-2 flex-shrink-0"></div>
                  {pro}
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
             <h3 className="font-semibold text-slate-800 mb-4 flex items-center">
              <AlertTriangle className="w-4 h-4 text-amber-500 mr-2" />
              Missing Critical Skills
            </h3>
            <div className="flex flex-wrap gap-2">
              {data.missingSkills.map((skill, i) => (
                <span key={i} className="px-3 py-1 bg-red-50 text-red-600 border border-red-100 rounded-md text-sm">
                  {skill}
                </span>
              ))}
              {data.missingSkills.length === 0 && <span className="text-sm text-slate-400 italic">No major skills missing!</span>}
            </div>
          </div>

          {/* Style & Clarity Section (New) */}
          {data.styleAnalysis && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200">
               <h3 className="font-semibold text-slate-800 mb-4 flex items-center">
                <PenTool className="w-4 h-4 text-blue-500 mr-2" />
                Style & Clarity Audit
              </h3>
              
              <div className="flex items-center gap-4 mb-4 pb-4 border-b border-slate-100">
                 <div className="flex flex-col items-center p-3 bg-blue-50 rounded-lg min-w-[80px]">
                    <span className="text-2xl font-bold text-blue-700">{data.styleAnalysis.readabilityScore}</span>
                    <span className="text-[10px] text-blue-400 uppercase">Readability</span>
                 </div>
                 <div className="flex-1">
                   <div className="flex items-center gap-2 mb-1">
                     <Feather className="w-3 h-3 text-slate-400" />
                     <span className="text-xs font-semibold text-slate-500 uppercase">Detected Tone</span>
                   </div>
                   <p className="text-sm font-medium text-slate-800">{data.styleAnalysis.tone}</p>
                 </div>
              </div>

              <div className="space-y-2">
                 <p className="text-xs font-semibold text-slate-500 uppercase mb-1">Suggested Improvements</p>
                 <ul className="space-y-2">
                   {data.styleAnalysis.improvements.map((item, i) => (
                     <li key={i} className="text-sm text-slate-600 flex items-start">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-300 mt-1.5 mr-2 flex-shrink-0"></span>
                        {item}
                     </li>
                   ))}
                 </ul>
              </div>
            </div>
          )}
        </div>

        {/* Market Insights (The Search Agent Output) */}
        <div className="space-y-6">
          <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-xl p-6 text-white shadow-md relative overflow-hidden">
             <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-indigo-500 opacity-10 rounded-full blur-3xl"></div>
             
             <h3 className="font-semibold text-indigo-100 mb-6 flex items-center">
               <Search className="w-4 h-4 mr-2" />
               Market Intel Agent
             </h3>

             <div className="space-y-6 relative z-10">
                <div className="bg-white/10 rounded-lg p-4 backdrop-blur-sm border border-white/10">
                  <div className="text-xs text-indigo-200 mb-1 flex items-center">
                     <DollarSign className="w-3 h-3 mr-1" /> Estimated Salary Range
                  </div>
                  <div className="text-xl font-bold">{data.salaryInsights?.range || "Data unavailable"}</div>
                  {data.salaryInsights?.source && (
                    <div className="text-[10px] text-indigo-300 mt-1 truncate opacity-70">Source: {data.salaryInsights.source}</div>
                  )}
                </div>

                <div>
                  <div className="text-xs text-indigo-200 mb-3 flex items-center">
                     <MessageSquare className="w-3 h-3 mr-1" /> Likely Interview Questions
                  </div>
                  <ul className="space-y-3">
                    {data.interviewQuestions && data.interviewQuestions.length > 0 ? (
                      data.interviewQuestions.map((q, i) => (
                        <li key={i} className="text-sm text-indigo-50 flex items-start">
                           <span className="opacity-50 mr-2">{i+1}.</span>
                           {q}
                        </li>
                      ))
                    ) : (
                      <li className="text-sm text-indigo-300 italic">No interview data retrieved.</li>
                    )}
                  </ul>
                </div>
             </div>
          </div>

          {/* Strategic Recommendations Card */}
          {data.recommendations && (
            <div className="bg-white rounded-xl p-6 shadow-sm border border-slate-200 border-l-4 border-l-purple-500">
               <h3 className="font-semibold text-slate-800 mb-4 flex items-center">
                <TrendingUp className="w-4 h-4 text-purple-600 mr-2" />
                Strategic Growth
              </h3>
              
              <div className="space-y-4">
                {data.recommendations.certifications && data.recommendations.certifications.length > 0 && (
                  <div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center">
                      <Award className="w-3 h-3 mr-1" /> Recommended Certifications
                    </div>
                    <div className="flex flex-wrap gap-2">
                       {data.recommendations.certifications.map((cert, i) => (
                         <span key={i} className="px-2 py-1 bg-purple-50 text-purple-700 text-xs rounded border border-purple-100">{cert}</span>
                       ))}
                    </div>
                  </div>
                )}
                
                {data.recommendations.experienceImprovements && data.recommendations.experienceImprovements.length > 0 && (
                   <div>
                    <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 flex items-center mt-2">
                      <Briefcase className="w-3 h-3 mr-1" /> Experience Advice
                    </div>
                    <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
                       {data.recommendations.experienceImprovements.map((imp, i) => (
                         <li key={i}>{imp}</li>
                       ))}
                    </ul>
                   </div>
                )}
              </div>
            </div>
          )}
        </div>

      </div>

      {/* Detailed Report */}
      <div className="bg-white rounded-xl p-8 shadow-sm border border-slate-200">
        <h3 className="font-semibold text-slate-800 mb-6 flex items-center border-b pb-4">
          <TrendingUp className="w-5 h-5 text-indigo-600 mr-2" />
          Detailed Agent Analysis
        </h3>

        {/* Hiring Probability Progress Bar */}
        {typeof data.hiringProbability === 'number' && (
          <div className="mb-8 p-6 bg-slate-50 rounded-xl border border-slate-100">
            <div className="flex justify-between items-end mb-3">
              <div className="flex items-center gap-2">
                <Gauge className="w-5 h-5 text-indigo-500" />
                <h4 className="font-semibold text-slate-700">Estimated Hiring Probability</h4>
              </div>
              <span className={`text-2xl font-bold ${
                data.hiringProbability >= 75 ? 'text-green-600' :
                data.hiringProbability >= 50 ? 'text-amber-600' :
                'text-red-600'
              }`}>
                {data.hiringProbability}%
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-3 mb-2">
              <div 
                className={`h-3 rounded-full transition-all duration-1000 ease-out ${
                  data.hiringProbability >= 75 ? 'bg-green-500' :
                  data.hiringProbability >= 50 ? 'bg-amber-500' :
                  'bg-red-500'
                }`} 
                style={{ width: `${data.hiringProbability}%` }}
              ></div>
            </div>
            <p className="text-xs text-slate-400 text-right">Based on keyword match, experience relevance, and skills gap analysis</p>
          </div>
        )}

        <div className="prose prose-slate prose-sm max-w-none">
          <ReactMarkdown>{data.summary}</ReactMarkdown>
        </div>
      </div>

    </div>
  );
};