
import React, { useState, useEffect, useRef } from 'react';
import { 
  Trash2, ZoomIn, ZoomOut, FileText, Download, Loader2, Scan, ChevronDown, ChevronUp, 
  Calendar, Pencil, Check, X, ArrowLeftRight, Maximize, Calculator, Banknote, HelpCircle,
  Share2, MessageCircle, Send, Plus, PlusCircle, Coins, Wallet, Scale, Eye, Church
} from 'lucide-react';
import { v4 as uuidv4 } from 'uuid';
import { Transaction, TransactionType, MONTHS, shouldShowInChurch, isCoreChurchTransaction } from './types';
import { PaperReport } from './components/PaperReport';
import { ChurchReport } from './components/ChurchReport';
import { InputBar } from './components/InputBar';
import { HelpSystem } from './components/HelpSystem';
import { parseDocument, parseTransactionInput } from './services/geminiService';
import { fetchMuseSync, pushMuseSync, type MuseSyncState } from './services/museSync';
import { AnimatePresence } from 'motion/react';

const DEFAULT_LOGO = "data:image/jpeg;base64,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AAAAAAAAAAAAAAAAAAAAAAAP/PJPfEgAH/PLAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAG/PAnvIQA1PPLQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA9/G0PChFfPPBwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAGUfCpXtvPPOAQAAAAAAAAAAAAAAAAAAAAAAAAAAAABAAAABf/AM97zzzpEAAAgAAAAAAAAAAAAAAAAAAAAAACKENFEFFFp7PzzzzPRKANGGENYAAAAAAAAAAAAAAAAAAAAAwRsHcA0DZBHLLf7MAsJsHASoAAAAAAAAAAAAAAAAAAAAAMGEAADPMkEIATEA0iAAAQEkAAAAAAAAAAAAAAAAAAAAAACVUgAAACIkGF0AaEAAAAwIAAAAAAAAAAAAAAAAAAAAAAAADIMAAAACIAGFOMAAAACiMAAAAAAAAAAAAAAAAAAAAAAAAAAkgAAAAAoACoAAAABKoAAAAAAAAAAAAAAAAAAAAAAAAAABAEAAAAAQFcAAAAAAgAAAAAAAAAAAAAAAAAAAAAAAAwAAAAAAAAAAAAAAwAAwCAwAAAAAAAAAAAAAAAAAAAAcqSAEUoGHQIXEBSnAtGMBtNDgCtRekAAAAAAAAAAAAAAAesjDFQ9CEcGSiNQFYiCMCgcEGGhUNB8AAAAAAAAAAAAABOMJXhLNy9WOBCIBxlTyAUcJP3tEtIbsAAAAAAAAAAAAAAAAAADcD1MEt0scmkEGtelkdcCEAAAAAAAAAAAAAAAAAAAAAAACJVQaW0GGikXw6OjjyD4bIgAAAAAAAAAAAAAAAAAAAAAAAtNf8ADhphLaGTRKL31FlLQDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/8QAAv/aAAwDAQACAAMAAAAQ8888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888S88888888888888888888888888888888888888888888le8888888888888888888888888888888888888888888/588888888888888888888888888888888888888888883a38888888888888888888888888888888888888888859hX88888888888888888888888888888888888888884d7Hue88888888888888888888888888888888888888599kc+d88888888888888888888888888888888888888m9+H+F+t088888888888888888888888888888888884f99t/wCbdvjPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPKffb1ftfD/rFvPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPPL/vfaf/AJHzz77vzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzx733u37vzzz77jzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzx/33Vf6Tzzf77rzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzxr32l35byh776jzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzynb2h37vmT7743zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzwtb8G9Sz777zjzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzLzzzDz8337773zzzjzzzzzzzzzzzzzzzzzzzzzzzyk16740173bj7777lDJ20+62wtzzzzzzzzzzzzzzzzzzzzzTu50PTH8yQ165mz7/DNW+78zzzzzzzzzzzzzzzzzzzzzz3/fzzy0Hfx/zxT/v/AM888Vk88888888888888888888888q908888v8ALNI/9P8AzzzyOBzzzzzzzzzzzzzzzzzzzzzzzzzxvzzzzzj9n+l3zzzzhB3zzzzzzzzzzzzzzzzzzzzzzzzzyfzzzzzzT/8AU88888zv888888888888888888888888888s888888rx9c88888P88888888888888888888880888w88w808088w88x88888x808088888888888888888y292394P98lI89eHWJ18wmXhEw8Sc988888888888888p+sAXDjg/6/4odp/N95k8u/U9NO8+uM88888888888888rexZyf0YfvcWs18u4eLT7tfPLTW+NKZ8888888888888888888Q8yr0bydVu+2/V5828i4a888888888888888888888888g6mtaca46cuBDc2ep0LjM888888888888888888888888X4+uSsQkWpNKvpHfg4AWOW88888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888888/8QAOhEAAgECAwUFBQYFBQAAAAAAAQIDABEEEjEQEyFBUQUiMmFxIDNAUIEUNEJScpEVIzChsUNTYHCA/9oACAECAQE/AP8AxI0iqyg8zYfLe1WK4YODZlYEVhphNAkg5j5Z21LaKOPmzV2LJeB0/K3yztDEb/EMRoOC12J/rn0oEEAjQ/Ku1cZuo90h77a+Q2dlLu8FK/W9YKbMmQ6rp6fKcXiUw8RdtdFHU1LK8sjO5uWNKCxAAuSbCpVEGDjiGthekdkYMp4ioZVlQMPk8sqQxs7mwFYzFPiZSzcBoo2dkYbeSmVh3V09axUu9mNtBwGyCdoXuNOYpHV1DKbg/JWZVUsxsALk12hjmxEll4Iug67I42kdUUXLG1OFweFWJNSNi4ZmgMg5HTy2YTEmNsreA/2+S9qY/esYYz3RqdvZWFEaHESdOFTymWQk/SgCSAKijCRqnQVi4t1KbaHiNmBxF/5bH9PyPtXG7tdyh7zDieg24HCnETqv4RxasbKFURJwA12YGLM5c6L/AJ2doJeMN0OwEqQRqKhkEkav1+Q4mZYIXkPIVI7SOzsbljc7cDCMLhC7DvEXNMxZix1J2YeIRRKv1OzGfd329nvwdPqPkPbcvCOIep29nwb/ABKA6Diax8nBYx6nZgo88tzovHbjmtAR1I24NrTr53HyHtn70v6NvYkfvX9BWKbNO587bMCloc3Njt7Qe5ROnE7cL94j9fkPbcJvHKPQ7exPu8n6qm97J+o7MMLQR+mx3CKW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";

const getThirtyDaysAgo = () => {
  const d = new Date();
  d.setDate(d.getDate() - 30);
  return d;
};

const safeParseJSON = (str: string | null) => {
  if (!str) return null;
  try {
    const val = JSON.parse(str);
    if (val && typeof val === 'object') return val;
  } catch (e) {
    console.error("Erro ao analisar JSON de armazenamento:", e);
  }
  return null;
};

const evaluateSimpleExpression = (expr: string): number => {
  // Sanitize down to numbers, basic math operators, decimals and spaces
  const sanitized = expr.replace(/[^0-9+\-*/. ]/g, '');
  if (!sanitized.trim()) return 0;
  try {
    if (/^[0-9+\-*/. ]+$/.test(sanitized)) {
      const fn = new Function(`return (${sanitized});`);
      const val = fn();
      if (typeof val === 'number' && !isNaN(val)) {
        return val;
      }
    }
  } catch (err) {
    console.error("Erro na expressão matemática:", err);
  }
  return 0;
};

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => {
    const d = safeParseJSON(localStorage.getItem('idm_v14_pro_sync'));
    if (d && Array.isArray(d.transactions)) return d.transactions;
    const dOld = safeParseJSON(localStorage.getItem('idm_report_data'));
    if (dOld && Array.isArray(dOld.transactions)) return dOld.transactions;
    return [];
  });

  const [month, setMonth] = useState<string>(() => {
    const d = safeParseJSON(localStorage.getItem('idm_v14_pro_sync'));
    if (d && d.month) return d.month;
    const dOld = safeParseJSON(localStorage.getItem('idm_report_data'));
    if (dOld && dOld.month) return dOld.month;
    return MONTHS[getThirtyDaysAgo().getMonth()];
  });

  const [year, setYear] = useState<string>(() => {
    const d = safeParseJSON(localStorage.getItem('idm_v14_pro_sync'));
    if (d && d.year) return d.year.toString();
    const dOld = safeParseJSON(localStorage.getItem('idm_report_data'));
    if (dOld && dOld.year) return dOld.year.toString();
    return getThirtyDaysAgo().getFullYear().toString();
  });

  const [prevBalance, setPrevBalance] = useState<string>(() => {
    const d = safeParseJSON(localStorage.getItem('idm_v14_pro_sync'));
    if (d) {
      if (d.prevBalance !== undefined) return d.prevBalance.toString();
      if (d.previousBalance !== undefined) return d.previousBalance.toString();
    }
    const dOld = safeParseJSON(localStorage.getItem('idm_report_data'));
    if (dOld) {
      if (dOld.prevBalance !== undefined) return dOld.prevBalance.toString();
      if (dOld.previousBalance !== undefined) return dOld.previousBalance.toString();
    }
    return '0.00';
  });

  const [zoom, setZoom] = useState(0.40); 
  const [logo, setLogo] = useState<string>(() => {
    const d = safeParseJSON(localStorage.getItem('idm_v14_pro_sync'));
    if (d && d.logo) return d.logo;
    const dOld = safeParseJSON(localStorage.getItem('idm_report_data'));
    if (dOld && dOld.logo) return dOld.logo;
    return DEFAULT_LOGO;
  });

  const [isScanning, setIsScanning] = useState(false);
  const [showPreview, setShowPreview] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const [editingId, setEditingId] = useState<string | null>(null);
  const [snapshot, setSnapshot] = useState<Transaction | null>(null);

  // Backup e Recuperação de Lançamentos
  const [showBackupBanner, setShowBackupBanner] = useState(false);
  const [backupCount, setBackupCount] = useState(0);
  const [backupMonth, setBackupMonth] = useState('');
  const [backupData, setBackupData] = useState<any>(null);

  const [showSedeModal, setShowSedeModal] = useState(false);
  const [showPdfModal, setShowPdfModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(false);
  const [pdfType, setPdfType] = useState<'official' | 'church'>('official');
  const [showNewReportModal, setShowNewReportModal] = useState(false);
  const [showAddTransactionModal, setShowAddTransactionModal] = useState(false);
  const [manualAddDay, setManualAddDay] = useState('');
  const [manualAddType, setManualAddType] = useState<TransactionType>(TransactionType.ENTRY);
  const [manualAddDesc, setManualAddDesc] = useState('');
  const [manualAddValue, setManualAddValue] = useState('');
  const [smartAddText, setSmartAddText] = useState('');
  const [isSmartAddLoading, setIsSmartAddLoading] = useState(false);
  const [showManualFields, setShowManualFields] = useState(false);
  const [sedeSummary, setSedeSummary] = useState({ tithe: 0, semidi: 0, total: 0 });

  // Estados para Conciliação / Conferência de Caixa Físico e Bancos (Auto-salvo)
  const [showReconcileModal, setShowReconcileModal] = useState(false);
  const [reconcileNubank, setReconcileNubank] = useState<string>(() => localStorage.getItem('idm_reconcile_nubank_v1') || '');
  const [reconcileCedulas, setReconcileCedulas] = useState<string>(() => localStorage.getItem('idm_reconcile_cedulas_v1') || '');
  const [reconcileMoedas, setReconcileMoedas] = useState<string>(() => localStorage.getItem('idm_reconcile_moedas_v1') || '');

  const handleNubankChange = (val: string) => {
    setReconcileNubank(val);
    localStorage.setItem('idm_reconcile_nubank_v1', val);
  };
  const handleCedulasChange = (val: string) => {
    setReconcileCedulas(val);
    localStorage.setItem('idm_reconcile_cedulas_v1', val);
  };
  const handleMoedasChange = (val: string) => {
    setReconcileMoedas(val);
    localStorage.setItem('idm_reconcile_moedas_v1', val);
  };

  // Calculadora Simples com Memórias em Guias (Max 3) com Auto-salvamento
  const [showCalculator, setShowCalculator] = useState(false);
  const [calcSlots, setCalcSlots] = useState<{ equation: string; display: string; name?: string }[]>(() => {
    const saved = safeParseJSON(localStorage.getItem('idm_calc_slots_v3'));
    if (saved && Array.isArray(saved) && saved.length > 0) {
      return saved.slice(0, 3);
    }
    return [{ equation: '', display: '0' }];
  });
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(() => {
    const savedIdx = Number(localStorage.getItem('idm_active_slot_idx_v3'));
    if (!isNaN(savedIdx) && savedIdx >= 0 && savedIdx < 3) return savedIdx;
    return 0;
  });
  const [copyFeedback, setCopyFeedback] = useState(false);

  // Estados para renomeação de memória via toque longo
  const [renameSlotIdx, setRenameSlotIdx] = useState<number | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const longPressTimeout = useRef<any>(null);
  const isLongPressActive = useRef(false);

  const logoInputRef = useRef<HTMLInputElement>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  // --- Sincronização com o servidor (API do Muse) ---
  // O estado canônico fica no servidor. `museServerVersionRef` guarda a
  // última versão vista; `museApplyingServerRef` evita que um estado vindo
  // do servidor seja reenviado de volta (anti-loop).
  const museServerVersionRef = useRef(0);
  const museApplyingServerRef = useRef(false);
  const museSyncReadyRef = useRef(false);
  const musePushTimerRef = useRef<any>(null);

  const applyMuseServerState = (s: MuseSyncState) => {
    museApplyingServerRef.current = true;
    museServerVersionRef.current = s.version;
    setTransactions(s.transactions);
    setMonth(s.month);
    setYear(String(s.year));
    setPrevBalance(String(s.previousBalance ?? 0));
    if (s.logo) setLogo(s.logo);
  };

  const persistSlots = (slotsList: { equation: string; display: string; name?: string }[]) => {
    localStorage.setItem('idm_calc_slots_v3', JSON.stringify(slotsList));
  };

  const handleCalcKeyPress = (key: string) => {
    setCalcSlots(prev => {
      const targetIdx = activeSlotIdx < prev.length ? activeSlotIdx : 0;
      const slot = prev[targetIdx] || { equation: '', display: '0' };
      let eq = slot.equation;
      let disp = slot.display;

      if (key === 'C') {
        eq = '';
        disp = '0';
      } else if (key === 'Backspace' || key === '⌫') {
        if (eq.length > 0) {
          eq = eq.trim().slice(0, -1).trim();
          if (eq && !/[+\-*/]$/.test(eq)) {
            try {
              const preview = evaluateSimpleExpression(eq);
              disp = Number(preview.toFixed(4)).toString();
            } catch (e) {}
          } else {
            disp = '0';
          }
        } else {
          eq = '';
          disp = '0';
        }
      } else if (key === '=') {
        if (!eq) return prev;
        try {
          const result = evaluateSimpleExpression(eq);
          const displayResult = Number(result.toFixed(4)).toString();
          disp = displayResult;
          eq = displayResult;
        } catch (err) {
          disp = 'Erro';
        }
      } else if (['+', '-', '*', '/'].includes(key)) {
        if (eq) {
          const lastChar = eq.trim().slice(-1);
          if (['+', '-', '*', '/'].includes(lastChar)) {
            eq = eq.trim().slice(0, -1) + ' ' + key + ' ';
          } else {
            eq = eq + ' ' + key + ' ';
          }
        } else {
          eq = disp + ' ' + key + ' ';
        }
      } else {
        if (key === '.' && eq.slice(-1) === '.') return prev;
        const newEq = eq === '0' && key !== '.' ? key : eq + key;
        eq = newEq;
        if (!/[+\-*/]$/.test(newEq)) {
          try {
            const preview = evaluateSimpleExpression(newEq);
            disp = Number(preview.toFixed(4)).toString();
          } catch (e) {}
        }
      }

      const nextSlots = prev.map((s, idx) => idx === targetIdx ? { equation: eq, display: disp } : s);
      persistSlots(nextSlots);
      return nextSlots;
    });
  };

  const handleAddSlot = () => {
    if (calcSlots.length < 3) {
      const nextSlots = [...calcSlots, { equation: '', display: '0' }];
      setCalcSlots(nextSlots);
      persistSlots(nextSlots);
      const nextIdx = nextSlots.length - 1;
      setActiveSlotIdx(nextIdx);
      localStorage.setItem('idm_active_slot_idx_v3', nextIdx.toString());
    }
  };

  const handleStartPress = (idx: number, e: React.MouseEvent | React.TouchEvent) => {
    isLongPressActive.current = false;
    if (longPressTimeout.current) clearTimeout(longPressTimeout.current);

    longPressTimeout.current = setTimeout(() => {
      isLongPressActive.current = true;
      setRenameValue(calcSlots[idx]?.name || '');
      setRenameSlotIdx(idx);
      longPressTimeout.current = null;
    }, 600); // 600ms para toque longo
  };

  const handleEndPress = (idx: number, isClick: boolean) => {
    if (longPressTimeout.current) {
      clearTimeout(longPressTimeout.current);
      longPressTimeout.current = null;
    }
    
    // Se não completou o toque longo e foi um clique intencional
    if (isClick && !isLongPressActive.current) {
      handleSelectSlot(idx);
    }
    isLongPressActive.current = false;
  };

  const handleSelectSlot = (idx: number) => {
    setActiveSlotIdx(idx);
    localStorage.setItem('idm_active_slot_idx_v3', idx.toString());
  };

  const handleRenameSlot = (idx: number, name: string) => {
    setCalcSlots(prev => {
      const nextSlots = prev.map((s, i) => i === idx ? { ...s, name: name || undefined } : s);
      persistSlots(nextSlots);
      return nextSlots;
    });
  };

  const handleCloseSlot = (idxToRemove: number, e: React.MouseEvent) => {
    e.stopPropagation();
    if (calcSlots.length > 1) {
      const nextSlots = calcSlots.filter((_, idx) => idx !== idxToRemove);
      setCalcSlots(nextSlots);
      persistSlots(nextSlots);
      const nextIdx = activeSlotIdx >= nextSlots.length ? nextSlots.length - 1 : activeSlotIdx;
      setActiveSlotIdx(nextIdx);
      localStorage.setItem('idm_active_slot_idx_v3', nextIdx.toString());
    } else {
      // Se for a única aba, limpa o seu valor
      const nextSlots = [{ equation: '', display: '0' }];
      setCalcSlots(nextSlots);
      persistSlots(nextSlots);
      setActiveSlotIdx(0);
      localStorage.setItem('idm_active_slot_idx_v3', '0');
    }
  };

  const handleCloseCalculator = () => {
    setShowCalculator(false);
  };

  const currentSlot = calcSlots[activeSlotIdx] || calcSlots[0] || { equation: '', display: '0' };
  const calcEquation = currentSlot.equation;
  const calcDisplay = currentSlot.display;

  // Escuta teclas de atalho quando a calculadora está aberta
  useEffect(() => {
    if (!showCalculator) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      const allowedKeys = '0123456789+-*/.=cC,';
      if (allowedKeys.includes(e.key)) {
        e.preventDefault();
        const key = e.key === ',' ? '.' : e.key;
        handleCalcKeyPress(key);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleCalcKeyPress('=');
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleCalcKeyPress('Backspace');
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleCloseCalculator();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showCalculator, activeSlotIdx, calcSlots]);

  useEffect(() => {
    // Verifica de forma segura se há backup antigo disponível para restauro
    const oldSaved = localStorage.getItem('idm_report_data');
    if (oldSaved) {
      try {
        const dOld = JSON.parse(oldSaved);
        if (dOld.transactions && dOld.transactions.length > 0) {
          setBackupCount(dOld.transactions.length);
          setBackupMonth(`${dOld.month || 'Desconhecido'}/${dOld.year || '2026'}`);
          setBackupData(dOld);
          
          // Se as transações atuais estiverem vazias ou forem diferentes do backup, oferecemos o banner para recuperação
          if (transactions.length === 0 || JSON.stringify(transactions) !== JSON.stringify(dOld.transactions)) {
            setShowBackupBanner(true);
          }
        }
      } catch(e) { console.error("Erro ao verificar backup antigo:", e); }
    }
  }, []);

  useEffect(() => {
    localStorage.setItem('idm_v14_pro_sync', JSON.stringify({
      transactions, month, year, prevBalance, logo
    }));
    // Envia o estado local ao servidor (com debounce), salvo quando o
    // estado veio do próprio servidor (nesse caso só salva local).
    if (!museSyncReadyRef.current || museApplyingServerRef.current) {
      museApplyingServerRef.current = false;
      return;
    }
    if (musePushTimerRef.current) clearTimeout(musePushTimerRef.current);
    const snapshot = { transactions, month, year, prevBalance, logo };
    musePushTimerRef.current = setTimeout(() => {
      const version = museServerVersionRef.current;
      pushMuseSync(version, {
        month: snapshot.month,
        year: snapshot.year,
        previousBalance: parseFloat(snapshot.prevBalance) || 0,
        logo: snapshot.logo,
        transactions: snapshot.transactions,
      }).then((result) => {
        if (result.ok && typeof result.version === 'number') {
          museServerVersionRef.current = result.version;
        } else if (result.conflict) {
          applyMuseServerState(result.conflict);
        }
      });
    }, 800);
    return () => {
      if (musePushTimerRef.current) clearTimeout(musePushTimerRef.current);
    };
  }, [transactions, month, year, prevBalance, logo]);

  // Carrega o estado do servidor ao abrir e busca atualizações (polling),
  // para que um lançamento enviado pelo Muse apareça na tela sem recarregar.
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      const server = await fetchMuseSync();
      if (cancelled || !server) return;
      museSyncReadyRef.current = true;
      if (server.version > 0) {
        // Servidor é canônico: adota o estado dele.
        applyMuseServerState(server);
      } else if (transactions.length > 0) {
        // Servidor vazio e tela com dados: semeia o servidor com os dados locais.
        const result = await pushMuseSync(0, {
          month, year,
          previousBalance: parseFloat(prevBalance) || 0,
          logo, transactions,
        });
        if (result.ok && typeof result.version === 'number') {
          museServerVersionRef.current = result.version;
        } else if (result.conflict) {
          applyMuseServerState(result.conflict);
        }
      } else {
        museServerVersionRef.current = 0;
      }
    };
    load();
    const interval = setInterval(async () => {
      const server = await fetchMuseSync();
      if (cancelled || !server) return;
      if (server.version > museServerVersionRef.current) {
        applyMuseServerState(server);
      }
    }, 5000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (showAddTransactionModal) {
      setSmartAddText('');
      setShowManualFields(false);
    }
  }, [showAddTransactionModal]);

  const handleRestoreBackup = () => {
    if (backupData) {
      if (backupData.transactions) setTransactions(backupData.transactions);
      if (backupData.month) setMonth(backupData.month);
      if (backupData.year) setYear(backupData.year.toString());
      if (backupData.previousBalance !== undefined) setPrevBalance(backupData.previousBalance.toString());
      else if (backupData.prevBalance !== undefined) setPrevBalance(backupData.prevBalance.toString());
      if (backupData.logo) setLogo(backupData.logo);
      setShowBackupBanner(false);
    }
  };

  const handleJumpTo30DaysAgo = () => {
    const d = getThirtyDaysAgo();
    const targetMonth = MONTHS[d.getMonth()];
    const targetYear = d.getFullYear().toString();
    setMonth(targetMonth);
    setYear(targetYear);
    
    // Tenta restaurar dados de backup antigo se houver
    if (backupData) {
      if (backupData.transactions) setTransactions(backupData.transactions);
      if (backupData.previousBalance !== undefined) setPrevBalance(backupData.previousBalance.toString());
      else if (backupData.prevBalance !== undefined) setPrevBalance(backupData.prevBalance.toString());
      if (backupData.logo) setLogo(backupData.logo);
    }
  };

  const handleAddManualTransaction = (day: string, type: TransactionType, desc: string, valueStr: string) => {
    const val = parseFloat(valueStr);
    if (isNaN(val) || val <= 0) {
      alert("Por favor, insira um valor numérico válido maior que zero.");
      return;
    }

    const cleanDesc = desc.trim().toUpperCase();
    if (!cleanDesc) {
      alert("Por favor, preencha a descrição do lançamento.");
      return;
    }

    const targetDay = (day || new Date().getDate().toString()).padStart(2, '0');
    
    const entryId = uuidv4();
    const exitId = uuidv4();

    const newTx: Transaction = {
      id: entryId,
      day: targetDay,
      description: cleanDesc,
      value: val,
      type: type,
      showInChurch: (cleanDesc === "OFERTA DO CULTO DE CEIA" && type === TransactionType.ENTRY)
    };

    if (cleanDesc === "OFERTA DO CULTO DE CEIA" && type === TransactionType.ENTRY) {
      newTx.linkedId = exitId;
      const linkedTx: Transaction = {
        id: exitId,
        day: targetDay,
        description: "REPASSE SEMIDI",
        value: val,
        type: TransactionType.EXIT,
        linkedId: entryId,
        showInChurch: true
      };
      setTransactions(prev => [...prev, newTx, linkedTx]);
    } else {
      setTransactions(prev => [...prev, newTx]);
    }

    setManualAddDay('');
    setManualAddDesc('');
    setManualAddValue('');
    setManualAddType(TransactionType.ENTRY);
    setShowAddTransactionModal(false);
  };

  const handleSmartAddPDFTransaction = async () => {
    if (!smartAddText.trim() || isSmartAddLoading) return;
    setIsSmartAddLoading(true);
    try {
      const parsed = await parseTransactionInput(smartAddText);
      if (parsed) {
        handleSmartResult(parsed);
        setSmartAddText('');
        setShowAddTransactionModal(false);
      } else {
        alert("Não conseguimos interpretar esse lançamento. Tente por exemplo: 'Arrumar o bebedouro por 250 dia 15' ou 'Dizimo de Maria 100'");
      }
    } catch (e) {
      alert("Houve um erro de processamento temporário. Tente novamente.");
    } finally {
      setIsSmartAddLoading(false);
    }
  };

  // Auto-update Tithe of Headquarters (10%)
  useEffect(() => {
    const titheDesc = "DÍZIMO DA SEDE 10%";
    const titheTx = transactions.find(t => t.description === titheDesc && t.type === TransactionType.EXIT);
    
    const totalEntriesRaw = transactions
      .filter(t => t.type === TransactionType.ENTRY)
      .reduce((sum, t) => sum + (Number(t.value) || 0), 0);
    const totalEntries = Math.round(totalEntriesRaw * 100) / 100;
    
    const correctTitheValue = Math.round(totalEntries * 10) / 100; // 10% rounded to 2 decimals
    
    if (titheTx) {
      // Update only if value is different to avoid infinite loops
      if (Math.abs(titheTx.value - correctTitheValue) > 0.001) {
        setTransactions(prev => prev.map(t => 
          t.id === titheTx.id ? { ...t, value: correctTitheValue } : t
        ));
      }
    } else if (totalEntries > 0) {
      // Create automatically if entries exist
      const lastDay = new Date(parseInt(year), MONTHS.indexOf(month) + 1, 0).getDate().toString().padStart(2, '0');
      setTransactions(prev => [...prev, {
        id: uuidv4(),
        day: lastDay,
        description: titheDesc,
        value: correctTitheValue,
        type: TransactionType.EXIT
      }]);
    }
  }, [transactions, month, year]);

  // Rename existing 'AGUA E ESGOTO' to 'PAG ÁGUA'
  useEffect(() => {
    const normalizeDescription = (desc: any) => {
      if (!desc || typeof desc !== 'string') return false;
      const upper = desc.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
      return upper.includes("AGUA E ESGOTO");
    };

    const hasOldDesc = transactions.some(t => normalizeDescription(t.description));
    if (hasOldDesc) {
      setTransactions(prev => prev.map(t => {
        if (normalizeDescription(t.description)) {
          return { ...t, description: "PAG ÁGUA" };
        }
        return t;
      }));
    }
  }, [transactions]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  const toggleFullScreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen();
    } else if (document.exitFullscreen) {
      document.exitFullscreen();
    }
  };

  const parseCurrency = (val: any): number => {
    if (typeof val === 'number') return val;
    if (typeof val === 'string') {
      // Remove R$, espaços e trata separadores de milhar/decimal brasileiros
      let clean = val.replace(/[R$\s]/g, '');
      if (clean.includes(',') && clean.includes('.')) {
        // Formato 1.234,56 -> 1234.56
        clean = clean.replace(/\./g, '').replace(',', '.');
      } else if (clean.includes(',')) {
        // Formato 1234,56 -> 1234.56
        clean = clean.replace(',', '.');
      }
      return parseFloat(clean) || 0;
    }
    return 0;
  };

  const handleSmartResult = (data: any, isDocument = false) => {
    if (!data) return;

    // Se for um documento completo, limpamos o estado para restaurar exatamente o que foi importado
    if (isDocument) {
      setTransactions([]);
    }

    if (data.header) {
      if (data.header.previousBalance !== undefined) setPrevBalance(parseCurrency(data.header.previousBalance).toString());
      
      if (data.header.month) {
        // Normalização robusta do mês para bater com o array MONTHS (Title Case)
        const foundMonth = MONTHS.find(m => 
          m.toLowerCase() === data.header.month.toLowerCase() ||
          m.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase() === 
          data.header.month.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
        );
        if (foundMonth) setMonth(foundMonth);
      }
      
      if (data.header.year) setYear(data.header.year.toString());
    }
    
    if (data.transactions) {
      const newBatch: Transaction[] = [];
      const rawTxs = data.transactions;

      rawTxs.forEach((t: any) => {
        let desc = (t.description || '').toUpperCase();
        const type = t.type;
        const val = parseCurrency(t.value);
        const day = (t.day || new Date().getDate().toString()).toString().padStart(2, '0');

        // Normalização para consistência
        const isCeia = desc.includes("OFERTA") && (desc.includes("CEIA") || desc.includes("CULTO"));
        const isDizimo = desc.includes("DÍZIMO") || desc.includes("DIZIMO");
        const isOfertaComum = desc.includes("OFERTA") && !isCeia;
        const isAgua = desc.normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes("AGUA E ESGOTO");
        const isSedeTithe = desc.includes("DÍZIMO DA SEDE") || desc.includes("DIZIMO DA SEDE");
        const isRepasse = desc.includes("REPASSE SEMIDI") || desc.includes("SEMID");
        
        if (isCeia) desc = "OFERTA DO CULTO DE CEIA";
        else if (isDizimo && !isSedeTithe) desc = "DÍZIMOS";
        else if (isOfertaComum) desc = "OFERTAS";
        else if (isAgua) desc = "PAG ÁGUA";
        else if (isSedeTithe) desc = "DÍZIMO DA SEDE 10%";
        else if (isRepasse) desc = "REPASSE SEMIDI";

        // Se for Dízimo da Sede, ignoramos pois o app calcula sozinho (evita duplicidade)
        if (desc === "DÍZIMO DA SEDE 10%") return;

        const entryId = uuidv4();
        const exitId = uuidv4();

        const entryTx: Transaction = {
          id: entryId,
          day,
          description: desc,
          value: val,
          type,
          showInChurch: (desc === "OFERTA DO CULTO DE CEIA" && type === TransactionType.ENTRY)
        };
        
        // Lógica de Vínculo para Oferta de Ceia / Repasse SEMIDI
        if (desc === "OFERTA DO CULTO DE CEIA" && type === TransactionType.ENTRY) {
          // Se for importação de documento, tentamos achar o par no lote
          if (isDocument) {
            const pair = rawTxs.find((item: any) => {
              const itemDesc = (item.description || '').toUpperCase();
              const itemVal = parseCurrency(item.value);
              const itemDay = (item.day || day).toString().padStart(2, '0');
              return (itemDesc.includes("REPASSE SEMIDI") || itemDesc.includes("SEMID")) && 
                     itemVal === val && 
                     itemDay === day;
            });
 
            if (pair) {
              // Vincula os dois
              entryTx.linkedId = exitId;
              entryTx.showInChurch = true;
              newBatch.push(entryTx);
              newBatch.push({
                id: exitId,
                day: entryTx.day,
                description: "REPASSE SEMIDI",
                value: entryTx.value,
                type: TransactionType.EXIT,
                linkedId: entryId,
                showInChurch: true
              });
              // Removemos o par do processamento futuro para não duplicar
              const pairIndex = rawTxs.indexOf(pair);
              if (pairIndex > -1) rawTxs.splice(pairIndex, 1);
              return;
            }
          }
 
          // Se não achou par ou não é documento, cria o par automático (comportamento padrão do app)
          if (!isDocument) {
            entryTx.linkedId = exitId;
            entryTx.showInChurch = true;
            newBatch.push(entryTx);
            newBatch.push({
              id: exitId,
              day: entryTx.day,
              description: "REPASSE SEMIDI",
              value: entryTx.value,
              type: TransactionType.EXIT,
              linkedId: entryId,
              showInChurch: true
            });
            return;
          }
        }

        newBatch.push(entryTx);
      });
      
      if (isDocument) {
        setTransactions(newBatch);
      } else {
        setTransactions(prev => [...prev, ...newBatch]);
      }
    }
  };

  const startEditing = (t: Transaction) => {
    setSnapshot({ ...t });
    setEditingId(t.id);
  };

  const updateLive = (id: string, updates: Partial<Transaction>) => {
    setTransactions(prev => {
      const current = prev.find(t => t.id === id);
      if (!current) return prev;

      const updated = { ...current, ...updates };
      let newList = prev.map(t => t.id === id ? updated : t);

      // Sincronização automática em tempo real para Oferta de Ceia / SEMIDI
      if (updated.linkedId) {
        newList = newList.map(t => {
          if (t.id === updated.linkedId) {
            return { 
              ...t, 
              day: updates.day !== undefined ? updates.day : t.day,
              value: updates.value !== undefined ? updates.value : t.value
            };
          }
          return t;
        });
      }

      // Se a descrição mudou para CEIA agora (mesmo editando manualmente) e não tinha vínculo
      if (updated.description === "OFERTA DO CULTO DE CEIA" && updated.type === TransactionType.ENTRY && !updated.linkedId) {
        const newExitId = uuidv4();
        updated.linkedId = newExitId;
        // Atualiza o item atual com o novo vínculo
        newList = newList.map(t => t.id === id ? updated : t);
        // Adiciona a saída correspondente
        newList.push({
          id: newExitId,
          day: updated.day,
          description: "REPASSE SEMIDI",
          value: updated.value,
          type: TransactionType.EXIT,
          linkedId: updated.id
        });
      }

      return newList;
    });
  };

  const handleDelete = (id: string) => {
    // Exclusão imediata sem perguntas, conforme solicitado
    setTransactions(prev => {
      const toDelete = prev.find(t => t.id === id);
      if (!toDelete) return prev;
      if (toDelete.linkedId) {
        return prev.filter(t => t.id !== id && t.id !== toDelete.linkedId);
      }
      return prev.filter(t => t.id !== id);
    });
  };

  const toggleShowInChurch = (txId: string) => {
    setTransactions(prev => {
      const target = prev.find(t => t.id === txId);
      if (!target) return prev;
      const newStatus = !shouldShowInChurch(target);
      return prev.map(t => {
        if (t.id === txId || (target.linkedId && t.id === target.linkedId)) {
          return { ...t, showInChurch: newStatus };
        }
        return t;
      });
    });
  };

  const cancelEdit = () => {
    if (snapshot && editingId) {
      setTransactions(prev => prev.map(t => t.id === editingId ? snapshot : t));
    }
    setEditingId(null);
    setSnapshot(null);
  };

  const handleCalculateTotalToSede = () => {
    const totalEntries = transactions
      .filter(t => t.type === TransactionType.ENTRY)
      .reduce((sum, t) => sum + (Number(t.value) || 0), 0);
    
    const titheValue = totalEntries * 0.1;
    
    const semidiValue = transactions
      .filter(t => t.description === "REPASSE SEMIDI" && t.type === TransactionType.EXIT)
      .reduce((sum, t) => sum + (Number(t.value) || 0), 0);
    
    const total = titheValue + semidiValue;
    
    setSedeSummary({ tithe: titheValue, semidi: semidiValue, total });
    setShowSedeModal(true);
  };

  const handlePdf = () => {
    setShowPdfModal(true);
  };

  const handleNewReport = () => {
    setTransactions([]);
    setPrevBalance('0.00');
    // Mantém o mês/ano atual ou avança? Vamos manter o atual para o usuário escolher.
    setShowNewReportModal(false);
  };

  const handleNewReportWithBalance = () => {
    const currentBalance = totalInCash.toFixed(2);
    setTransactions([]);
    setPrevBalance(currentBalance);
    // Avança o mês se possível
    const currentIndex = MONTHS.indexOf(month);
    if (currentIndex < 11) {
      setMonth(MONTHS[currentIndex + 1]);
    } else {
      setMonth(MONTHS[0]);
      setYear((parseInt(year) + 1).toString());
    }
    setShowNewReportModal(false);
  };

  const generateAndDownloadPdf = async () => {
    const isChurch = pdfType === 'church';
    const elementId = isChurch ? 'church-report-content' : 'report-content';
    const filename = isChurch ? `Resumo_Igreja_IDM_${month}_${year}.pdf` : `Relatorio_IDM_${month}_${year}.pdf`;

    const el = document.getElementById(elementId);
    if (!el) return;
    const opt = {
      margin: [0, 0, 0, 0],
      filename: filename,
      image: { type: 'jpeg', quality: 1.0 },
      html2canvas: { scale: 3, useCORS: true, letterRendering: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    // @ts-ignore
    await window.html2pdf().from(el).set(opt).save();
    setShowPdfModal(false);
  };

  const handleSharePdf = async () => {
    const isChurch = pdfType === 'church';
    const elementId = isChurch ? 'church-report-content' : 'report-content';
    const filename = isChurch ? `Resumo_Igreja_IDM_${month}_${year}.pdf` : `Relatorio_IDM_${month}_${year}.pdf`;
    const title = isChurch ? 'Resumo Financeiro IDM para Igreja' : 'Relatório Financeiro IDM';

    const el = document.getElementById(elementId);
    if (!el) return;
    
    const opt = {
      margin: [0, 0, 0, 0],
      filename: filename,
      image: { type: 'jpeg', quality: 1.0 },
      html2canvas: { scale: 3, useCORS: true, letterRendering: true },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    try {
      // @ts-ignore
      const worker = window.html2pdf().from(el).set(opt);
      const pdfBlob = await worker.output('blob');
      const file = new File([pdfBlob], opt.filename, { type: 'application/pdf' });

      if (navigator.share) {
        await navigator.share({
          files: [file],
          title: title,
          text: `Relatório de ${month}/${year}`
        });
      } else {
        // Fallback: Download if share is not supported
        const url = URL.createObjectURL(pdfBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = opt.filename;
        a.click();
        URL.revokeObjectURL(url);
        alert("Seu navegador não suporta compartilhamento direto. O arquivo foi baixado.");
      }
    } catch (error) {
      console.error('Erro ao compartilhar:', error);
      alert("Erro ao gerar ou compartilhar o PDF.");
    }
    setShowPdfModal(false);
  };

  const totalInCash = Math.round(((Number(prevBalance) || 0) + 
    transactions.filter(t => t.type === TransactionType.ENTRY).reduce((s, t) => s + (Number(t.value) || 0), 0) -
    transactions.filter(t => t.type === TransactionType.EXIT).reduce((s, t) => s + (Number(t.value) || 0), 0)) * 100) / 100;

  return (
    <div className={`flex flex-col bg-[#020617] text-slate-100 overflow-hidden font-sans ${isFullscreen ? 'h-full safe-top safe-bottom' : 'h-[100dvh]'}`}>
      
      <header className={`h-14 bg-[#0f172a] border-b border-slate-800 flex justify-between items-center px-2 sm:px-4 md:px-6 shrink-0 ${showHelp ? 'z-[550]' : 'z-50'}`}>
        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <img src={logo} alt="IDM" className="w-7 h-7 sm:w-8 sm:h-8 bg-white p-1 rounded-lg cursor-pointer shadow-lg" onClick={() => logoInputRef.current?.click()} />
          
          <button 
            onClick={() => setShowHelp(true)}
            className="px-2 py-1 sm:px-4 sm:py-2 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 rounded-full transition-all border border-blue-500/30 active:scale-95 flex items-center gap-1 sm:gap-2 shrink-0"
            title="Ajuda e Tutorial"
          >
            <HelpCircle size={12} className="xs:hidden" />
            <span className="text-[7px] sm:text-[10px] font-black uppercase tracking-wider">
              <span className="hidden xs:inline sm:hidden">Como Usar</span>
              <span className="hidden sm:inline">Como usar o app</span>
            </span>
          </button>


          <button 
            id="calculator-toggle-btn"
            onClick={() => setShowCalculator(true)}
            className="px-2.5 py-2 bg-indigo-600/20 hover:bg-indigo-600/35 border border-indigo-500/35 hover:border-indigo-500/50 text-indigo-400 hover:text-indigo-300 rounded-lg transition-all active:scale-95 flex items-center gap-1.5 shrink-0"
            title="Calculadora com Memórias"
          >
            <Calculator size={14} className="animate-pulse" />
            <span className="text-[7px] sm:text-[10px] font-black uppercase tracking-wider hidden xs:inline">Calculadora</span>
          </button>

          <button 
            id="maximize-btn"
            onClick={toggleFullScreen}
            className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-400 rounded-lg transition-all border border-slate-700 active:scale-95 flex items-center justify-center shrink-0"
            title="Tela Cheia"
          >
            <Maximize size={14} />
          </button>

          <div className="hidden md:block">
            <h1 className="text-[9px] sm:text-[10px] font-black uppercase tracking-widest text-white leading-none">Tesouraria IDM</h1>
            <p className="text-[6px] sm:text-[7px] font-bold text-blue-500 uppercase mt-0.5">Gestão Oficial</p>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-3 overflow-x-auto no-scrollbar py-1">
          <div className="flex flex-col items-end mr-0.5 sm:mr-2 shrink-0">
            <span className="hidden xs:block text-[6px] font-black text-slate-500 uppercase tracking-tighter">Saldo</span>
            <span className="text-[9px] sm:text-sm font-mono font-black text-green-400">R$ {totalInCash.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
          </div>
          
          <div className="flex items-center gap-1 sm:gap-2 border-l border-slate-800 pl-1 sm:pl-3 shrink-0">
            <button 
              id="new-report-btn"
              onClick={() => setShowNewReportModal(true)} 
              className="flex flex-col items-center justify-center p-1 sm:p-2 bg-slate-800 rounded-lg hover:bg-slate-700 transition-all border border-slate-700 text-blue-400 min-w-[44px] sm:min-w-[60px]"
            >
              <PlusCircle size={12} className="sm:w-4 sm:h-4" />
              <span className="text-[6px] sm:text-[7px] font-black uppercase mt-0.5">Novo Relat.</span>
            </button>

            <button 
              id="total-sede-btn"
              onClick={handleCalculateTotalToSede} 
              className="flex flex-col items-center justify-center p-1 sm:p-2 bg-slate-800 rounded-lg hover:bg-slate-700 transition-all border border-slate-700 text-amber-400 min-w-[44px] sm:min-w-[60px]"
            >
              <Banknote size={12} className="sm:w-4 sm:h-4" />
              <span className="text-[6px] sm:text-[7px] font-black uppercase mt-0.5">Total Sede</span>
            </button>

            <button 
              id="reconcile-btn"
              onClick={() => setShowReconcileModal(true)} 
              className="flex flex-col items-center justify-center p-1 sm:p-2 bg-slate-800 rounded-lg hover:bg-slate-700 transition-all border border-slate-700 text-emerald-400 min-w-[44px] sm:min-w-[60px]"
              title="Conferir Caixa Físico e Bancos"
            >
              <Wallet size={12} className="sm:w-4 sm:h-4" />
              <span className="text-[6px] sm:text-[7px] font-black uppercase mt-0.5">Conferir</span>
            </button>

            <button 
              id="pdf-download-btn"
              onClick={handlePdf} 
              className="flex flex-col items-center justify-center p-1 sm:px-3 sm:py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-lg shadow-lg shadow-blue-600/20 active:scale-95 transition-all min-w-[44px] sm:min-w-[70px]"
            >
              <FileText size={12} className="sm:w-4 sm:h-4" />
              <span className="text-[6px] sm:text-[7px] font-black uppercase mt-0.5">Baixar PDF</span>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex flex-col overflow-hidden">
        <div className={`flex flex-col transition-all duration-700 ease-[cubic-bezier(0.2,0,0,1)] ${showPreview ? 'h-[40%]' : 'h-[92%]'} bg-[#0f172a]/40 overflow-hidden relative`}>
          <div className="flex-1 overflow-y-auto p-4 md:p-8 custom-scrollbar">
            <div className="max-w-4xl mx-auto space-y-6">
              
              {/* Banner de Recuperação de Dados do Relatório Anterior */}
              {showBackupBanner && (
                <div className="bg-blue-600/10 border-2 border-blue-500/30 rounded-[2rem] p-5 sm:p-6 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shadow-2xl animate-in fade-in slide-in-from-top-4 duration-500">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-blue-500/15 rounded-2xl flex items-center justify-center text-blue-400 shrink-0">
                      <ArrowLeftRight size={22} />
                    </div>
                    <div>
                      <p className="font-black text-white uppercase text-xs tracking-wider">Dados antigos encontrados ({backupMonth})</p>
                      <p className="text-slate-400 text-[10px] mt-1 font-bold">Detectamos o relatório fechado no mês anterior com {backupCount} lançamentos. Deseja restaurá-los agora?</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 w-full sm:w-auto self-stretch sm:self-center">
                    <button 
                      onClick={handleRestoreBackup}
                      className="flex-1 sm:flex-none px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-[10px] tracking-wider rounded-xl transition-all active:scale-95 shadow-lg shadow-blue-600/20"
                    >
                      Restaurar Lançamentos
                    </button>
                    <button 
                      onClick={() => setShowBackupBanner(false)}
                      className="px-3 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white font-black uppercase text-[10px] tracking-wider rounded-xl transition-all"
                    >
                      Ignorar
                    </button>
                  </div>
                </div>
              )}
              
              <div className="flex flex-col gap-6">
                <div id="calendar-selector" className="flex flex-wrap items-center justify-center gap-3 bg-slate-900/60 p-2 rounded-[2rem] border border-slate-800/80 w-fit mx-auto px-4">
                  <div className="flex items-center gap-2 px-3 py-1 bg-slate-950 rounded-full border border-slate-800">
                    <Calendar size={12} className="text-blue-500" />
                    <select value={month} onChange={e => setMonth(e.target.value)} className="bg-transparent text-[10px] font-black uppercase text-white outline-none cursor-pointer">
                      {MONTHS.map(m => <option key={m} value={m}>{m}</option>)}
                    </select>
                    <input type="text" value={year} onChange={e => setYear(e.target.value)} className="bg-transparent w-10 text-[10px] font-black text-center text-white outline-none" />
                  </div>
                  <div className="flex items-center gap-2 px-3 py-1 bg-slate-950 rounded-full border border-slate-800">
                    <span className="text-[9px] font-black text-slate-500 uppercase">SALDO ANTERIOR:</span>
                    <input type="number" step="0.01" value={prevBalance} onChange={e => setPrevBalance(e.target.value)} className="bg-transparent w-20 text-[10px] font-mono font-black text-green-400 outline-none" />
                  </div>
                </div>
                <InputBar 
                  onSmartResult={handleSmartResult} 
                  onFileClick={() => importInputRef.current?.click()} 
                />
              </div>

              {transactions.length === 0 && (
                <div className="bg-slate-900/30 border-2 border-slate-800/60 rounded-[2.5rem] p-8 text-center max-w-sm mx-auto space-y-4">
                  <div className="w-12 h-12 bg-slate-800/80 rounded-2xl flex items-center justify-center mx-auto text-slate-400 border border-slate-700/50">
                    <Coins size={20} className="text-slate-300" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-white uppercase tracking-wider">Mês Sem Lançamentos</h3>
                    <p className="text-[10px] text-slate-400 mt-1 max-w-[280px] mx-auto font-medium">
                      O relatório está vazio. Digite na barra inteligente acima, importe um relatório ou use o botão para lançar manualmente.
                    </p>
                  </div>
                  <button 
                    onClick={() => {
                      setManualAddDay(new Date().getDate().toString().padStart(2, '0'));
                      setManualAddType(TransactionType.ENTRY);
                      setManualAddDesc('');
                      setManualAddValue('');
                      setShowAddTransactionModal(true);
                    }}
                    className="mx-auto flex items-center gap-1.5 px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-black uppercase text-[9px] tracking-wider rounded-xl transition-all active:scale-95 shadow-lg shadow-blue-500/20 cursor-pointer"
                  >
                    <Plus size={14} /> Adicionar Lançamento Manual
                  </button>
                </div>
              )}

              {transactions.length > 0 && (
                <div className="space-y-3">
                  <div className="flex justify-between items-center px-2">
                    <h3 className="text-[9px] font-black text-slate-600 uppercase tracking-widest">Registros Atuais</h3>
                    <div className="flex items-center gap-2.5">
                      <button 
                        onClick={() => {
                          setManualAddDay(new Date().getDate().toString().padStart(2, '0'));
                          setManualAddType(TransactionType.ENTRY);
                          setManualAddDesc('');
                          setManualAddValue('');
                          setShowAddTransactionModal(true);
                        }}
                        className="flex items-center gap-1 bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/25 px-2.5 py-1 rounded-xl text-[8px] font-black uppercase tracking-wider transition-all cursor-pointer active:scale-95"
                      >
                        <Plus size={10} /> Adicionar
                      </button>
                      <button onClick={() => { if(confirm("Limpar todos os registros?")) setTransactions([]); }} className="text-red-500/40 hover:text-red-500 text-[8px] font-black uppercase transition-colors">Limpar Tudo</button>
                    </div>
                  </div>
                  <div id="transactions-list" className="grid grid-cols-1 sm:grid-cols-2 gap-2 pb-10">
                    {transactions.slice().reverse().map((t, index) => (
                      <div 
                        key={t.id} 
                        id={index === 0 ? "tutorial-transaction-item" : undefined}
                        className={`bg-slate-900/50 p-3 rounded-2xl border transition-all flex justify-between items-center group overflow-hidden ${editingId === t.id ? 'border-blue-500 bg-slate-800 shadow-xl scale-[1.02]' : 'border-slate-800/50'}`}
                      >
                        {editingId === t.id ? (
                          <div className="flex flex-col flex-1 gap-2">
                            <div className="flex items-center gap-2">
                              <input 
                                type="text" 
                                maxLength={2} 
                                placeholder="Dia"
                                className="w-10 bg-slate-950 border border-blue-500 rounded-lg p-1.5 text-center text-[10px] font-black text-white" 
                                value={t.day} 
                                onChange={e => updateLive(t.id, { day: e.target.value })}
                              />
                              <input 
                                type="text" 
                                placeholder="Descrição"
                                className="flex-1 bg-slate-950 border border-blue-500 rounded-lg p-1.5 text-[11px] font-black uppercase text-white" 
                                value={t.description} 
                                onChange={e => updateLive(t.id, { description: e.target.value.toUpperCase() })}
                                onKeyDown={e => e.key === 'Enter' && setEditingId(null)}
                              />
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <button 
                                onClick={() => updateLive(t.id, { type: t.type === TransactionType.ENTRY ? TransactionType.EXIT : TransactionType.ENTRY })}
                                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-[8px] font-black uppercase transition-all ${t.type === TransactionType.ENTRY ? 'bg-green-500/20 text-green-400 border border-green-500/30' : 'bg-red-500/20 text-red-400 border border-red-500/30'}`}
                              >
                                <ArrowLeftRight size={10} />
                                {t.type}
                              </button>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-black text-slate-500 uppercase">R$</span>
                                <input 
                                  type="number" 
                                  className="w-24 bg-slate-950 border border-blue-500 rounded-lg p-1.5 text-xs font-mono font-black text-green-400" 
                                  value={t.value || ''} 
                                  onChange={e => updateLive(t.id, { value: Number(e.target.value) })}
                                />
                                <button onClick={() => setEditingId(null)} className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-500"><Check size={14}/></button>
                                <button onClick={cancelEdit} className="p-2 bg-slate-700 text-slate-300 rounded-lg hover:bg-slate-600"><X size={14}/></button>
                              </div>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="flex items-center gap-3 overflow-hidden">
                              <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-[10px] shrink-0 ${t.type === TransactionType.ENTRY ? 'bg-green-500/10 text-green-500' : 'bg-red-500/10 text-red-500'}`}>
                                {t.day}
                              </div>
                              <div className="overflow-hidden">
                                <span className="text-[11px] font-black uppercase text-slate-200 block truncate leading-none">{t.description}</span>
                                <span className={`text-[7px] font-bold uppercase ${t.type === TransactionType.ENTRY ? 'text-green-700' : 'text-red-700'}`}>{t.type}</span>
                                {t.linkedId && <span className="ml-2 text-[6px] bg-blue-500/10 text-blue-400 px-1 rounded-sm">VINCULADO</span>}
                                {shouldShowInChurch(t) && (
                                  <span className="ml-1.5 text-[6px] bg-emerald-500/15 text-emerald-400 px-1 py-0.5 rounded-sm font-black uppercase tracking-wider inline-flex items-center gap-0.5">
                                    <Church size={6} className="inline animate-pulse" /> Igreja
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className={`text-xs font-mono font-black mr-2 ${t.type === TransactionType.ENTRY ? 'text-green-400' : 'text-red-400'}`}>
                                {(Number(t.value) || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                              </span>
                              <div className="flex items-center gap-1">
                                <button 
                                  onClick={() => toggleShowInChurch(t.id)} 
                                  className={`p-2 rounded-lg transition-all flex items-center justify-center border ${shouldShowInChurch(t) ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30' : 'bg-slate-800/40 text-slate-500 hover:text-slate-300 border-transparent hover:bg-slate-800'}`} 
                                  title={shouldShowInChurch(t) ? "Remover do relatório da igreja" : "Enviar ao relatório da igreja"}
                                >
                                  <Church size={14}/>
                                </button>
                                <button 
                                  id={index === 0 ? "tutorial-edit-btn" : undefined}
                                  onClick={() => startEditing(t)} 
                                  className="p-2 bg-blue-500/10 text-blue-400 rounded-lg hover:bg-blue-500/30 transition-colors" 
                                  title="Editar"
                                >
                                  <Pencil size={14}/>
                                </button>
                                <button 
                                  id={index === 0 ? "tutorial-delete-btn" : undefined}
                                  onClick={() => handleDelete(t.id)} 
                                  className="p-2 bg-red-500/10 text-red-400 rounded-lg hover:bg-red-500/30 transition-colors" 
                                  title="Excluir"
                                >
                                  <Trash2 size={14}/>
                                </button>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className={`flex-1 flex flex-col bg-[#020617] relative overflow-hidden shadow-[0_-20px_50px_rgba(0,0,0,0.8)] z-40 transition-all duration-700 border-t border-slate-800 ${showPreview ? 'h-[60%]' : 'h-[8%]'}`}>
          <div id="preview-toggle" className="h-10 bg-slate-900 border-b border-slate-800 flex justify-between items-center px-4 md:px-8 shrink-0 cursor-pointer" onClick={() => setShowPreview(!showPreview)}>
            <div className="flex items-center gap-2">
              <FileText size={14} className="text-blue-500" />
              <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Visualização do Relatório (A4)</span>
            </div>
            <div className="flex items-center gap-4">
              <div className="hidden xs:flex items-center gap-2">
                <button onClick={(e) => { e.stopPropagation(); setZoom(z => Math.max(0.1, z-0.05)); }} className="p-1 text-slate-500 hover:text-white transition-colors"><ZoomOut size={14}/></button>
                <span className="text-[9px] font-black text-slate-600 font-mono w-8 text-center">{(zoom * 100).toFixed(0)}%</span>
                <button onClick={(e) => { e.stopPropagation(); setZoom(z => Math.min(1.5, z+0.05)); }} className="p-1 text-slate-500 hover:text-white transition-colors"><ZoomIn size={14}/></button>
              </div>
              {showPreview ? <ChevronDown size={18} className="text-slate-500" /> : <ChevronUp size={18} className="text-slate-500" />}
            </div>
          </div>
          
          <div className="flex-1 overflow-auto p-4 md:p-10 custom-scrollbar bg-slate-950 flex justify-center items-start">
            <div 
              className="origin-top transition-transform duration-500 transform-gpu bg-white shadow-[0_50px_100px_rgba(0,0,0,1)]" 
              style={{ transform: `scale(${zoom})`, width: '210mm' }}
            >
              <PaperReport 
                logo={logo}
                transactions={transactions} 
                header={{ month, year, previousBalance: parseFloat(prevBalance) || 0 }} 
              />
            </div>
          </div>
        </div>
      </div>

      {/* Container Offscreen para Geração de PDF do Resumo para Igreja */}
      <div className="absolute -left-[9999px] top-0 pointer-events-none">
        <ChurchReport
          logo={logo}
          transactions={transactions}
          header={{ month, year, previousBalance: parseFloat(prevBalance) || 0 }}
        />
      </div>
      
      {/* Inputs Ocultos */}
      <input type="file" ref={logoInputRef} onChange={(e) => {
        const file = e.target.files?.[0];
        if (file) {
          const r = new FileReader();
          r.onload = (ev) => setLogo(ev.target?.result as string);
          r.readAsDataURL(file);
        }
      }} className="hidden" />
      
      <input type="file" ref={importInputRef} onChange={async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        setIsScanning(true);
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = async () => {
          try {
            const base64Data = (reader.result as string).split(',')[1];
            const result = await parseDocument(base64Data, file.type);
            if (result) handleSmartResult(result, true);
          } catch (err) { alert("Erro ao interpretar arquivo."); }
          finally { setIsScanning(false); }
        };
      }} accept="image/*,application/pdf" className="hidden" />

      {isScanning && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-3xl z-[100] flex flex-col items-center justify-center space-y-8 p-6">
          <div className="relative w-24 h-24 flex items-center justify-center">
            <div className="absolute inset-0 border-4 border-blue-500/10 rounded-full"></div>
            <div className="absolute inset-0 border-t-4 border-blue-500 rounded-full animate-spin"></div>
            <Scan size={40} className="text-blue-500 animate-pulse" />
          </div>
          <div className="text-center">
            <h2 className="text-xl font-black uppercase tracking-[0.3em] text-white">Importando Relatório</h2>
            <p className="text-blue-500 text-[10px] font-bold uppercase mt-2">Extraindo dados com IA...</p>
          </div>
        </div>
      )}

      {showPdfModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-3 sm:p-4" onClick={() => setShowPdfModal(false)}>
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-[2rem] p-5 sm:p-7 shadow-2xl animate-in fade-in zoom-in duration-300 max-h-[92vh] flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="overflow-y-auto pr-1 -mr-1 space-y-3.5 scrollbar-thin scrollbar-thumb-slate-800">
              <div className="text-center mb-1">
                <div className="w-11 h-11 sm:w-14 sm:h-14 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-3">
                  <FileText className="w-5 h-5 sm:w-6 sm:h-6 text-blue-500" />
                </div>
                <h2 className="text-lg sm:text-xl font-black text-white uppercase tracking-tight">Opções do PDF</h2>
                <p className="text-slate-400 text-[10px] sm:text-xs mt-1">
                  {pdfType === 'official' ? 'Gerando Relatório Completo Oficial' : 'Gerando Resumo da Pasta (Igreja)'}
                </p>
              </div>

              {/* Alternador de Tipo de Relatório */}
              <div className="flex bg-slate-950/60 p-1 rounded-xl border border-slate-850">
                <button
                  onClick={() => setPdfType('official')}
                  className={`flex-1 py-2 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer ${pdfType === 'official' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' : 'text-slate-500 hover:text-white'}`}
                >
                  Relatório Oficial
                </button>
                <button
                  onClick={() => setPdfType('church')}
                  className={`flex-1 py-2 text-[9px] font-black uppercase tracking-wider rounded-lg transition-all cursor-pointer ${pdfType === 'church' ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30' : 'text-slate-500 hover:text-white'}`}
                >
                  Resumo Igreja
                </button>
              </div>

              <div className="grid gap-2.5">
                <button 
                  onClick={handleSharePdf}
                  className="flex items-center gap-3 p-3.5 sm:p-4.5 bg-blue-600 hover:bg-blue-500 rounded-2xl sm:rounded-[1.5rem] transition-all group active:scale-95 shadow-lg shadow-blue-600/20"
                >
                  <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
                    <Share2 size={20} className="text-white" />
                  </div>
                  <div className="text-left">
                    <p className="font-black text-white uppercase text-xs sm:text-sm tracking-wider leading-none">Compartilhar</p>
                    <p className="text-blue-100 text-[9px] mt-1 leading-none">WhatsApp, Telegram e outros</p>
                  </div>
                </button>

                <button 
                  onClick={generateAndDownloadPdf}
                  className="flex items-center gap-3 p-3.5 sm:p-4.5 bg-slate-800 hover:bg-slate-700 rounded-2xl sm:rounded-[1.5rem] transition-all group active:scale-95 border border-slate-700"
                >
                  <div className="w-10 h-10 bg-slate-700 rounded-xl flex items-center justify-center shrink-0">
                    <Download size={20} className="text-slate-300" />
                  </div>
                  <div className="text-left font-sans">
                    <p className="font-black text-white uppercase text-xs sm:text-sm tracking-wider leading-none">Baixar Arquivo</p>
                    <p className="text-slate-400 text-[9px] mt-1 leading-none">Salvar no seu dispositivo</p>
                  </div>
                </button>

                <button 
                  onClick={() => {
                    setShowPreviewModal(true);
                  }}
                  className="flex items-center gap-3 p-3.5 sm:p-4.5 bg-slate-800 hover:bg-slate-700 rounded-2xl sm:rounded-[1.5rem] transition-all group active:scale-95 border border-slate-700"
                >
                  <div className="w-10 h-10 bg-slate-700 rounded-xl flex items-center justify-center shrink-0">
                    <Eye size={20} className="text-slate-300" />
                  </div>
                  <div className="text-left font-sans">
                    <p className="font-black text-white uppercase text-xs sm:text-sm tracking-wider leading-none">Visualizar Relatório</p>
                    <p className="text-slate-400 text-[9px] mt-1 leading-none">Ver preview do modelo selecionado</p>
                  </div>
                </button>
              </div>

              <button 
                onClick={() => setShowPdfModal(false)}
                className="w-full mt-2 py-2.5 text-slate-500 hover:text-white font-black uppercase text-[10px] tracking-widest transition-colors cursor-pointer"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
      )}

      {showAddTransactionModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[130] flex items-center justify-center p-4 animate-fade-in" onClick={() => setShowAddTransactionModal(false)}>
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-[2.5rem] p-6 shadow-2xl animate-in fade-in zoom-in duration-200 flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-5">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[9px] font-black uppercase text-emerald-400 tracking-wider">Lançamento Inteligente</span>
              </div>
              <button 
                onClick={() => setShowAddTransactionModal(false)}
                className="p-1.5 bg-slate-805 hover:bg-slate-705 text-slate-400 hover:text-white rounded-full transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <div className="relative">
              <input 
                type="text"
                value={smartAddText}
                onChange={(e) => setSmartAddText(e.target.value)}
                onKeyDown={(e) => { 
                  if (e.key === 'Enter') handleSmartAddPDFTransaction(); 
                }}
                autoFocus
                placeholder="Ex: arrumei o bebedouro valor 250..."
                className="w-full bg-slate-950 border-2 border-slate-800 rounded-2xl pl-4 pr-12 py-3.5 text-xs font-black text-white outline-none focus:border-blue-500 transition-colors placeholder-slate-600"
                disabled={isSmartAddLoading}
              />
              <button
                onClick={handleSmartAddPDFTransaction}
                disabled={isSmartAddLoading || !smartAddText.trim()}
                className="absolute right-1.5 top-1.5 bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-600 text-white w-9 h-9 rounded-xl flex items-center justify-center transition-all cursor-pointer active:scale-95"
              >
                {isSmartAddLoading ? (
                  <Loader2 size={16} className="animate-spin" />
                ) : (
                  <Send size={14} />
                )}
               </button>
            </div>
          </div>
        </div>
      )}

      {showSedeModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4" onClick={() => setShowSedeModal(false)}>
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl animate-in fade-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-start mb-6">
              <div>
                <h2 className="text-xs font-black text-amber-500 uppercase tracking-[0.2em] mb-1">Acerto com a Sede</h2>
                <p className="text-xl font-black text-white uppercase">Resumo Financeiro</p>
              </div>
              <button onClick={() => setShowSedeModal(false)} className="p-2 hover:bg-slate-800 rounded-full text-slate-500 transition-colors">
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4 mb-8">
              <div className="flex justify-between items-center p-4 bg-slate-950/50 rounded-2xl border border-slate-800">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Dízimo da Sede (10%)</span>
                <span className="text-sm font-mono font-black text-white">R$ {sedeSummary.tithe.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between items-center p-4 bg-slate-950/50 rounded-2xl border border-slate-800">
                <span className="text-[10px] font-bold text-slate-500 uppercase">Repasse SEMIDI</span>
                <span className="text-sm font-mono font-black text-white">R$ {sedeSummary.semidi.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
              <div className="flex justify-between items-center p-5 bg-amber-500/10 rounded-2xl border border-amber-500/20">
                <span className="text-[11px] font-black text-amber-500 uppercase tracking-wider">Total a Levar</span>
                <span className="text-lg font-mono font-black text-amber-400">R$ {sedeSummary.total.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
              </div>
            </div>

            <button 
              onClick={() => setShowSedeModal(false)}
              className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-slate-950 font-black uppercase text-xs rounded-2xl transition-all active:scale-95 shadow-lg shadow-amber-500/20"
            >
              Entendido
            </button>
          </div>
        </div>
      )}


      {showNewReportModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-4" onClick={() => setShowNewReportModal(false)}>
          <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-[2.5rem] p-8 shadow-2xl animate-in fade-in zoom-in duration-300" onClick={e => e.stopPropagation()}>
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-blue-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <PlusCircle size={32} className="text-blue-500" />
              </div>
              <h2 className="text-xl font-black text-white uppercase tracking-tight">Novo Relatório</h2>
              <p className="text-slate-400 text-xs mt-2">Deseja iniciar um novo relatório financeiro?</p>
            </div>

            <div className="grid gap-4">
              <button 
                onClick={handleNewReportWithBalance}
                className="flex items-center gap-4 p-5 bg-blue-600 hover:bg-blue-500 rounded-3xl transition-all group active:scale-95 shadow-lg shadow-blue-600/20"
              >
                <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center shrink-0">
                  <ArrowLeftRight size={24} className="text-white" />
                </div>
                <div className="text-left">
                  <p className="font-black text-white uppercase text-sm tracking-wider">Próximo Mês</p>
                  <p className="text-blue-100 text-[10px] mt-1">Limpa tudo e transporta o saldo atual</p>
                </div>
              </button>

              <button 
                onClick={handleNewReport}
                className="flex items-center gap-4 p-5 bg-slate-800 hover:bg-slate-700 rounded-3xl transition-all group active:scale-95 border border-slate-700"
              >
                <div className="w-12 h-12 bg-slate-700 rounded-2xl flex items-center justify-center shrink-0">
                  <Trash2 size={24} className="text-red-400" />
                </div>
                <div className="text-left">
                  <p className="font-black text-white uppercase text-sm tracking-wider">Zerar Tudo</p>
                  <p className="text-slate-400 text-[10px] mt-1">Limpa tudo e zera o saldo anterior</p>
                </div>
              </button>
            </div>

            <button 
              onClick={() => setShowNewReportModal(false)}
              className="w-full mt-6 py-3 text-slate-500 hover:text-white font-black uppercase text-[10px] tracking-widest transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {showReconcileModal && (() => {
        const parseReconcileInput = (val: string): number => {
          const clean = val.replace(',', '.');
          const num = parseFloat(clean);
          return isNaN(num) ? 0 : num;
        };

        const parsedNubank = parseReconcileInput(reconcileNubank);
        const parsedCedulas = parseReconcileInput(reconcileCedulas);
        const parsedMoedas = parseReconcileInput(reconcileMoedas);
        const totalReconciled = Math.round((parsedNubank + parsedCedulas + parsedMoedas) * 100) / 100;
        const reconcileGap = Math.round((totalInCash - totalReconciled) * 100) / 100;

        return (
          <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[100] flex items-center justify-center p-3 sm:p-4 animate-fade-in" onClick={() => setShowReconcileModal(false)}>
            <div className="bg-slate-900 border border-slate-700 w-full max-w-sm rounded-[2rem] sm:rounded-[2.5rem] p-4 sm:p-6 shadow-2xl animate-in fade-in zoom-in duration-300 flex flex-col max-h-[92vh] overflow-y-auto scrollbar-thin scrollbar-thumb-slate-700" onClick={e => e.stopPropagation()}>
              <div className="flex justify-between items-start mb-3 sm:mb-4">
                <div>
                  <h2 className="text-[9px] font-black text-emerald-500 uppercase tracking-[0.2em] mb-1 flex items-center gap-1">
                    <Scale size={10} /> Conciliação de Caixa
                  </h2>
                  <p className="text-sm sm:text-base font-black text-white uppercase">Conferir Dinheiro Físico</p>
                </div>
                <button onClick={() => setShowReconcileModal(false)} className="p-1 hover:bg-slate-800 rounded-full text-slate-500 transition-colors">
                  <X size={18} />
                </button>
              </div>

              <p className="text-[10px] text-slate-400 mb-3 sm:mb-4 leading-relaxed">
                Utilize este painel para contar o dinheiro físico do caixa e saldos bancários. O sistema calcula automaticamente o total e a diferença restante.
              </p>

              <div className="space-y-3 mb-4 sm:mb-5">
                {/* Saldo Nubank */}
                <div className="space-y-1">
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5 ml-1">
                    <Wallet size={11} className="text-purple-400" />
                    Saldo no Nubank
                  </label>
                  <div className="relative">
                    <input 
                      type="text"
                      placeholder="0,00"
                      value={reconcileNubank}
                      onChange={(e) => handleNubankChange(e.target.value.replace(/[^0-9,.]/g, ''))}
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-black text-white pl-9 outline-none focus:border-purple-500 transition-colors opacity-90 hover:opacity-100 focus:opacity-100 placeholder-slate-650"
                    />
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-purple-400">R$</span>
                  </div>
                </div>

                {/* Saldo em Cédulas */}
                <div className="space-y-1">
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5 ml-1">
                    <Banknote size={11} className="text-emerald-400" />
                    Saldo em Cédulas (Papel)
                  </label>
                  <div className="relative">
                    <input 
                      type="text"
                      placeholder="0,00"
                      value={reconcileCedulas}
                      onChange={(e) => handleCedulasChange(e.target.value.replace(/[^0-9,.]/g, ''))}
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-black text-white pl-9 outline-none focus:border-emerald-500 transition-colors opacity-90 hover:opacity-100 focus:opacity-100 placeholder-slate-650"
                    />
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-emerald-400">R$</span>
                  </div>
                </div>

                {/* Saldo em Moedas */}
                <div className="space-y-1">
                  <label className="text-[9px] sm:text-[10px] font-black uppercase text-slate-400 tracking-wider flex items-center gap-1.5 ml-1">
                    <Coins size={11} className="text-amber-400" />
                    Saldo em Moedas
                  </label>
                  <div className="relative">
                    <input 
                      type="text"
                      placeholder="0,00"
                      value={reconcileMoedas}
                      onChange={(e) => handleMoedasChange(e.target.value.replace(/[^0-9,.]/g, ''))}
                      className="w-full bg-slate-950 border border-slate-850 rounded-xl px-3 py-1.5 sm:py-2 text-xs sm:text-sm font-black text-white pl-9 outline-none focus:border-amber-400 transition-colors opacity-90 hover:opacity-100 focus:opacity-100 placeholder-slate-650"
                    />
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-black text-amber-400">R$</span>
                  </div>
                </div>
              </div>

              {/* Totais de Auditoria */}
              <div className="bg-slate-950/60 rounded-xl sm:rounded-2xl p-3 sm:p-4 border border-slate-850 space-y-2 mb-4 sm:mb-5 select-none">
                <div className="flex justify-between items-center text-[11px] sm:text-xs">
                  <span className="text-slate-500 font-bold uppercase text-[8px] sm:text-[9px] tracking-wider">Esperado no Relatório:</span>
                  <span className="font-mono font-black text-slate-300">
                    R$ {totalInCash.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <div className="flex justify-between items-center text-[11px] sm:text-xs border-t border-slate-900 pt-2 sm:pt-2.5">
                  <span className="text-slate-500 font-bold uppercase text-[8px] sm:text-[9px] tracking-wider">Total em Mãos:</span>
                  <span className="font-mono font-black text-emerald-400 text-xs sm:text-sm">
                    R$ {totalReconciled.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
              </div>

              {/* Comparador de Diferença e Alertas de Uso Pessoal / Reposição */}
              <div className="mb-4 sm:mb-6 select-none">
                {Math.abs(reconcileGap) < 0.01 ? (
                  <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-xl sm:rounded-2xl p-3 text-emerald-400">
                    <p className="font-black text-[11px] sm:text-xs uppercase flex items-center gap-1.5">
                      <Check size={13} className="stroke-[3]" /> Caixa 100% Batido!
                    </p>
                    <p className="text-[9px] sm:text-[10px] text-emerald-200/70 mt-1 font-medium leading-relaxed">
                      O dinheiro físico coincide perfeitamente com o saldo contábil.
                    </p>
                  </div>
                ) : reconcileGap > 0 ? (
                  <div className="bg-rose-500/10 border border-rose-500/20 rounded-xl sm:rounded-2xl p-3 text-rose-400">
                    <div className="flex justify-between items-center gap-1.5">
                      <p className="font-black text-[11px] sm:text-xs uppercase flex items-center gap-1.5">
                        <X size={13} className="stroke-[3]" /> Falta Repor
                      </p>
                      <span className="font-mono font-black text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 bg-rose-500/20 rounded-lg text-rose-300 shrink-0">
                        R$ {reconcileGap.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <p className="text-[9px] sm:text-[10px] text-rose-200/70 mt-1 font-medium leading-relaxed">
                      Falta este valor para bater o caixa. Reponha antes de fechar o relatório.
                    </p>
                  </div>
                ) : (
                  <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl sm:rounded-2xl p-3 text-blue-400">
                    <div className="flex justify-between items-center gap-1.5">
                      <p className="font-black text-[11px] sm:text-xs uppercase flex items-center gap-1.5">
                        <ArrowLeftRight size={13} /> Sobra em Caixa
                      </p>
                      <span className="font-mono font-black text-[10px] sm:text-[11px] px-1.5 sm:px-2 py-0.5 bg-blue-500/20 rounded-lg text-blue-300 shrink-0">
                        R$ {Math.abs(reconcileGap).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                    </div>
                    <p className="text-[9px] sm:text-[10px] text-blue-200/70 mt-1 font-medium leading-relaxed">
                      Existe um valor excedente em mãos superior ao saldo do relatório.
                    </p>
                  </div>
                )}
              </div>

              {/* Botões de controle */}
              <div className="flex gap-2 sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    handleNubankChange('');
                    handleCedulasChange('');
                    handleMoedasChange('');
                  }}
                  className="px-3 py-3 sm:px-3.5 sm:py-3.5 bg-slate-800 hover:bg-slate-755 text-slate-400 rounded-xl flex items-center justify-center transition-all cursor-pointer hover:text-rose-400 active:scale-95 border border-slate-755"
                  title="Limpar todos os campos"
                >
                  <Trash2 size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setShowReconcileModal(false)}
                  className="flex-1 py-3 sm:py-3.5 bg-emerald-600 hover:bg-emerald-500 text-white font-black uppercase text-[10px] tracking-wider rounded-xl transition-all font-sans active:scale-95 shadow-md shadow-emerald-900/20 hover:shadow-emerald-900/40 cursor-pointer"
                >
                  Concluir e Salvar
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {showPreviewModal && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-md z-[120] flex flex-col h-full animate-fade-in">
          {/* Top Navbar for the Preview Close & Action */}
          <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <Eye size={18} className="text-emerald-500 animate-pulse" />
              <div>
                <h3 className="text-xs font-black text-white uppercase tracking-wider">Visualização Prévia</h3>
                <p className="text-[10px] text-slate-400 font-medium">
                  {pdfType === 'official' ? 'Relatório Completo Oficial' : 'Resumo da Congregação (Igreja)'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setManualAddDay(new Date().getDate().toString().padStart(2, '0'));
                  setManualAddType(TransactionType.EXIT);
                  setManualAddDesc('');
                  setManualAddValue('');
                  setShowAddTransactionModal(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer active:scale-95 shadow-md shadow-emerald-950/40"
              >
                <Plus size={12} /> Lançar Saída/Entrada
              </button>
              <button 
                onClick={handleSharePdf}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer"
              >
                <Share2 size={12} /> Compartilhar
              </button>
              <button 
                onClick={generateAndDownloadPdf}
                className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer border border-slate-705"
              >
                <Download size={12} /> Salvar PDF
              </button>
              <button
                onClick={() => setShowPreviewModal(false)}
                className="p-1.5 bg-slate-850 hover:bg-rose-600 hover:text-white rounded-full text-slate-400 transition-all cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          {/* Interactive Zoom Controls for Mobile & Desktop */}
          <div className="bg-slate-950 border-b border-slate-850 px-4 py-2 flex items-center justify-center gap-4 shrink-0">
            <button 
              onClick={() => setZoom(z => Math.max(0.2, z - 0.05))}
              className="p-1 bg-slate-900 text-slate-400 hover:text-white rounded-lg transition-colors border border-slate-800"
              title="Diminuir zoom"
            >
              <ZoomOut size={16} />
            </button>
            <span className="text-xs font-mono font-black text-slate-400 w-12 text-center">
              {(zoom * 100).toFixed(0)}%
            </span>
            <button 
              onClick={() => setZoom(z => Math.min(2.0, z + 0.05))}
              className="p-1 bg-slate-900 text-slate-400 hover:text-white rounded-lg transition-colors border border-slate-800"
              title="Aumentar zoom"
            >
              <ZoomIn size={16} />
            </button>
          </div>

          {/* Paper Canvas Preview Area - Scaled & Touch Scrollable */}
          <div className="flex-1 overflow-auto p-4 md:p-8 flex justify-center items-start bg-slate-950 custom-scrollbar">
            <div 
              className="origin-top shadow-[0_30px_70px_rgba(0,0,0,0.8)] bg-white rounded-sm transition-all duration-300 ease-out"
              style={{ 
                transform: `scale(${zoom})`,
                width: '210mm',
                minWidth: '210mm'
              }}
            >
              {pdfType === 'official' ? (
                <PaperReport 
                  logo={logo}
                  transactions={transactions} 
                  header={{ month, year, previousBalance: parseFloat(prevBalance) || 0 }} 
                />
              ) : (
                <ChurchReport
                  logo={logo}
                  transactions={transactions}
                  header={{ month, year, previousBalance: parseFloat(prevBalance) || 0 }}
                />
              )}
            </div>
          </div>

          {/* Footer Action Bar especially for Mobile */}
          <div className="sm:hidden p-4 bg-slate-900 border-t border-slate-800 flex flex-col gap-2.5 shrink-0">
            <button
              onClick={() => {
                setManualAddDay(new Date().getDate().toString().padStart(2, '0'));
                setManualAddType(TransactionType.EXIT);
                setManualAddDesc('');
                setManualAddValue('');
                setShowAddTransactionModal(true);
              }}
              className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 shadow-md"
            >
              <Plus size={14} /> Lançar Saída/Entrada Manual
            </button>
            <div className="grid grid-cols-2 gap-3">
              <button 
                onClick={handleSharePdf}
                className="py-3 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 active:scale-95"
              >
                <Share2 size={12} /> Compartilhar
              </button>
              <button 
                onClick={generateAndDownloadPdf}
                className="py-3 bg-slate-800 hover:bg-slate-705 text-white text-[10px] font-black uppercase tracking-wider rounded-xl transition-all cursor-pointer flex items-center justify-center gap-1.5 border border-slate-705 active:scale-95"
              >
                <Download size={12} /> Salvar PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {showCalculator && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[110] flex items-center justify-center p-3 animate-fade-in" onClick={handleCloseCalculator}>
          <div className="relative bg-slate-900 border border-slate-750 w-full max-w-[280px] rounded-3xl p-4 shadow-2xl animate-in fade-in zoom-in-95 duration-150 flex flex-col" onClick={e => e.stopPropagation()}>
            
            {/* Custom Inline Rename Overlay Modal */}
            {renameSlotIdx !== null && (
              <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-md rounded-3xl z-[120] p-6 flex flex-col justify-center items-center">
                <p className="text-white text-[10px] font-black uppercase mb-3 text-center tracking-wider text-indigo-400">
                  Renomear Memória M{renameSlotIdx + 1}
                </p>
                <input
                  type="text"
                  maxLength={11}
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  className="bg-slate-900 border border-slate-700 text-white rounded-lg px-3 py-1.5 text-xs text-center focus:outline-none focus:border-indigo-500 w-full mb-4 font-black placeholder-slate-600"
                  placeholder="Ex: Titulo, Caixa, etc"
                  autoFocus
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      handleRenameSlot(renameSlotIdx, renameValue.trim());
                      setRenameSlotIdx(null);
                    } else if (e.key === 'Escape') {
                      setRenameSlotIdx(null);
                    }
                  }}
                />
                <div className="flex gap-2 w-full">
                  <button
                    onClick={() => {
                      handleRenameSlot(renameSlotIdx, renameValue.trim());
                      setRenameSlotIdx(null);
                    }}
                    className="flex-1 py-1 px-2.5 bg-indigo-650 hover:bg-indigo-600 border border-indigo-500 text-white rounded-lg font-black text-[9px] uppercase tracking-wide active:scale-95 transition-all cursor-pointer"
                  >
                    Salvar
                  </button>
                  <button
                    onClick={() => setRenameSlotIdx(null)}
                    className="px-3 py-1 bg-slate-800 hover:bg-slate-750 text-slate-400 rounded-lg font-bold text-[9px] uppercase tracking-wide active:scale-95 transition-all cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}

            {/* Header / Tabs bar */}
            <div className="flex items-center justify-between gap-1 mb-2.5">
              <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
                {calcSlots.map((slot, idx) => {
                  const isActive = idx === activeSlotIdx;
                  const displayName = slot.name || `M${idx + 1}`;
                  return (
                    <div 
                      key={idx}
                      onMouseDown={(e) => handleStartPress(idx, e)}
                      onMouseUp={() => handleEndPress(idx, true)}
                      onMouseLeave={() => handleEndPress(idx, false)}
                      onTouchStart={(e) => handleStartPress(idx, e)}
                      onTouchEnd={() => handleEndPress(idx, true)}
                      className={`relative flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all cursor-pointer uppercase select-none max-w-[110px] shrink-0 active:scale-95 ${
                        isActive 
                          ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20' 
                          : 'bg-slate-800 hover:bg-slate-750 text-slate-400 hover:text-indigo-200'
                      }`}
                      title={isActive ? "Toque e segure para renomear" : `Mudar para ${displayName}`}
                    >
                      <span className="truncate">{displayName}</span>
                      {isActive && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCloseSlot(idx, e);
                          }}
                          onMouseDown={(e) => e.stopPropagation()}
                          onTouchStart={(e) => e.stopPropagation()}
                          className="ml-1.5 p-1 rounded bg-black/30 hover:bg-rose-900/40 text-indigo-200 hover:text-rose-200 transition-all shrink-0 flex items-center justify-center active:scale-90"
                          title={calcSlots.length > 1 ? "Fechar guia" : "Limpar memória"}
                        >
                          <X size={10} className="stroke-[3]" />
                        </button>
                      )}
                    </div>
                  );
                })}
                {calcSlots.length < 3 && (
                  <div className="ml-4 pl-4 border-l border-slate-800 flex items-center h-5">
                    <button
                      onClick={handleAddSlot}
                      className="p-1 bg-slate-800 hover:bg-indigo-600 border border-slate-700/60 hover:border-indigo-500 text-slate-400 hover:text-white rounded-lg transition-all active:scale-90 flex items-center justify-center shrink-0"
                      title="Adicionar nova guia"
                    >
                      <Plus size={12} />
                    </button>
                  </div>
                )}
              </div>
              <button 
                onClick={handleCloseCalculator} 
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-white transition-all shrink-0 ml-auto"
                title="Fechar e Salvar"
              >
                <X size={15} />
              </button>
            </div>

            {/* Compact Display */}
            <div className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 mb-2.5 flex flex-col items-end justify-center shadow-inner">
              <span className="text-[9px] font-mono font-bold text-slate-500 overflow-x-auto whitespace-nowrap max-w-full text-right h-3 mb-0.5 scrollbar-none select-none">
                {calcEquation || '\u00A0'}
              </span>
              <span className="text-xl font-mono font-black text-green-400 overflow-x-auto whitespace-nowrap max-w-full text-right scrollbar-none selection:bg-indigo-600/30">
                {calcDisplay}
              </span>
            </div>

            {/* Simple Operator Grid */}
            <div className="grid grid-cols-4 gap-1.5 mb-2.5 select-none">
              <button 
                onClick={() => handleCalcKeyPress('C')}
                className="py-1.5 bg-red-950/20 hover:bg-red-950/40 text-red-400 border border-red-900/30 font-black rounded-lg active:scale-95 transition-all text-xs"
              >
                C
              </button>
              <button 
                onClick={() => handleCalcKeyPress('⌫')}
                className="py-1.5 bg-slate-800 hover:bg-slate-750 text-slate-300 font-bold rounded-lg active:scale-95 transition-all text-xs flex items-center justify-center border border-slate-700/50"
                title="Apagar"
              >
                ⌫
              </button>
              <button 
                onClick={() => handleCalcKeyPress('/')}
                className="py-1.5 bg-slate-800 hover:bg-slate-750 text-indigo-400 border border-slate-700/60 font-black rounded-lg active:scale-95 transition-all text-xs"
              >
                ÷
              </button>
              <button 
                onClick={() => handleCalcKeyPress('*')}
                className="py-1.5 bg-slate-800 hover:bg-slate-750 text-indigo-400 border border-slate-700/60 font-black rounded-lg active:scale-95 transition-all text-xs"
              >
                ×
              </button>

              <button 
                onClick={() => handleCalcKeyPress('7')}
                className="py-1.5 bg-slate-850 hover:bg-slate-800 text-white font-bold rounded-lg active:scale-95 transition-all text-xs"
              >
                7
              </button>
              <button 
                onClick={() => handleCalcKeyPress('8')}
                className="py-1.5 bg-slate-850 hover:bg-slate-800 text-white font-bold rounded-lg active:scale-95 transition-all text-xs"
              >
                8
              </button>
              <button 
                onClick={() => handleCalcKeyPress('9')}
                className="py-1.5 bg-slate-850 hover:bg-slate-800 text-white font-bold rounded-lg active:scale-95 transition-all text-xs"
              >
                9
              </button>
              <button 
                onClick={() => handleCalcKeyPress('-')}
                className="py-1.5 bg-slate-800 hover:bg-slate-750 text-indigo-400 border border-slate-700/60 font-black rounded-lg active:scale-95 transition-all text-xs"
              >
                -
              </button>

              <button 
                onClick={() => handleCalcKeyPress('4')}
                className="py-1.5 bg-slate-850 hover:bg-slate-800 text-white font-bold rounded-lg active:scale-95 transition-all text-xs"
              >
                4
              </button>
              <button 
                onClick={() => handleCalcKeyPress('5')}
                className="py-1.5 bg-slate-850 hover:bg-slate-800 text-white font-bold rounded-lg active:scale-95 transition-all text-xs"
              >
                5
              </button>
              <button 
                onClick={() => handleCalcKeyPress('6')}
                className="py-1.5 bg-slate-850 hover:bg-slate-800 text-white font-bold rounded-lg active:scale-95 transition-all text-xs"
              >
                6
              </button>
              <button 
                onClick={() => handleCalcKeyPress('+')}
                className="py-1.5 bg-slate-800 hover:bg-slate-750 text-indigo-400 border border-slate-700/60 font-black rounded-lg active:scale-95 transition-all text-xs"
              >
                +
              </button>

              <button 
                onClick={() => handleCalcKeyPress('1')}
                className="py-1.5 bg-slate-850 hover:bg-slate-800 text-white font-bold rounded-lg active:scale-95 transition-all text-xs"
              >
                1
              </button>
              <button 
                onClick={() => handleCalcKeyPress('2')}
                className="py-1.5 bg-slate-850 hover:bg-slate-800 text-white font-bold rounded-lg active:scale-95 transition-all text-xs"
              >
                2
              </button>
              <button 
                onClick={() => handleCalcKeyPress('3')}
                className="py-1.5 bg-slate-850 hover:bg-slate-800 text-white font-bold rounded-lg active:scale-95 transition-all text-xs"
              >
                3
              </button>
              <button 
                onClick={() => handleCalcKeyPress('=')}
                className="row-span-2 py-1.5 bg-indigo-600 hover:bg-indigo-505 text-white font-black rounded-lg active:scale-95 transition-all text-xs flex items-center justify-center border border-indigo-500 shadow-md shadow-indigo-600/20"
              >
                =
              </button>

              <button 
                onClick={() => handleCalcKeyPress('0')}
                className="col-span-2 py-1.5 bg-slate-850 hover:bg-slate-800 text-white font-bold rounded-lg active:scale-95 transition-all text-xs"
              >
                0
              </button>
              <button 
                onClick={() => handleCalcKeyPress('.')}
                className="py-1.5 bg-slate-850 hover:bg-slate-800 text-white font-bold rounded-lg active:scale-95 transition-all text-xs"
              >
                ,
              </button>
            </div>

            {/* Compact Action Footer */}
            <div className="flex shrink-0">
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(calcDisplay);
                  setCopyFeedback(true);
                  setTimeout(() => setCopyFeedback(false), 1500);
                }}
                className="w-full py-1.5 bg-slate-800 hover:bg-slate-750 font-black text-[8px] uppercase tracking-wider text-slate-300 rounded-lg transition-all border border-slate-700/60 active:scale-95 flex items-center justify-center gap-1"
              >
                {copyFeedback ? (
                  <>
                    <Check size={10} className="text-green-400 shrink-0" />
                    Copiado!
                  </>
                ) : (
                  <>
                    <FileText size={10} className="shrink-0" />
                    Copiar Resultado
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      <AnimatePresence>
        {showHelp && (
          <HelpSystem onClose={() => setShowHelp(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}
