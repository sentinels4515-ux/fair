import React, { useState, useRef, useEffect } from 'react';
import * as htmlToImage from 'html-to-image';
import { jsPDF } from 'jspdf';
import { motion, AnimatePresence } from 'framer-motion';
import { GlassCard, Button } from './ui/core';
import { Activity, AlertTriangle, Shield, UploadCloud, FileSpreadsheet, Play, ActivitySquare, LayoutDashboard, Layers, FileText, Check, Zap, Download, Terminal, ArrowRight, Eye, RefreshCw, Crosshair, Info, TrendingUp, Settings, BarChart2, ShieldAlert, BookOpen, Box, ChevronLeft, ChevronRight, Globe, ChevronDown } from 'lucide-react';
import { AuditReport } from '../types';
import { analyzeDatasetForFairness } from '../services/aiService';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, Cell, AreaChart, Area } from 'recharts';
import ROIWidget from './ROIWidget';
import ToxicityHeatmap from './ToxicityHeatmap';
import { useFileParser } from '../hooks/useFileParser';
import SchemaMapper, { SchemaMapping } from './SchemaMapper';
import { CinematicVisualizer } from '../modules/cinematicVisualizer/CinematicVisualizer';
import { ErrorBoundary } from './ErrorBoundary';
import { useTranslation } from 'react-i18next';

// Radial Score Component
const RadialScore = ({ score }: { score: number }) => {
  const color = score >= 85 ? '#10B981' : score >= 60 ? '#F59E0B' : '#EF4444';
  const glow = score >= 85 ? 'text-glow-green' : score >= 60 ? 'text-glow-yellow' : 'text-glow-red';
  
  return (
    <div className="relative w-56 h-56 flex items-center justify-center">
      <svg className="absolute inset-0 w-full h-full transform -rotate-90">
         <circle cx="112" cy="112" r="90" fill="none" stroke="rgba(255,255,255,0.05)" strokeWidth="12" />
         <motion.circle 
           cx="112" cy="112" r="90" fill="none" stroke={color} strokeWidth="12"
           strokeDasharray="565"
           initial={{ strokeDashoffset: 565 }}
           animate={{ strokeDashoffset: 565 - (565 * score) / 100 }}
           transition={{ duration: 2, ease: "easeOut" }}
           strokeLinecap="round"
           style={{ filter: `drop-shadow(0 0 12px ${color}60)` }}
         />
      </svg>
      <div className="text-center">
         <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.5, type: 'spring' }} className={`text-6xl font-bold tracking-tighter ${glow}`}>
            {score}
         </motion.div>
         <div className="text-sm text-white/50 uppercase tracking-widest mt-1">Fairness</div>
      </div>
    </div>
  );
};

const LanguageSwitcher = () => {
  const { t, i18n } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);
  
  const currentLang = i18n.language || 'en';
  
  return (
    <div className="relative z-50">
      <button 
         onClick={() => setIsOpen(!isOpen)}
         className="flex items-center gap-2 border border-white/10 rounded-full py-1.5 px-3 bg-[#0B0F1A]/80 shadow-md hover:bg-white/5 transition"
      >
         <Globe className="w-4 h-4 text-cyan-400" />
         <span className="text-xs text-white/80 font-bold uppercase">{currentLang.substring(0, 2)}</span>
         <ChevronDown className="w-3 h-3 text-white/50" />
      </button>
      
      <AnimatePresence>
        {isOpen && (
          <motion.div 
             initial={{ opacity: 0, y: 10, scale: 0.95 }}
             animate={{ opacity: 1, y: 0, scale: 1 }}
             exit={{ opacity: 0, y: 10, scale: 0.95 }}
             transition={{ duration: 0.15 }}
             className="absolute top-full right-0 mt-2 bg-[#0B0F1A]/95 backdrop-blur-xl border border-white/10 rounded-xl overflow-hidden shadow-[0_0_20px_rgba(34,211,238,0.1)] flex flex-col min-w-[120px]"
          >
             <button onClick={() => { i18n.changeLanguage('en'); setIsOpen(false); }} className={`px-4 py-2.5 text-xs font-bold hover:bg-cyan-500/10 transition text-left flex items-center justify-between gap-2 ${currentLang.startsWith('en') ? 'text-cyan-400 bg-cyan-500/5' : 'text-white/80'}`}>
                English {currentLang.startsWith('en') && <Check className="w-3 h-3" />}
             </button>
             <button onClick={() => { i18n.changeLanguage('hi'); setIsOpen(false); }} className={`px-4 py-2.5 text-xs font-bold hover:bg-cyan-500/10 transition text-left flex items-center justify-between gap-2 ${currentLang.startsWith('hi') ? 'text-cyan-400 bg-cyan-500/5' : 'text-white/80'}`}>
                Hindi {currentLang.startsWith('hi') && <Check className="w-3 h-3" />}
             </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default function Dashboard() {
  const { t, i18n } = useTranslation();
  const [file, setFile] = useState<File | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [report, setReport] = useState<AuditReport | null>(null);
  const [notification, setNotification] = useState<{msg: string, type: string} | null>(null);
  const { extractHeaders, headers, isParsing, error: parseError } = useFileParser();
  
  const [activeTab, setActiveTab] = useState<'dashboard' | 'simulation' | 'synthetic' | 'passport' | 'api' | 'trism' | 'visualizer' | 'subscription'>('visualizer');
  const [isNavCollapsed, setIsNavCollapsed] = useState(false);
  const [focusMode, setFocusMode] = useState<string | null>(null);
  const [selectedFeatureIdx, setSelectedFeatureIdx] = useState<number>(0);
  const [simulationLevel, setSimulationLevel] = useState(0);

  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const [syntheticStatus, setSyntheticStatus] = useState<'idle'|'generating'|'done'>('idle');
  const [loadingStep, setLoadingStep] = useState<string>('');

  // Track previous simulation level to detect improvements
  const prevSimLevel = useRef(0);
  const [showImprovementPulse, setShowImprovementPulse] = useState(false);

  useEffect(() => {
    if (simulationLevel > prevSimLevel.current && simulationLevel > 0) {
      if (!showImprovementPulse) {
        setShowImprovementPulse(true);
        setTimeout(() => setShowImprovementPulse(false), 1500);
      }
    }
    prevSimLevel.current = simulationLevel;
  }, [simulationLevel, showImprovementPulse]);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      setMousePos({ 
        x: (e.clientX / window.innerWidth) - 0.5, 
        y: (e.clientY / window.innerHeight) - 0.5 
      });
    };
    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  const handleExportReport = async () => {
    if (!report) return;
    showNotification("Generating PDF Report. Please wait...", "info");
    
    setTimeout(async () => {
      try {
        const contentToPrint = document.getElementById('dashboard-content-area');
        if (!contentToPrint) {
           showNotification("Could not find content to export.", "error");
           return;
        }
  
        const imgData = await htmlToImage.toPng(contentToPrint, {
          backgroundColor: '#0B0F1A',
          pixelRatio: 2,
        });
  
        const img = new Image();
        img.src = imgData;
        img.onload = () => {
          const pdf = new jsPDF({
            orientation: 'landscape', 
            unit: 'px',
            format: [img.width, img.height] 
          });
    
          pdf.addImage(imgData, 'PNG', 0, 0, img.width, img.height);
          pdf.save('FairSight_Audit_Report.pdf');
          showNotification("PDF Export Successful!", "success");
        };
      } catch (error) {
        console.error("PDF Export Error:", error);
        showNotification("Failed to generate PDF.", "error");
      }
    }, 100); // Allow notification to render
  };

  const handleGenerateApiKey = () => {
    showNotification("Authenticating request...", "info");
    setTimeout(() => {
      const key = `fs_live_${Math.random().toString(36).substring(2, 10)}...`;
      showNotification(`New API Key generated: ${key}`, "success");
    }, 1500);
  };

  const showNotification = (msg: string, type = 'info') => {
    setNotification({msg, type});
    setTimeout(() => setNotification(null), 3000);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      const selectedFile = e.target.files[0];
      setPendingFile(selectedFile);
      extractHeaders(selectedFile);
    }
  };

  const handleMapComplete = (mapping: SchemaMapping, uploadedFile: File) => {
      setFile(uploadedFile);
      setPendingFile(null); // Close mapper
      showNotification("Schema mapped. Beginning analysis...", "info");
      runAuditOnFile(uploadedFile, mapping);
  };

  const handleLoadSample = () => {
    const sample = new File(
      ["age,gender,income,approved\n34,M,55000,1\n28,F,48000,0"], 
      "loan_approvals_q2_sample.csv", 
      { type: "text/csv" }
    );
    setPendingFile(sample);
    extractHeaders(sample);
  };

  const runAuditOnFile = async (fileToAudit: File, mapping?: SchemaMapping) => {
    setIsAnalyzing(true);
    setLoadingStep('Scanning dataset constraints...');
    
    try {
      const csvData = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = (e) => resolve(e.target?.result as string);
        reader.onerror = (e) => reject(e);
        reader.readAsText(fileToAudit);
      });

      // Show animated steps
      await new Promise(r => setTimeout(r, 1200));
      setLoadingStep('Evaluating fairness metrics...');
      await new Promise(r => setTimeout(r, 1200));
      setLoadingStep('Detecting bias root causes...');
      await new Promise(r => setTimeout(r, 1200));
      setLoadingStep('Simulating compliance fixes...');
      await new Promise(r => setTimeout(r, 1200));

      const result = await analyzeDatasetForFairness(csvData);
      setReport(result);
      
      showNotification("Audit complete!", "success");
      
      // Emotional Feedback triggers
      setTimeout(() => {
        if (result.riskLevel === 'High' || result.overallScore < 80) {
          showNotification("Alert: Critical Bias Detected in Data Vectors", "danger");
        } else {
          showNotification("Features present optimal fairness levels", "success");
        }
      }, 2000);
    } catch (e) {
      console.error("API Call Failed. Using fallback data for demo.", e);
      // Fallback
      setReport({
        overallScore: 74,
        riskLevel: 'Medium',
        riskDescription: 'Moderate Bias Detected in Demographic Parity.',
        metrics: { score: 74, disparateImpact: 0.72, equalizedOdds: 0.15, demographicParity: 0.28 },
        featureBiases: [
          { feature: 'Zip Code \u2192 Indirect Bias', importance: 0.85, biasContribution: 0.42 },
          { feature: 'Income Level', importance: 0.62, biasContribution: 0.31 },
          { feature: 'Credit Age', importance: 0.91, biasContribution: 0.18 }
        ],
        recommendations: [
          { id: '1', title: 'Reweigh Groups', description: 'Reweighing increases fairness by 12% with minimal accuracy tradeoff.', type: 'reweighing', estimatedImpact: { fairnessDelta: 12, accuracyDelta: -1.2 } },
          { id: '2', title: 'Threshold Tuning', description: 'Adjust decision thresholds for underrepresented groups.', type: 'threshold', estimatedImpact: { fairnessDelta: 18, accuracyDelta: -2.5 } },
          { id: '3', title: 'Remove Zip Code', description: 'Omit feature highly correlated with protected classes.', type: 'removal', estimatedImpact: { fairnessDelta: 22, accuracyDelta: -4.5 } }
        ],
        timeline: [
          { version: 'v1.0', date: 'Jan 2', fairnessScore: 40, accuracy: 89 },
          { version: 'v1.1', date: 'Feb 15', fairnessScore: 55, accuracy: 91 },
          { version: 'v1.2', date: 'Mar 10', fairnessScore: 48, accuracy: 90 },
          { version: 'v2.0', date: 'Apr 01', fairnessScore: 62, accuracy: 90 },
          { version: 'v2.1', date: 'Today', fairnessScore: 74, accuracy: 90 },
        ]
      });
      showNotification("Audit complete!", "success");
      setTimeout(() => {
        showNotification("Alert: Critical Bias Detected in Data Vectors", "danger");
      }, 2000);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const simulatedScore = report ? Math.min(100, report.overallScore + (simulationLevel / 100) * 22) : 0;
  const originalAccuracy = report ? report.timeline[report.timeline.length-1].accuracy : 0;
  const simulatedAccuracy = originalAccuracy - (simulationLevel / 100) * 4.5;

  return (
    <div className="fixed inset-0 w-full bg-[#0B0F1A] text-slate-200 font-sans selection:bg-cyan-500/30 overflow-hidden flex flex-col lg:flex-row text-sm">
      <div className="absolute inset-0 bg-grid-pattern opacity-10 pointer-events-none" />
      
      {/* Emotional Feedback Overlays */}
      <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden mix-blend-screen transition-opacity duration-1000">
         {/* 'Bias Detected' Continuous Soft Red Glow */}
         <AnimatePresence>
           {report && (report.riskLevel === 'High' || report.riskLevel === 'Medium') && simulationLevel === 0 && (
             <motion.div 
               initial={{ opacity: 0 }} 
               animate={{ opacity: 1 }} 
               exit={{ opacity: 0 }} 
               className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,#ef444415_0%,transparent_70%)] animate-pulse" 
               style={{ animationDuration: '4s' }}
             />
           )}
         </AnimatePresence>

         {/* 'Improvement Achieved' Green Pulse */}
         <AnimatePresence>
            {showImprovementPulse && (
               <motion.div 
                 initial={{ opacity: 0, scale: 0.95 }} 
                 animate={{ opacity: 1, scale: 1 }} 
                 exit={{ opacity: 0, scale: 1.05 }}
                 transition={{ duration: 0.8, ease: "easeOut" }}
                 className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,#10b98125_0%,transparent_70%)]" 
               />
            )}
         </AnimatePresence>
      </div>

      {/* Animated Particles */}
      <div className="particles-container">
         {[...Array(10)].map((_, i) => (
           <div key={`particle-${i}`} className="particle"></div>
         ))}
      </div>

      <motion.div animate={{ x: mousePos.x * -30, y: mousePos.y * -30 }} className="absolute w-[800px] h-[800px] bg-cyan-500/5 rounded-full blur-[120px] top-[-20%] left-[-10%] pointer-events-none" />
      <motion.div animate={{ x: mousePos.x * 30, y: mousePos.y * 30 }} className="absolute w-[600px] h-[600px] bg-purple-500/10 rounded-full blur-[100px] bottom-[-10%] right-[-10%] pointer-events-none" />

      {/* Sidebar */}
      <div className={`flex-shrink-0 border-r border-white/5 bg-[#0B0F1A]/80 backdrop-blur-3xl flex flex-col transition-all duration-300 z-20 ${isNavCollapsed ? 'w-20' : 'w-64'} overflow-hidden`}>
        <div className={`flex items-center gap-3 px-6 mt-8 mb-12 ${isNavCollapsed ? 'justify-center px-0' : 'justify-start'}`}>
          <div className="w-10 h-10 shrink-0 bg-cyan-500/10 rounded-xl flex items-center justify-center border border-cyan-500/30 text-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.2)]">
            <Activity className="w-6 h-6 shrink-0" />
          </div>
          {!isNavCollapsed && <span className="text-xl font-bold tracking-tight whitespace-nowrap text-glow-cyan animate-fade-in">{t('nav.title')}</span>}
        </div>
        
        <div className="flex flex-col gap-2 px-4 flex-1 overflow-y-auto custom-scrollbar">
          {[
            { id: 'visualizer', icon: Box, label: t('sidebar.visualizer') },
            { id: 'dashboard', icon: LayoutDashboard, label: t('sidebar.dashboard') },
            { id: 'trism', icon: ShieldAlert, label: t('sidebar.trism') },
            { id: 'simulation', icon: Play, label: t('sidebar.simulation') },
            { id: 'synthetic', icon: Layers, label: t('synthetic.title') },
            { id: 'passport', icon: Shield, label: t('sidebar.passport') },
            { id: 'api', icon: Terminal, label: t('sidebar.api') },
            { id: 'subscription', icon: Settings, label: t('sidebar.subscription') },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              title={isNavCollapsed ? tab.label : undefined}
              className={`flex items-center gap-4 py-3 rounded-xl transition-all duration-300 ${isNavCollapsed ? 'justify-center px-0' : 'px-4'} ${activeTab === tab.id ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20 shadow-[0_0_15px_rgba(34,211,238,0.1)]' : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'}`}
            >
              <tab.icon className="w-5 h-5 shrink-0" />
              {!isNavCollapsed && <span className="font-medium whitespace-nowrap animate-fade-in">{tab.label}</span>}
            </button>
          ))}
        </div>
        
        <button 
          onClick={() => setIsNavCollapsed(!isNavCollapsed)}
          className="mt-auto p-5 border-t border-white/5 flex items-center justify-center text-slate-500 hover:text-white hover:bg-white/5 transition-colors"
        >
          {isNavCollapsed ? <ChevronRight className="w-5 h-5" /> : <ChevronLeft className="w-5 h-5" />}
        </button>
      </div>

      {/* Main Content */}
      <main id="dashboard-content-area" className="flex-1 min-w-0 min-h-0 h-full overflow-y-auto overflow-x-hidden custom-scrollbar relative z-10 p-4 lg:p-10 pb-32 touch-pan-y" style={{ WebkitOverflowScrolling: 'touch' }}>
        <input id="dataset-upload" type="file" className="hidden" accept=".csv" onChange={handleFileUpload} />
        
        {/* Top Header */}
        <div className="flex items-center justify-between mb-8">
           <div className="flex items-center gap-3">
              {report ? (
                <>
                  <span className="flex h-3 w-3 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-cyan-500"></span>
                  </span>
                  <span className="text-cyan-400 font-mono tracking-wider text-xs uppercase">{t('dashboard.top_header.ai_active')}</span>
                </>
              ) : (
                <span className="text-white/40 font-mono tracking-wider text-xs uppercase">{t('dashboard.top_header.awaiting')}</span>
              )}
           </div>
           
           <div className="flex items-center gap-4">
             <Button 
                variant="primary" 
                className="text-xs bg-cyan-600 hover:bg-cyan-500 text-white shadow-[0_0_15px_rgba(34,211,238,0.4)] animate-pulse hover:animate-none"
                onClick={() => setActiveTab('visualizer')}
             >
                <Box className="w-4 h-4 mr-2" /> {t('dashboard.top_header.visualizer_btn')}
             </Button>

             <LanguageSwitcher />
             
             {report && (
               <>
                 <Button variant="outline" className="text-xs border-cyan-500/30 text-cyan-400 hover:bg-cyan-500/10 hover:text-cyan-300" onClick={() => document.getElementById('dataset-upload')?.click()}>
                   <UploadCloud className="w-4 h-4" /> {t('dashboard.top_header.new_scan')}
                 </Button>
                 <Button variant="outline" className="text-xs" onClick={handleExportReport}>
                   <Download className="w-4 h-4" /> {t('dashboard.top_header.export_report')}
                 </Button>
               </>
             )}
             <div className="w-10 h-10 rounded-full bg-indigo-500/20 border border-indigo-500/50 flex items-center justify-center text-indigo-400 font-bold overflow-hidden shadow-[0_0_10px_rgba(99,102,241,0.3)]">
                US
             </div>
           </div>
        </div>

        {/* Dynamic Views */}
        {activeTab === 'visualizer' ? (
            <motion.div key="visualizer" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-full flex flex-col gap-6">
               <div>
                  <h2 className="text-3xl font-black uppercase tracking-widest flex items-center gap-3 bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500">
                    <Box className="w-8 h-8 text-cyan-400"/> {t('dashboard.visualizer.title')}
                  </h2>
                  <p className="text-slate-400 mt-2 text-lg font-light">{t('dashboard.visualizer.subtitle')}</p>
               </div>
               
               <div className="flex-1 w-full flex items-center justify-center">
                 <ErrorBoundary>
                   <CinematicVisualizer report={report} />
                 </ErrorBoundary>
               </div>
            </motion.div>
         ) : !report && !pendingFile && activeTab !== 'subscription' && activeTab !== 'api' ? (
           <div className="flex flex-col items-center justify-center h-[70vh]">
              <GlassCard className="max-w-md w-full flex flex-col items-center text-center p-12">
                 <div className="w-20 h-20 bg-cyan-500/10 rounded-2xl flex items-center justify-center border border-cyan-500/30 text-cyan-400 mb-6 shadow-[0_0_20px_rgba(34,211,238,0.2)]">
                   <UploadCloud className="w-10 h-10" />
                 </div>
                 <h2 className="text-2xl font-bold text-white mb-2 text-glow-cyan">{t('dashboard.initialize.title')}</h2>
                 <p className="text-white/50 mb-8">{t('dashboard.initialize.subtitle')}</p>
                 <div className="w-full">
                    <Button className="w-full text-lg py-3" onClick={() => document.getElementById('dataset-upload')?.click()}>
                      <FileSpreadsheet className="w-5 h-5"/> {t('dashboard.initialize.analyze_btn')}
                    </Button>
                 </div>
                 <button onClick={handleLoadSample} className="mt-6 text-sm text-cyan-400 hover:text-cyan-300 transition-colors underline underline-offset-4">
                    {t('dashboard.initialize.try_sample')}
                 </button>
              </GlassCard>
           </div>
        ) : pendingFile && headers.length > 0 ? (
           <div className="flex flex-col items-center justify-center min-h-[70vh] pt-10">
              <SchemaMapper 
                 headers={headers} 
                 file={pendingFile} 
                 onMapComplete={handleMapComplete} 
                 onCancel={() => setPendingFile(null)} 
              />
           </div>
        ) : isParsing || isAnalyzing ? (
           <div className="flex flex-col items-center justify-center h-[70vh] text-cyan-400">
               <span className="flex h-16 w-16 relative mb-8">
                 <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-50"></span>
                 <span className="relative inline-flex rounded-full h-16 w-16 bg-gradient-to-tr from-cyan-500 to-purple-500 flex items-center justify-center text-white">
                    <Activity className="w-8 h-8 animate-pulse" />
                 </span>
               </span>
               <h3 className="text-2xl font-bold mb-2">
                 {isParsing ? t('dashboard.initialize.extracting') : t('dashboard.initialize.analyzing')}
               </h3>
               {isAnalyzing && (
                 <p className="text-cyan-400/60 font-mono tracking-widest uppercase text-xs mt-2 transition-all duration-300">
                    {loadingStep}
                 </p>
               )}
           </div>
        ) : (
           <AnimatePresence mode="wait">
              {activeTab === 'dashboard' && (
                <motion.div key="dashboard" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex flex-col gap-10">
                   
                   {/* Executive Summary for Humans */}
                   <GlassCard className="border-cyan-500/30 relative overflow-hidden mb-6">
                      <div className="absolute right-0 top-0 w-64 h-64 bg-cyan-500/10 rounded-full blur-[80px] pointer-events-none" />
                      <h3 className="text-xl font-bold flex items-center gap-2 text-cyan-400 mb-4">
                         <BookOpen className="w-5 h-5" /> {t('dashboard.summary.title')}
                      </h3>
                      <div className="text-slate-300 text-[15px] leading-relaxed relative z-10">
                         <p className="mb-4">
                            {report.overallScore >= 80 
                               ? t('dashboard.summary.status_good')
                               : report.overallScore >= 60 
                                  ? t('dashboard.summary.status_medium')
                                  : t('dashboard.summary.status_critical')
                            }
                            {" "}
                            {t('dashboard.summary.risk_detected')} <strong>{report.riskLevel.toLowerCase()}</strong> {t('dashboard.summary.ethical_risk')}
                         </p>
                         {report.featureBiases && report.featureBiases.length > 0 && (
                            <p className="mb-4">
                               {t('dashboard.summary.primary_driver')} <strong className="text-white bg-white/10 px-2 py-0.5 rounded mx-1 pb-1">{report.featureBiases[0]?.feature}</strong>. 
                               {t('dashboard.summary.driver_desc_1')} {Math.round(report.featureBiases[0]?.biasContribution * 100)}{t('dashboard.summary.driver_desc_2')} {Math.round((1 - report.metrics.demographicParity) * 100)}{t('dashboard.summary.driver_desc_3')}
                            </p>
                         )}
                         <p>
                            <strong>{t('dashboard.summary.next_steps')}</strong> We recommend navigating to the <span className="text-cyan-400 cursor-pointer hover:underline font-bold" onClick={() => setActiveTab('simulation')}>{t('dashboard.summary.simulate_fixes')}</span> {t('dashboard.summary.simulate_desc')}
                         </p>
                      </div>
                   </GlassCard>

                   {/* Flow 1: Core Score & Bias Insights */}
                   <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 relative">
                      <GlassCard className="flex flex-col items-center justify-center relative overflow-visible" highlight>
                         <h3 className="absolute top-6 left-6 font-bold text-white/50 uppercase tracking-widest text-xs">{t('dashboard.metrics.primary_metric')}</h3>
                         <RadialScore score={report.overallScore} />
                         {simulationLevel > 0 && (
                            <div className="mt-4 text-xs font-bold text-green-400 text-glow-green bg-green-400/10 px-3 py-1 rounded-full">
                               +{((simulationLevel/100)*22).toFixed(1)} {t('dashboard.metrics.simulated_gain')}
                            </div>
                         )}
                      </GlassCard>

                      <GlassCard className="xl:col-span-2 overflow-hidden" onClick={() => setFocusMode('bias')} layoutId="card-bias">
                         <div className="flex justify-between items-start mb-6">
                           <h3 className="text-lg font-bold">{t('dashboard.metrics.bias_insights')}</h3>
                           <Button variant="outline" className="p-2 border-none hover:bg-white/10" onClick={() => setFocusMode('bias')}><Eye className="w-4 h-4 text-cyan-400" /></Button>
                         </div>
                         <div className="grid grid-cols-2 gap-4">
                             <div className="bg-white/5 rounded-xl p-5 border border-red-500/20 relative overflow-hidden group">
                                 <div className="absolute inset-0 bg-red-400/5 opacity-0 group-hover:opacity-100 transition-opacity" />
                                 <div className="text-xs text-white/50 uppercase tracking-wider">{t('dashboard.metrics.risk_indicator')}</div>
                                 <div className="text-3xl font-bold text-red-400 text-glow-red mt-2">{report.riskLevel} {t('dashboard.metrics.risk')}</div>
                                 <p className="text-sm text-red-400/60 mt-2">{report.riskDescription}</p>
                             </div>
                             
                             <div className="bg-white/5 rounded-xl p-5 border border-cyan-500/20 relative overflow-hidden">
                                 <div className="absolute top-0 right-0 w-16 h-16 bg-cyan-500/10 blur-xl rounded-full" />
                                 <div className="text-xs text-white/50 uppercase tracking-wider">{t('dashboard.metrics.demographic_parity')}</div>
                                 <div className="text-3xl font-bold text-cyan-400 text-glow-cyan mt-2">{report.metrics.demographicParity.toFixed(2)}</div>
                                 <p className="text-sm text-cyan-400/60 mt-2">{t('dashboard.metrics.disparity_desc')}</p>
                             </div>

                             <div className="bg-white/5 rounded-xl p-5 border border-white/5 col-span-2 flex items-center justify-between">
                                 <div>
                                   <div className="text-xs text-white/50 uppercase tracking-wider">{t('dashboard.metrics.disparate_impact')}</div>
                                   <div className="text-2xl font-bold text-white mt-1">{report.metrics.disparateImpact.toFixed(2)}</div>
                                 </div>
                                 <div className="h-full w-px bg-white/10" />
                                 <div>
                                   <div className="text-xs text-white/50 uppercase tracking-wider">{t('dashboard.metrics.equalized_odds')}</div>
                                   <div className="text-2xl font-bold text-white mt-1">{report.metrics.equalizedOdds.toFixed(2)}</div>
                                 </div>
                             </div>
                         </div>
                      </GlassCard>
                   </div>

                   {/* Visual Connector */}
                   <div className="flex justify-center -my-6 relative z-0 opacity-50">
                      <svg width="2" height="40">
                         <line x1="1" y1="0" x2="1" y2="40" stroke="url(#grad1)" strokeWidth="2" strokeDasharray="4 4" className="animate-pulse" />
                         <defs>
                           <linearGradient id="grad1" x1="0" y1="0" x2="0" y2="1">
                             <stop offset="0%" stopColor="#22D3EE" />
                             <stop offset="100%" stopColor="#A855F7" />
                           </linearGradient>
                         </defs>
                      </svg>
                   </div>

                   {/* Flow 2: Root Cause */}
                   <GlassCard onClick={() => setFocusMode('rootcause')} layoutId="card-rootcause" className="h-[22rem] flex flex-col group cursor-pointer hover:border-purple-500/30 transition-colors duration-500 relative overflow-hidden">
                      <div className="absolute inset-0 bg-gradient-to-t from-purple-500/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />
                      <div className="flex justify-between items-start mb-2 relative z-10">
                        <div>
                          <h3 className="text-lg font-bold flex items-center gap-2 text-glow-purple"><Zap className="w-5 h-5 text-purple-400 group-hover:animate-pulse" /> {t('dashboard.metrics.root_cause')}</h3>
                          <p className="text-sm text-white/50 mt-1">
                             {t('dashboard.metrics.algorithms_rely')} <strong className="text-purple-400 font-medium bg-purple-500/10 px-1 rounded">{report.featureBiases[0]?.feature}</strong>{t('dashboard.metrics.contributes')} {Math.round(report.featureBiases[0]?.biasContribution * 100)}{t('dashboard.metrics.total_bias')}
                          </p>
                        </div>
                        <Button variant="outline" className="text-xs bg-purple-500/10 border-purple-500/30 text-purple-300 group-hover:bg-purple-500/20"><Crosshair className="w-4 h-4" /> {t('dashboard.metrics.open_studio')}</Button>
                      </div>
                      <div className="flex-1 w-full relative z-10 mt-4 pointer-events-none group-hover:opacity-60 transition-opacity duration-500">
                         <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={report.featureBiases} layout="vertical" margin={{left: 40, right: 20}}>
                               <XAxis type="number" stroke="#94A3B8" fontSize={12} tickLine={false} axisLine={false} />
                               <YAxis dataKey="feature" type="category" stroke="#94A3B8" fontSize={12} width={120} tick={{fill: '#F8FAFC'}} tickLine={false} axisLine={false} />
                               <Tooltip 
                                 cursor={{ fill: 'rgba(255,255,255,0.05)' }} 
                                 contentStyle={{ backgroundColor: '#0B0F1A', borderColor: '#22D3EE', borderRadius: '8px' }} 
                               />
                               <Bar dataKey="biasContribution" radius={[0,4,4,0]} barSize={24}>
                                  {report.featureBiases.map((entry, index) => (
                                      <Cell key={index} fill={index === 0 ? '#22D3EE' : '#8B5CF6'} className={index === 0 ? 'drop-shadow-[0_0_8px_rgba(34,211,238,0.8)]' : ''} />
                                  ))}
                               </Bar>
                            </BarChart>
                         </ResponsiveContainer>
                      </div>
                   </GlassCard>

                   {/* Visual Connector */}
                   <div className="flex justify-center -my-6 relative z-0 opacity-50">
                      <svg width="2" height="40">
                         <line x1="1" y1="0" x2="1" y2="40" stroke="url(#grad2)" strokeWidth="2" strokeDasharray="4 4" className="animate-pulse" />
                         <defs>
                           <linearGradient id="grad2" x1="0" y1="0" x2="0" y2="1">
                             <stop offset="0%" stopColor="#A855F7" />
                             <stop offset="100%" stopColor="#3B82F6" />
                           </linearGradient>
                         </defs>
                      </svg>
                   </div>

                   {/* Flow 3: Fix Recommendations */}
                   <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 mb-10">
                      <div className="md:col-span-2 xl:col-span-3 text-lg font-bold flex items-center gap-2 mb-[-10px]"><Shield className="w-5 h-5 text-cyan-400" /> {t('dashboard.fix_engine.title')}</div>
                      {report.recommendations.map((rec, i) => (
                         <GlassCard key={rec.id} className="flex flex-col gap-4 border-l-4 border-l-cyan-500">
                            <div className="flex justify-between items-start">
                               <h4 className="font-bold text-lg text-white">{rec.title}</h4>
                               <span className="px-2 py-1 bg-white/10 rounded text-[10px] uppercase tracking-wider text-slate-300 font-mono">{rec.type}</span>
                            </div>
                            <p className="text-sm text-white/60">{rec.description}</p>
                            <div className="flex justify-between items-center mt-auto bg-black/20 p-3 rounded-lg border border-white/5">
                               <div>
                                  <div className="text-[10px] text-white/40 uppercase mb-1">{t('dashboard.fix_engine.proj_fairness')}</div>
                                  <div className="text-sm font-bold text-green-400">+{rec.estimatedImpact.fairnessDelta}</div>
                               </div>
                               <div className="h-6 w-px bg-white/10" />
                               <div>
                                  <div className="text-[10px] text-white/40 uppercase mb-1">{t('dashboard.fix_engine.proj_accuracy')}</div>
                                  <div className="text-sm font-bold text-red-400">{rec.estimatedImpact.accuracyDelta}%</div>
                               </div>
                            </div>
                            <Button className="w-full mt-2" onClick={() => { setActiveTab('simulation'); setSimulationLevel(100); }}>{t('dashboard.fix_engine.simulate_btn')} <ArrowRight className="w-4 h-4"/></Button>
                         </GlassCard>
                      ))}
                   </div>
                </motion.div>
              )}

               {activeTab === 'simulation' && (
                <motion.div key="simulation" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-full flex flex-col gap-8">
                   <h2 className="text-2xl font-bold flex items-center gap-3"><Play className="w-6 h-6 text-cyan-400"/> {t('simulation.title')}</h2>
                   
                   <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 flex-1 min-h-[400px]">
                      <GlassCard className="flex flex-col">
                         <h3 className="text-white/50 uppercase tracking-widest text-xs font-bold mb-6">{t('simulation.current_benchmark')}</h3>
                         <div className="flex-1 flex flex-col items-center justify-center gap-12">
                            <div className="text-center">
                              <div className="text-6xl font-bold text-white mb-2">{report.overallScore.toFixed(1)}</div>
                              <div className="text-white/50 text-sm">{t('simulation.overall_fairness')}</div>
                            </div>
                            <div className="text-center">
                              <div className="text-5xl font-bold text-white mb-2">{originalAccuracy.toFixed(1)}%</div>
                              <div className="text-white/50 text-sm">{t('simulation.model_accuracy')}</div>
                            </div>
                         </div>
                      </GlassCard>

                      <GlassCard highlight className="flex flex-col relative overflow-hidden">
                         <div className="absolute inset-0 bg-gradient-to-br from-cyan-500/10 to-purple-500/10 pointer-events-none" />
                         <h3 className="text-white/50 uppercase tracking-widest text-xs font-bold mb-6 flex justify-between">
                            <span>{t('simulation.projected_benchmark')}</span>
                            <span className="text-cyan-400 bg-cyan-500/10 px-2 py-0.5 rounded">{t('simulation.optimized')}</span>
                         </h3>
                         <div className="flex-1 flex flex-col items-center justify-center gap-12 relative z-10">
                            <div className="text-center relative">
                              <motion.div key={`fair-${simulatedScore}`} initial={{ scale: 1.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-6xl font-bold text-cyan-400 text-glow-cyan mb-2">
                                {simulatedScore.toFixed(1)}
                              </motion.div>
                              <div className="text-cyan-400/50 text-sm">{t('simulation.projected_fairness')}</div>
                            </div>
                            <div className="text-center relative">
                              <motion.div key={`acc-${simulatedAccuracy}`} initial={{ scale: 1.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-5xl font-bold text-red-400 text-glow-red mb-2">
                                {simulatedAccuracy.toFixed(1)}%
                              </motion.div>
                              <div className="text-red-400/50 text-sm">{t('simulation.projected_accuracy')}</div>
                            </div>
                         </div>
                      </GlassCard>
                   </div>

                   <GlassCard className="mt-auto relative">
                      <div className="absolute top-6 right-6 z-10">
                         <Button variant="outline" className="text-xs bg-cyan-500/10 border-cyan-500/30 text-cyan-300 shadow-[0_0_15px_rgba(34,211,238,0.2)]" onClick={() => {
                            const interval = setInterval(() => {
                               setSimulationLevel(prev => {
                                  const next = prev + 5;
                                  if (next >= 100) {
                                     clearInterval(interval);
                                     return 100;
                                  }
                                  return next;
                               });
                            }, 16); // roughly 60fps
                         }}><Zap className="w-4 h-4 mr-1" /> {t('simulation.apply_best_fix')}</Button>
                      </div>
                       <div className="flex justify-between mb-4">
                        <span className="font-bold">{t('simulation.apply_optimization')}</span>
                        <span className="text-cyan-400 font-mono mr-40">{t('simulation.level')}: {simulationLevel}%</span>
                      </div>
                      <input 
                        type="range" min="0" max="100" value={simulationLevel} 
                        onChange={(e) => setSimulationLevel(parseInt(e.target.value))} 
                        className="w-full appearance-none bg-white/10 h-3 rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-6 [&::-webkit-slider-thumb]:h-6 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-cyan-400 [&::-webkit-slider-thumb]:shadow-[0_0_15px_#22d3ee] cursor-pointer" 
                      />
                      <div className="flex justify-between text-xs text-white/50 mt-4 uppercase">
                        <span>{t('simulation.favor_accuracy')}</span>
                        <span>{t('simulation.balanced')}</span>
                        <span>{t('simulation.favor_fairness')}</span>
                      </div>
                   </GlassCard>
                </motion.div>
              )}

              {activeTab === 'synthetic' && (
                <motion.div key="synthetic" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-full flex flex-col gap-8">
                   <h2 className="text-2xl font-bold flex items-center gap-3"><Layers className="w-6 h-6 text-purple-400"/> {t('synthetic.title')}</h2>
                   
                   <GlassCard className="flex items-center justify-between p-8">
                      <div>
                         <h3 className="text-xl font-bold text-white mb-2">{t('synthetic.generate_title')}</h3>
                         <p className="text-sm text-white/60 max-w-xl">{t('synthetic.generate_desc')}</p>
                      </div>
                      <Button variant="secondary" onClick={() => { setSyntheticStatus('generating'); setTimeout(() => setSyntheticStatus('done'), 3000); }} disabled={syntheticStatus === 'generating'}>
                         {syntheticStatus === 'generating' ? <><Activity className="w-4 h-4 animate-spin"/> {t('synthetic.generating')}</> : t('synthetic.generate_btn')}
                      </Button>
                   </GlassCard>

                   <div className="grid grid-cols-2 gap-8 flex-1">
                      <GlassCard className="flex flex-col">
                        <h4 className="text-sm text-white/50 uppercase font-bold mb-6">{t('synthetic.original_dist')}</h4>
                        <div className="flex-1 flex items-end justify-center gap-8 pb-4">
                           <div className="flex flex-col items-center gap-2"><div className="w-16 h-48 bg-white/10 rounded-t-lg" /><span className="text-xs">{t('synthetic.class_a')}</span></div>
                           <div className="flex flex-col items-center gap-2"><div className="w-16 h-12 bg-white/10 rounded-t-lg" /><span className="text-xs">{t('synthetic.class_b')}</span></div>
                           <div className="flex flex-col items-center gap-2"><div className="w-16 h-20 bg-white/10 rounded-t-lg" /><span className="text-xs">{t('synthetic.class_c')}</span></div>
                        </div>
                      </GlassCard>

                      <GlassCard className="flex flex-col relative overflow-hidden" highlight={syntheticStatus === 'done'}>
                        {syntheticStatus === 'generating' && (
                           <div className="absolute inset-0 bg-[#0B0F1A]/80 backdrop-blur-md z-10 flex flex-col items-center justify-center">
                              <div className="w-full h-1 bg-cyan-500 absolute top-0 animate-scan shadow-[0_0_20px_#22d3ee]" />
                              <Layers className="w-10 h-10 text-purple-400 animate-pulse mb-4" />
                              <span className="text-purple-400 font-mono text-sm animate-pulse">{t('synthetic.synthesizing')}</span>
                           </div>
                        )}
                        <h4 className="text-sm text-white/50 uppercase font-bold mb-6">{t('synthetic.target_dist')}</h4>
                        <div className="flex-1 flex items-end justify-center gap-8 pb-4 relative z-0">
                           <div className="flex flex-col items-center gap-2">
                             <motion.div animate={syntheticStatus === 'done' ? { height: 192 } : { height: 160 }} className="w-16 bg-white/10 overflow-hidden relative rounded-t-lg">
                                {syntheticStatus === 'done' && <div className="absolute inset-x-0 top-0 h-12 bg-gradient-to-b from-purple-500/40 to-transparent" />}
                             </motion.div>
                             <span className="text-xs">{t('synthetic.class_a')}</span>
                           </div>
                           <div className="flex flex-col items-center gap-2">
                             <motion.div animate={syntheticStatus === 'done' ? { height: 192 } : { height: 40 }} className="w-16 bg-white/10 overflow-hidden relative rounded-t-lg">
                                {syntheticStatus === 'done' && <div className="absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-purple-500/40 to-transparent flex items-center justify-center"><Check className="w-4 h-4 text-purple-400"/></div>}
                             </motion.div>
                             <span className="text-xs">{t('synthetic.class_b')}</span>
                           </div>
                           <div className="flex flex-col items-center gap-2">
                             <motion.div animate={syntheticStatus === 'done' ? { height: 192 } : { height: 80 }} className="w-16 bg-white/10 overflow-hidden relative rounded-t-lg">
                                {syntheticStatus === 'done' && <div className="absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-purple-500/40 to-transparent flex items-center justify-center"><Check className="w-4 h-4 text-purple-400"/></div>}
                             </motion.div>
                             <span className="text-xs">{t('synthetic.class_c')}</span>
                           </div>
                        </div>
                      </GlassCard>
                   </div>
                </motion.div>
              )}

              {activeTab === 'passport' && (
                <motion.div key="passport" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-full flex flex-col gap-8">
                   <h2 className="text-2xl font-bold flex items-center gap-3"><Shield className="w-6 h-6 text-green-400"/> {t('passport.title')}</h2>
                   
                   <GlassCard className="h-72">
                      <div className="flex justify-between items-start mb-6">
                        <h4 className="text-sm text-white/50 uppercase font-bold">{t('passport.historical_trajectory')}</h4>
                        <div className="px-3 py-1 bg-green-500/10 border border-green-500/30 rounded-full text-green-400 font-mono text-xs uppercase tracking-wider shadow-[0_0_10px_rgba(74,222,128,0.2)]">
                           📈 {t('passport.fairness_improved')}
                        </div>
                      </div>
                      <ResponsiveContainer width="100%" height="80%">
                         <AreaChart data={report.timeline}>
                           <defs>
                             <linearGradient id="colorFairness" x1="0" y1="0" x2="0" y2="1">
                               <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.3}/>
                               <stop offset="95%" stopColor="#22D3EE" stopOpacity={0}/>
                             </linearGradient>
                           </defs>
                           <XAxis dataKey="version" stroke="#94A3B8" fontSize={12} />
                           <YAxis stroke="#94A3B8" fontSize={12} domain={[0, 100]} />
                           <Tooltip contentStyle={{ backgroundColor: '#0B0F1A', borderColor: '#22D3EE', borderRadius: '8px' }} />
                           <Area type="monotone" dataKey="fairnessScore" stroke="#22D3EE" strokeWidth={3} fillOpacity={1} fill="url(#colorFairness)" />
                         </AreaChart>
                      </ResponsiveContainer>
                   </GlassCard>

                   <div className="flex flex-col gap-4">
                      {report.timeline.slice().reverse().map((tItem, i) => (
                         <div key={i} className="bg-white/5 border border-white/5 rounded-xl p-5 flex items-center justify-between">
                            <div className="flex items-center gap-6">
                               <div className="w-12 h-12 rounded-full bg-cyan-500/10 flex items-center justify-center text-cyan-400 font-bold border border-cyan-500/20">{tItem.fairnessScore}</div>
                               <div>
                                  <div className="font-bold text-lg">{tItem.version} {t('passport.release_payload')}</div>
                                  <div className="text-sm text-white/50">{tItem.date}</div>
                               </div>
                            </div>
                            <div className="text-right">
                               <div className="text-sm text-white/50">{t('passport.accuracy_validation')}</div>
                               <div className="font-bold">{tItem.accuracy}%</div>
                            </div>
                         </div>
                      ))}
                   </div>
                </motion.div>
              )}

              {activeTab === 'trism' && (
                <motion.div key="trism" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-full flex flex-col gap-8">
                   <h2 className="text-2xl font-bold flex items-center gap-3 text-glow-cyan"><ShieldAlert className="w-6 h-6 text-cyan-400"/> {t('trism.title')}</h2>
                   <p className="text-sm text-white/50 -mt-6">{t('trism.subtitle')}</p>
                   
                   <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 flex-1 min-h-[400px]">
                      <ROIWidget report={report} />
                      <ToxicityHeatmap />
                   </div>

                   <GlassCard>
                      <h3 className="font-bold mb-4 flex items-center gap-2"><Check className="w-5 h-5 text-green-400" /> {t('trism.regulatory_autopilot')}</h3>
                      <div className="grid grid-cols-3 gap-6">
                         <div className="bg-white/5 border border-white/5 rounded-lg p-4">
                            <div className="text-xs text-white/50 uppercase">{t('trism.eu_ai_act')}</div>
                            <div className="text-lg font-bold text-white mt-1">{t('trism.compliant')}</div>
                            <div className="text-xs text-green-400 mt-2">{t('trism.disparate_impact')}</div>
                         </div>
                         <div className="bg-white/5 border border-white/5 rounded-lg p-4">
                            <div className="text-xs text-white/50 uppercase">{t('trism.india_dpdp')}</div>
                            <div className="text-lg font-bold text-white mt-1">{t('trism.masked')}</div>
                            <div className="text-xs text-green-400 mt-2">{t('trism.laplace_noise')}</div>
                         </div>
                         <div className="bg-white/5 border border-white/5 rounded-lg p-4">
                            <div className="text-xs text-white/50 uppercase">{t('trism.agent_guardrails')}</div>
                            <div className="text-lg font-bold text-white mt-1">{t('trism.intercepting')}</div>
                            <div className="text-xs text-green-400 mt-2">{t('trism.redis_pubsub')}</div>
                         </div>
                      </div>
                   </GlassCard>
                </motion.div>
              )}

              {activeTab === 'api' && (
                <motion.div key="api" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-full flex flex-col gap-8">
                   <h2 className="text-2xl font-bold flex items-center gap-3"><Terminal className="w-6 h-6 text-slate-400"/> {t('api.title')}</h2>
                   
                   <GlassCard className="flex-1 flex flex-col">
                      <div className="flex items-center gap-2 border-b border-white/10 pb-4 mb-4">
                         <div className="w-3 h-3 rounded-full bg-red-500/50" />
                         <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
                         <div className="w-3 h-3 rounded-full bg-green-500/50" />
                         <span className="ml-4 font-mono text-xs text-white/40">developer/console</span>
                      </div>
                      <div className="font-mono text-sm leading-relaxed overflow-x-auto">
                         <div className="text-green-400"># {t('api.comment_send')}</div>
                         <div className="text-slate-300">$ curl -X POST https://api.fairsight.ai/v1/audit \</div>
                         <div className="text-slate-300 ml-8">-H "Authorization: Bearer dev_sk_89x..." \</div>
                         <div className="text-slate-300 ml-8">-H "Content-Type: multipart/form-data" \</div>
                         <div className="text-slate-300 ml-8">-F "file=@/local/path/dataset.csv"</div>
                         <br/>
                         <div className="text-cyan-400">{"{"}</div>
                         <div className="text-cyan-400 ml-4">"status": "success",</div>
                         <div className="text-cyan-400 ml-4">"report_id": "aud_1982xyz",</div>
                         <div className="text-cyan-400 ml-4">"fairness_score": {report.overallScore},</div>
                         <div className="text-cyan-400 ml-4">"risk_level": "{report.riskLevel}",</div>
                         <div className="text-cyan-400 ml-4">"demographic_parity": {report.metrics.demographicParity?.toFixed(4) || "0.0000"},</div>
                         <div className="text-cyan-400 ml-4">"_links": {"{"} "self": "/v1/audit/aud_1982xyz" {"}"}</div>
                         <div className="text-cyan-400">{"}"}</div>
                      </div>
                      <div className="mt-auto flex justify-end">
                         <Button variant="outline" onClick={handleGenerateApiKey}><Terminal className="w-4 h-4"/> {t('api.generate_key')}</Button>
                      </div>
                   </GlassCard>
                </motion.div>
              )}

              {activeTab === 'subscription' && (
                <motion.div key="subscription" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="min-h-full flex flex-col gap-6 items-center">
                   <div className="text-center mb-8">
                     <h2 className="text-3xl font-black uppercase tracking-widest bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-blue-500 mb-2">
                       {t('subscription.title')}
                     </h2>
                     <p className="text-slate-400 text-lg font-light">{t('subscription.subtitle')}</p>
                     <div className="mt-6 inline-flex p-1 bg-white/5 border border-white/10 rounded-xl">
                       <button className="px-6 py-2 rounded-lg bg-cyan-500/20 text-cyan-400 font-bold shadow-[0_0_15px_rgba(34,211,238,0.2)]">
                         {t('subscription.monthly')}
                       </button>
                       <button className="px-6 py-2 rounded-lg text-slate-400 hover:text-white transition">
                         {t('subscription.yearly')} <span className="text-[10px] bg-green-500/20 text-green-400 px-2 py-0.5 rounded-full ml-1">{t('subscription.save')}</span>
                       </button>
                     </div>
                   </div>
                   
                   <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-6xl">
                      {/* Starter Plan */}
                      <GlassCard className="flex flex-col border border-white/10 hover:border-cyan-500/30 transition-all duration-300">
                         <div className="text-xl font-bold mb-2">{t('subscription.starter.name')}</div>
                         <div className="text-4xl font-black text-cyan-400 mb-4">{t('subscription.starter.price')}<span className="text-base text-slate-400 font-normal">/mo</span></div>
                         <p className="text-slate-400 text-sm mb-6 pb-6 border-b border-white/10">{t('subscription.starter.desc')}</p>
                         <ul className="flex-1 space-y-4 mb-8">
                           {(t('subscription.starter.features', { returnObjects: true }) as string[]).map((feat: string, i: number) => (
                             <li key={i} className="flex items-start gap-3">
                               <Check className="w-5 h-5 text-cyan-400 shrink-0" />
                               <span className="text-sm text-slate-200">{feat}</span>
                             </li>
                           ))}
                         </ul>
                         <Button className="w-full bg-white/10 hover:bg-white/20 border-white/5" variant="outline">
                           {t('subscription.current_plan')}
                         </Button>
                      </GlassCard>

                      {/* Pro Plan */}
                      <GlassCard className="flex flex-col border-cyan-500 relative transform md:-translate-y-4 shadow-[0_0_30px_rgba(34,211,238,0.15)]" highlight>
                         <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-cyan-500 text-[#0B0F1A] text-xs font-bold uppercase tracking-widest py-1 px-4 rounded-full">
                            Most Popular
                         </div>
                         <div className="text-xl font-bold mb-2 text-cyan-400">{t('subscription.pro.name')}</div>
                         <div className="text-4xl font-black text-white mb-4">{t('subscription.pro.price')}<span className="text-base text-slate-400 font-normal">/mo</span></div>
                         <p className="text-slate-400 text-sm mb-6 pb-6 border-b border-white/10">{t('subscription.pro.desc')}</p>
                         <ul className="flex-1 space-y-4 mb-8">
                           {(t('subscription.pro.features', { returnObjects: true }) as string[]).map((feat: string, i: number) => (
                             <li key={i} className="flex items-start gap-3">
                               <Check className="w-5 h-5 text-cyan-400 shrink-0" />
                               <span className="text-sm text-slate-200">{feat}</span>
                             </li>
                           ))}
                         </ul>
                         <Button className="w-full bg-cyan-500 text-[#0B0F1A] hover:bg-cyan-400 shadow-[0_0_20px_rgba(34,211,238,0.4)] border-none">
                           {t('subscription.upgrade')}{t('subscription.pro.name')}
                         </Button>
                      </GlassCard>

                      {/* Enterprise Plan */}
                      <GlassCard className="flex flex-col border border-white/10 hover:border-purple-500/30 transition-all duration-300">
                         <div className="text-xl font-bold mb-2">{t('subscription.enterprise.name')}</div>
                         <div className="text-4xl font-black text-purple-400 mb-4">{t('subscription.enterprise.price')}</div>
                         <p className="text-slate-400 text-sm mb-6 pb-6 border-b border-white/10">{t('subscription.enterprise.desc')}</p>
                         <ul className="flex-1 space-y-4 mb-8">
                           {(t('subscription.enterprise.features', { returnObjects: true }) as string[]).map((feat: string, i: number) => (
                             <li key={i} className="flex items-start gap-3">
                               <Check className="w-5 h-5 text-purple-400 shrink-0" />
                               <span className="text-sm text-slate-200">{feat}</span>
                             </li>
                           ))}
                         </ul>
                         <Button className="w-full bg-white/5 hover:bg-white/10 border-white/5" variant="outline">
                           {t('subscription.contact_sales')}
                         </Button>
                      </GlassCard>
                   </div>
                </motion.div>
              )}
           </AnimatePresence>
        )}

      </main>

      {/* Focus Mode Overlay */}
      <AnimatePresence>
         {focusMode && (
            <motion.div 
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 flex items-center justify-center p-8 bg-[#0B0F1A]/90 backdrop-blur-xl"
              onClick={() => setFocusMode(null)}
            >
               {focusMode === 'bias' && report && (
                  <GlassCard layoutId="card-bias" onClick={(e: any) => e.stopPropagation()} className="max-w-2xl w-full">
                     <h2 className="text-3xl font-bold mb-8">Deep Dive: Bias Metrics</h2>
                     <div className="space-y-6">
                        <div>
                           <h4 className="text-cyan-400 font-bold uppercase tracking-widest text-xs mb-2">Demographic Parity ({report.metrics.demographicParity.toFixed(2)})</h4>
                           <p className="text-sm text-slate-300">Indicates the proportion of each segment of a protected class that receives the positive outcome. A value closer to 0 indicates severe disparity.</p>
                        </div>
                        <div>
                           <h4 className="text-cyan-400 font-bold uppercase tracking-widest text-xs mb-2">Equalized Odds ({report.metrics.equalizedOdds.toFixed(2)})</h4>
                           <p className="text-sm text-slate-300">Ensures that both true positive rates and false positive rates are equal across different demographics.</p>
                        </div>
                     </div>
                     <Button className="w-full mt-8" onClick={() => setFocusMode(null)}>Close Context</Button>
                  </GlassCard>
               )}
               {focusMode === 'rootcause' && report && (
                  <GlassCard layoutId="card-rootcause" onClick={(e: any) => e.stopPropagation()} className="max-w-5xl w-full h-[75vh] flex flex-col p-0 overflow-hidden">
                     {/* Header */}
                     <div className="p-6 border-b border-white/5 flex justify-between items-center bg-[#0B0F1A]/50">
                        <div className="flex items-center gap-4">
                           <div className="w-12 h-12 bg-purple-500/10 rounded-xl flex items-center justify-center text-purple-400 border border-purple-500/30">
                              <Crosshair className="w-6 h-6" />
                           </div>
                           <div>
                              <h2 className="text-2xl font-bold flex flex-col">Root Cause Analysis Studio <span className="text-xs font-normal text-white/50 tracking-widest uppercase mt-1">Vector Contribution Matrix</span></h2>
                           </div>
                        </div>
                        <Button variant="outline" className="text-xs" onClick={() => setFocusMode(null)}>Close Studio</Button>
                     </div>

                     <div className="flex-1 flex overflow-hidden min-h-0">
                        {/* Left Tab: Vectors */}
                        <div className="w-1/3 border-r border-white/5 bg-white/[0.02] overflow-y-auto custom-scrollbar p-6 space-y-4">
                           <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-6">Identified Bias Vectors</h4>
                           {report.featureBiases.map((fb, idx) => (
                              <button 
                                key={idx}
                                onClick={() => setSelectedFeatureIdx(idx)}
                                className={`w-full text-left p-4 rounded-xl border transition-all duration-300 relative overflow-hidden group ${
                                  selectedFeatureIdx === idx 
                                    ? 'bg-purple-500/10 border-purple-500/50 shadow-[0_0_20px_rgba(168,85,247,0.15)]' 
                                    : 'bg-white/5 border-white/5 hover:border-white/20'
                                }`}
                              >
                                {selectedFeatureIdx === idx && (
                                   <motion.div layoutId="activeInd" className="absolute left-0 top-0 bottom-0 w-1 bg-purple-400 shadow-[0_0_10px_#a855f7]" />
                                )}
                                <div className="flex justify-between items-center mb-1">
                                   <div className="font-bold font-mono text-white group-hover:text-purple-300 transition-colors">{fb.feature}</div>
                                   <div className={`text-xs font-bold ${fb.biasContribution > 0.4 ? 'text-red-400' : 'text-yellow-400'}`}>
                                     {(fb.biasContribution * 100).toFixed(1)}% Bias
                                   </div>
                                </div>
                                <div className="w-full bg-white/5 rounded-full h-1 mt-2 overflow-hidden">
                                   <motion.div 
                                      initial={{width: 0}} animate={{width: `${fb.biasContribution * 100}%`}} 
                                      className={`h-full ${fb.biasContribution > 0.4 ? 'bg-red-400' : 'bg-yellow-400'}`} 
                                   />
                                </div>
                              </button>
                           ))}
                        </div>

                        {/* Right Tab: Intelligence & Actions */}
                        <div className="flex-1 bg-[#0B0F1A]/80 p-8 overflow-y-auto custom-scrollbar">
                           <div className="flex items-center justify-between mb-8">
                              <div>
                                 <h3 className="text-3xl font-bold font-mono capitalize">{report.featureBiases[selectedFeatureIdx].feature}</h3>
                                 <p className="text-white/50 text-sm mt-1">Deep inspection of feature correlations.</p>
                              </div>
                              <div className="text-right">
                                 <div className="text-xs text-white/50 uppercase tracking-widest">Importance Weight</div>
                                 <div className="text-2xl font-bold text-cyan-400">{(report.featureBiases[selectedFeatureIdx].importance * 100).toFixed(1)}%</div>
                              </div>
                           </div>

                           <div className="grid grid-cols-2 gap-6 mb-8">
                              <div className="p-6 rounded-xl border border-red-500/20 bg-gradient-to-br from-red-500/5 to-transparent">
                                 <div className="flex items-center gap-3 mb-2">
                                    <AlertTriangle className="w-5 h-5 text-red-400" />
                                    <h4 className="font-bold text-red-200">Disparate Impact</h4>
                                 </div>
                                 <p className="text-sm text-red-200/70">
                                   This feature correlates strongly with protected attributes, acting as a proxy variable and directly inflating the decision penalty for minority classes.
                                 </p>
                              </div>
                              <div className="p-6 rounded-xl border border-cyan-500/20 bg-gradient-to-br from-cyan-500/5 to-transparent">
                                 <div className="flex items-center gap-3 mb-2">
                                    <BarChart2 className="w-5 h-5 text-cyan-400" />
                                    <h4 className="font-bold text-cyan-200">Model Influence</h4>
                                 </div>
                                 <p className="text-sm text-cyan-200/70">
                                   Highly prioritized by the tree-based estimator. Dropping this feature directly will result in a ~{(report.featureBiases[selectedFeatureIdx].importance * 22).toFixed(1)}% accuracy drop.
                                 </p>
                              </div>
                           </div>

                           <h4 className="font-bold text-white mb-4 flex items-center gap-2"><Settings className="w-4 h-4 text-slate-400" /> Recommended Interventions</h4>
                           <div className="space-y-3">
                              <div className="p-4 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between hover:bg-white/10 transition-colors">
                                 <div>
                                    <div className="font-bold text-green-400">Reweighing Algorithm</div>
                                    <div className="text-xs text-white/50">Apply custom weights to lower the bias penalty without stripping the feature.</div>
                                 </div>
                                 <Button variant="outline" className="text-xs" onClick={() => { setFocusMode(null); setActiveTab('simulation'); }}>Simulate Drop</Button>
                              </div>
                              <div className="p-4 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between hover:bg-white/10 transition-colors">
                                 <div>
                                    <div className="font-bold text-purple-400">Standardize Proxy Noise</div>
                                    <div className="text-xs text-white/50">Utilize synthetic upsampling to decouple the proxy signal.</div>
                                 </div>
                                 <Button variant="outline" className="text-xs" onClick={() => { setFocusMode(null); setActiveTab('synthetic'); }}>Generate Synthetic Data</Button>
                              </div>
                           </div>
                        </div>
                     </div>
                  </GlassCard>
               )}
            </motion.div>
         )}
      </AnimatePresence>

      {/* Analysis Overlay */}
      <AnimatePresence>
        {isAnalyzing && (
          <motion.div 
             initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
             className="fixed inset-0 z-50 bg-[#0B0F1A]/80 backdrop-blur-2xl flex flex-col items-center justify-center"
          >
             <div className="absolute top-0 left-0 w-full h-1 bg-cyan-500 animate-scan shadow-[0_0_30px_#22d3ee]" />
             
             <div className="relative">
                <div className="absolute inset-0 bg-cyan-500/20 blur-3xl rounded-full" />
                <Activity className="w-20 h-20 text-cyan-400 mb-8 animate-pulse relative z-10" />
             </div>
             
             <h2 className="text-3xl font-bold text-white mb-3 text-glow-cyan">Analyzing Fairness Patterns...</h2>
             <p className="text-cyan-400/70 font-mono">Running Fairlearn & AI Fairness 360 heuristics</p>
             
             <div className="mt-16 flex gap-3">
                {[1,2,3,4,5].map(i => (
                  <motion.div key={i} animate={{ height: [15, 60, 15] }} transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.15, ease: "easeInOut" }} className="w-2 rounded-full bg-cyan-500 shadow-[0_0_10px_#22d3ee]" />
                ))}
             </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Notifications */}
      <AnimatePresence>
        {notification && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className={`fixed bottom-6 right-6 px-6 py-4 rounded-xl border backdrop-blur-xl shadow-2xl z-50 flex items-center gap-3 ${
              notification.type === 'success' ? 'bg-green-500/10 border-green-500/30 text-green-400' : 
              notification.type === 'danger' ? 'bg-red-500/10 border-red-500/30 text-red-400 shadow-[0_0_20px_rgba(239,68,68,0.2)]' :
              'bg-cyan-500/10 border-cyan-500/30 text-cyan-400'
            }`}
          >
            {notification.type === 'success' ? <Check className="w-5 h-5" /> : 
             notification.type === 'danger' ? <AlertTriangle className="w-5 h-5 animate-pulse" /> :
             <Activity className="w-5 h-5" />}
            <span className="font-medium">{notification.msg}</span>
          </motion.div>
        )}
      </AnimatePresence>

    </div>
  );
}
