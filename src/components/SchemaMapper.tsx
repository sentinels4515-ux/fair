import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GlassCard, Button } from './ui/core';
import { Check, Columns, Target, Combine, ArrowRight, X, Shuffle, AlertTriangle, Sparkles, AlertCircle, Info, Rocket } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface SchemaMapping {
  target: string;
  prediction: string;
  sensitiveAttrs: string[];
}

interface SchemaMapperProps {
  headers: string[];
  file: File;
  onMapComplete: (mapping: SchemaMapping, file: File) => void;
  onCancel: () => void;
}

interface ColumnSuggestion {
  column: string;
  confidence: number;
  reason: string;
}

interface AnalysisResult {
  target: ColumnSuggestion[];
  prediction: ColumnSuggestion[];
  sensitive: ColumnSuggestion[];
}

// Mocked API call for analyzing columns
const analyzeColumns = async (headers: string[]): Promise<AnalysisResult> => {
  await new Promise((resolve) => setTimeout(resolve, 1000));

  const result: AnalysisResult = { target: [], prediction: [], sensitive: [] };

  headers.forEach((h) => {
    const lower = h.toLowerCase();

    // Target
    if (['target', 'label', 'approved', 'status', 'outcome', 'default', 'churn', 'hired'].includes(lower)) {
      result.target.push({ column: h, confidence: 94, reason: 'Detected as a likely target because it has binary outcomes.' });
    } else if (lower.includes('class') || lower.includes('real')) {
      result.target.push({ column: h, confidence: 85, reason: 'Name suggests historical ground truth.' });
    }

    // Prediction
    if (['prediction', 'pred', 'score', 'prob', 'probability', 'output', 'model_prediction'].includes(lower)) {
      result.prediction.push({ column: h, confidence: 96, reason: 'Highly matches standard model output naming.' });
    }

    // Sensitive
    if (['gender', 'sex', 'race', 'ethnicity', 'age', 'nationality', 'religion', 'disability'].includes(lower)) {
      result.sensitive.push({ column: h, confidence: 98, reason: 'Protected attribute under standard fairness guidelines.' });
    } else if (['zip', 'location', 'income', 'marital_status'].includes(lower)) {
      result.sensitive.push({ column: h, confidence: 75, reason: 'Often acts as a proxy for protected attributes.' });
    }
  });

  // Sort by confidence
  result.target.sort((a, b) => b.confidence - a.confidence);
  result.prediction.sort((a, b) => b.confidence - a.confidence);
  result.sensitive.sort((a, b) => b.confidence - a.confidence);

  return result;
};

export default function SchemaMapper({ headers, file, onMapComplete, onCancel }: SchemaMapperProps) {
  const { t } = useTranslation();
  const [mapping, setMapping] = useState<SchemaMapping>({
    target: '',
    prediction: '',
    sensitiveAttrs: [],
  });

  const [suggestions, setSuggestions] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showAutoConfigAnim, setShowAutoConfigAnim] = useState(false);

  useEffect(() => {
    setIsAnalyzing(true);
    analyzeColumns(headers).then((data) => {
      setSuggestions(data);
      setIsAnalyzing(false);
      
      // Auto-fill behavior
      setMapping({
        target: data.target.length > 0 ? data.target[0].column : '',
        prediction: data.prediction.length > 0 ? data.prediction[0].column : '',
        sensitiveAttrs: data.sensitive.map((s) => s.column),
      });
    });
  }, [headers]);

  const toggleSensitiveAttr = (header: string) => {
    setMapping((prev) => ({
      ...prev,
      sensitiveAttrs: prev.sensitiveAttrs.includes(header)
        ? prev.sensitiveAttrs.filter((h) => h !== header)
        : [...prev.sensitiveAttrs, header],
    }));
  };

  const setSingleAttr = (type: 'target' | 'prediction', header: string) => {
    setMapping((prev) => ({
      ...prev,
      [type]: prev[type] === header ? '' : header,
    }));
  };

  const autoConfigure = () => {
    if (!suggestions) return;
    setShowAutoConfigAnim(true);
    setTimeout(() => setShowAutoConfigAnim(false), 800);
    setMapping({
      target: suggestions.target.length > 0 ? suggestions.target[0].column : '',
      prediction: suggestions.prediction.length > 0 ? suggestions.prediction[0].column : '',
      sensitiveAttrs: suggestions.sensitive.map((s) => s.column),
    });
  };

  const isReady = mapping.target && mapping.prediction && mapping.sensitiveAttrs.length > 0;

  const handleIntegrate = () => {
    if (!isReady) return;
    setIsProcessing(true);
    setTimeout(() => {
      onMapComplete(mapping, file);
    }, 1200);
  };

  if (isProcessing) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center">
        <motion.div
          animate={{ rotate: 360, scale: [1, 1.2, 1] }}
          transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
        >
          <Combine className="w-16 h-16 text-cyan-400 opacity-80" />
        </motion.div>
        <h3 className="text-xl font-bold mt-6 text-glow-cyan">Neural Processing...</h3>
        <p className="text-sm text-white/50 mt-2">Injecting dataframe schema into FairSight logic engine.</p>
      </div>
    );
  }

  const renderSection = (
    title: string,
    description: string,
    icon: React.ElementType,
    type: 'target' | 'prediction' | 'sensitive',
    colorClass: string,
    glowClass: string,
    borderClass: string,
    bgClass: string,
    selection: string | string[],
    onSelect: (h: string) => void
  ) => {
    const isMulti = type === 'sensitive';
    const sectionSuggestions = suggestions?.[type] || [];
    const suggestedColumns = sectionSuggestions.map((s) => s.column);

    let hasWarning = false;
    if (isMulti) {
      hasWarning = (selection as string[]).some((s) => !suggestedColumns.includes(s));
    } else {
      hasWarning = selection !== '' && !suggestedColumns.includes(selection as string);
    }

    return (
      <div className={`bg-black/30 border border-white/10 rounded-2xl p-5 flex flex-col gap-4 relative transition-all duration-300 ${showAutoConfigAnim ? `shadow-[0_0_30px_rgba(34,211,238,0.2)] border-cyan-500/50` : ''}`}>
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2 font-black tracking-wide uppercase text-sm">
            {React.createElement(icon, { className: `w-5 h-5 ${colorClass}` })} {title}
          </div>
          <div className="text-xs text-white/40 font-medium">{description}</div>
          {sectionSuggestions.length > 0 && (
             <div className="text-[10px] text-cyan-400 uppercase tracking-widest flex items-center gap-1 mt-1 font-bold">
                <Sparkles className="w-3 h-3" /> {t('orchestration.recommended')}
             </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3 max-h-[300px] overflow-y-auto custom-scrollbar pt-2">
          {headers.map((h) => {
            const isSelected = isMulti ? (selection as string[]).includes(h) : selection === h;
            const suggestion = sectionSuggestions.find((s) => s.column === h);
            const isSuggested = !!suggestion;

            let btnBorder = 'border-transparent';
            let btnBg = 'bg-white/5 hover:bg-white/10';
            let btnText = 'text-white/60';
            let iconEl = null;

            if (isSelected) {
              btnBorder = borderClass;
              btnBg = bgClass;
              btnText = colorClass;
              if (isSuggested) {
                btnBorder += ` ${glowClass}`;
              }
            } else if (isSuggested) {
              btnBorder = 'border-cyan-500/30 border-dashed hover:border-cyan-500';
              btnBg = 'bg-cyan-500/5';
              btnText = 'text-cyan-300';
            }

            return (
              <motion.button
                key={`${type}-${h}`}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onSelect(h)}
                title={suggestion?.reason}
                className={`group relative px-4 py-2 rounded-xl text-sm font-medium transition-all duration-300 border flex flex-col items-center gap-1 w-[120px] ${btnBorder} ${btnBg} ${btnText}`}
              >
                <span className="truncate w-full text-center">{h}</span>
                
                {isSuggested && (
                   <span className="text-[9px] bg-cyan-500/20 text-cyan-400 px-1.5 py-0.5 rounded font-bold uppercase tracking-widest flex items-center gap-1 mt-0.5">
                      {suggestion.confidence}% <Info className="w-2.5 h-2.5 opacity-50" />
                   </span>
                )}
                {isSelected && !isSuggested && (
                   <span className="absolute -top-1 -right-1 text-red-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      <AlertCircle className="w-4 h-4 bg-[#0B0F1A] rounded-full" />
                   </span>
                )}
                {isMulti && isSuggested && type === 'sensitive' && (
                   <span className="absolute -top-1 -right-1">
                      <AlertTriangle className="w-4 h-4 text-orange-400 bg-[#0B0F1A] rounded-full" />
                   </span>
                )}
              </motion.button>
            );
          })}
        </div>
        
        <AnimatePresence>
           {hasWarning && (
              <motion.div 
                 initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                 className="mt-2 text-xs text-red-400 flex items-start gap-1.5 bg-red-500/10 p-2 rounded-lg border border-red-500/20"
              >
                 <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
                 <span>{t('orchestration.warning')}</span>
              </motion.div>
           )}
        </AnimatePresence>
      </div>
    );
  };

  return (
    <GlassCard className="max-w-6xl w-full mx-auto flex flex-col gap-6 relative overflow-hidden animate-in fade-in slide-in-from-bottom-4 zoom-in-95 duration-500 shadow-2xl border-white/10">
      <div className="absolute top-0 right-0 p-4 z-10">
        <button onClick={onCancel} className="p-2 rounded-xl text-white/40 hover:text-white hover:bg-white/5 transition-all"><X className="w-5 h-5" /></button>
      </div>

      <div className="text-center mt-2 relative">
         <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 h-32 bg-cyan-500/20 blur-[60px] rounded-full pointer-events-none" />
        <h2 className="text-3xl font-black tracking-widest uppercase flex items-center justify-center gap-3">
          <Columns className="w-6 h-6 text-cyan-400" /> {t('orchestration.title')}
        </h2>
        <p className="text-white/50 mt-2 font-medium">{t('orchestration.subtitle')}</p>
      </div>

      {isAnalyzing ? (
        <div className="flex flex-col items-center justify-center py-20 gap-4">
          <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }}>
            <Sparkles className="w-8 h-8 text-cyan-400" />
          </motion.div>
          <div className="text-sm font-bold text-cyan-400 tracking-widest uppercase animate-pulse">{t('orchestration.analyzing')}</div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 relative z-10">
            {renderSection(
              t('orchestration.target.title'),
              t('orchestration.target.desc'),
              Target,
              'target',
              'text-indigo-400',
              'shadow-[0_0_15px_rgba(99,102,241,0.4)]',
              'border-indigo-500',
              'bg-indigo-500/10',
              mapping.target,
              (h) => setSingleAttr('target', h)
            )}

            {renderSection(
              t('orchestration.prediction.title'),
              t('orchestration.prediction.desc'),
              Shuffle,
              'prediction',
              'text-fuchsia-400',
              'shadow-[0_0_15px_rgba(217,70,239,0.4)]',
              'border-fuchsia-500',
              'bg-fuchsia-500/10',
              mapping.prediction,
              (h) => setSingleAttr('prediction', h)
            )}

            {renderSection(
              t('orchestration.sensitive.title'),
              t('orchestration.sensitive.desc'),
              Combine,
              'sensitive',
              'text-purple-400',
              'shadow-[0_0_15px_rgba(192,38,211,0.4)]',
              'border-purple-500',
              'bg-purple-500/10',
              mapping.sensitiveAttrs,
              toggleSensitiveAttr
            )}
          </div>

          <div className="bg-slate-900/50 border border-white/5 rounded-xl p-4 mt-6">
            <h3 className="text-white/80 font-bold mb-3 flex items-center gap-2">
              <Info className="w-4 h-4 text-cyan-400" /> {t('orchestration.insights.title')}
            </h3>
            <ul className="space-y-2 text-sm">
              {!mapping.target ? (
                <li className="flex items-start gap-2 text-red-400"><X className="w-4 h-4 mt-0.5 shrink-0" /> {t('orchestration.insights.no_target')}</li>
              ) : (
                <li className="flex items-start gap-2 text-green-400"><Check className="w-4 h-4 mt-0.5 shrink-0" /> {t('orchestration.insights.target_ok')}</li>
              )}
              
              {!mapping.prediction ? (
                <li className="flex items-start gap-2 text-red-400"><X className="w-4 h-4 mt-0.5 shrink-0" /> {t('orchestration.insights.no_prediction')}</li>
              ) : (
                <li className="flex items-start gap-2 text-green-400"><Check className="w-4 h-4 mt-0.5 shrink-0" /> {t('orchestration.insights.prediction_ok')}</li>
              )}

              {mapping.sensitiveAttrs.length === 0 ? (
                <li className="flex items-start gap-2 text-red-400"><X className="w-4 h-4 mt-0.5 shrink-0" /> {t('orchestration.insights.no_sensitive')}</li>
              ) : (
                <li className="flex items-start gap-2 text-green-400"><Check className="w-4 h-4 mt-0.5 shrink-0" /> {t('orchestration.insights.sensitive_ok')}</li>
              )}

              {suggestions?.sensitive.map((s) => !mapping.sensitiveAttrs.includes(s.column) && (
                <li key={s.column} className="flex items-start gap-2 text-yellow-400">
                  <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" /> {t('orchestration.insights.unselected_sensitive')} <strong>{s.column}</strong>
                </li>
              ))}
              
              {isReady && suggestions && mapping.sensitiveAttrs.length >= suggestions.sensitive.length && (
                 <li className="flex items-start gap-2 text-cyan-400 font-bold mt-2 pt-2 border-t border-white/5">
                    <Sparkles className="w-4 h-4 mt-0.5 shrink-0" /> {t('orchestration.insights.ready')}
                 </li>
              )}
            </ul>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center mt-4 pt-6 border-t border-white/10 gap-4 z-10">
             <Button
                variant="outline"
                onClick={autoConfigure}
                className="gap-2 bg-gradient-to-r from-cyan-500/10 to-transparent border-cyan-500/30 hover:border-cyan-400 hover:bg-cyan-500/20 text-cyan-300 font-bold uppercase tracking-widest"
             >
                <Rocket className="w-4 h-4" /> {t('orchestration.auto_config')}
             </Button>

            <div className="flex items-center gap-4">
               <div className="text-xs text-white/40 hidden sm:block">Unexpected columns will be ignored.</div>
               <Button
                 onClick={handleIntegrate}
                 disabled={!isReady}
                 className={`gap-3 uppercase font-black tracking-widest px-8 ${isReady ? 'shadow-[0_0_20px_rgba(34,211,238,0.4)] hover:shadow-[0_0_30px_rgba(34,211,238,0.6)] bg-cyan-500 hover:bg-cyan-400 text-slate-900' : 'opacity-50 blur-[1px]'}`}
               >
                 {t('orchestration.initialize')} <ArrowRight className="w-5 h-5" />
               </Button>
            </div>
          </div>
        </>
      )}
    </GlassCard>
  );
}

