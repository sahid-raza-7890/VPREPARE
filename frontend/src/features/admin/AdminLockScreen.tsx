import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, ShieldCheck, AlertCircle, Delete } from 'lucide-react';
import { useUserStore } from '../../store/userStore';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../hooks/useAuth';

export const AdminLockScreen: React.FC = () => {
  const { user } = useAuth();
  const setIsAdminUnlocked = useUserStore(state => state.setIsAdminUnlocked);
  
  const [pin, setPin] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);

  const PIN_LENGTH = 6;

  const handleKeyPress = (num: string) => {
    if (pin.length < PIN_LENGTH) {
      setPin(prev => prev + num);
      setError(null);
    }
  };

  const handleBackspace = () => {
    setPin(prev => prev.slice(0, -1));
  };

  const verifyPin = async () => {
    if (!user || isVerifying) return;
    setIsVerifying(true);
    setError(null);
    
    try {
      const { data, error: dbError } = await supabase
        .from('profiles')
        .select('admin_pin')
        .eq('id', user.id)
        .single();

      if (dbError) {
        setError('Connection error. Please try again.');
        setIsVerifying(false);
        setPin('');
        return;
      }

      if (!data || !data.admin_pin) {
        setError('ADMIN PIN NOT CONFIGURED. Run the SQL fix first.');
        setIsVerifying(false);
        setPin('');
        return;
      }

      if (data.admin_pin === pin) {
        // Success!
        setIsAdminUnlocked(true);
      } else {
        // FAIL: Add a safety delay before allowing next attempt to prevent UI freeze
        setError('INCORRECT PIN. ACCESS DENIED.');
        setTimeout(() => {
          setIsVerifying(false);
          setPin('');
        }, 1500);
      }
    } catch (err) {
      setError('System error. Please checkout your connection.');
      setIsVerifying(false);
      setPin('');
    }
  };

  useEffect(() => {
    if (pin.length === PIN_LENGTH) {
      verifyPin();
    }
  }, [pin]);

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[#050505]/90 backdrop-blur-xl animate-fade-in">
      <div className="w-full max-w-md p-8 flex flex-col items-center">
        
        {/* Header */}
        <motion.div 
          initial={{ opacity: 0, y: -20 }} 
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-12"
        >
          <div className="w-20 h-20 rounded-3xl bg-brand/10 border border-brand/20 flex items-center justify-center mx-auto mb-6 shadow-[0_0_50px_rgba(var(--brand-rgb),0.2)] relative">
            {isVerifying ? (
              <motion.div 
                animate={{ scale: [1, 1.2, 1], opacity: [0.3, 0.6, 0.3] }}
                transition={{ duration: 1, repeat: Infinity }}
                className="absolute inset-0 bg-brand/20 rounded-3xl"
              />
            ) : null}
            <Lock className={`w-8 h-8 ${isVerifying ? 'text-brand/50' : 'text-brand'}`} />
          </div>
          <h2 className="text-3xl font-black text-white tracking-tighter italic">Vault Locked</h2>
          <p className="text-[10px] font-black text-gray-500 uppercase tracking-widest mt-2 px-10">
            Secondary verification required to access the Super Admin Command Center.
          </p>
        </motion.div>

        {/* PIN Monitor */}
        <div className="flex gap-3 mb-12">
          {Array.from({ length: PIN_LENGTH }).map((_, i) => (
            <motion.div
              key={i}
              initial={false}
              animate={{ 
                scale: pin.length === i ? 1.2 : 1,
                borderColor: error ? 'rgba(239, 68, 68, 0.5)' : pin.length > i ? 'rgba(168, 85, 247, 0.5)' : 'rgba(255, 255, 255, 0.1)'
              }}
              className={`w-4 h-4 rounded-full border-2 transition-colors ${
                pin.length > i ? 'bg-brand shadow-[0_0_15px_rgba(var(--brand-rgb),0.5)]' : 'bg-transparent'
              } ${error ? 'bg-red-500' : ''}`}
            />
          ))}
        </div>

        {/* Error Message */}
        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="mb-8 flex items-center gap-2 text-red-400 font-bold text-xs bg-red-400/10 px-4 py-2 rounded-xl border border-red-400/20"
            >
              <AlertCircle className="w-3.5 h-3.5" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Numpad */}
        <div className="grid grid-cols-3 gap-4 w-full max-w-[280px]">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map(num => (
            <button
              key={num}
              onClick={() => handleKeyPress(num)}
              className="aspect-square rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-center text-xl font-black text-white hover:bg-white/10 hover:border-white/20 active:scale-90 transition-all"
            >
              {num}
            </button>
          ))}
          <div /> {/* Placeholder */}
          <button
            onClick={() => handleKeyPress('0')}
            className="aspect-square rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-center text-xl font-black text-white hover:bg-white/10 hover:border-white/20 active:scale-90 transition-all"
          >
            0
          </button>
          <button
            onClick={handleBackspace}
            className="aspect-square rounded-2xl bg-white/[0.03] border border-white/10 flex items-center justify-center text-white hover:bg-red-500/10 hover:border-red-500/20 active:scale-90 transition-all"
          >
            <Delete className="w-6 h-6" />
          </button>
        </div>

        {/* Footer */}
        <div className="mt-12 text-center">
            <p className="text-[9px] font-bold text-gray-700 uppercase tracking-[0.2em] mb-4">Secured by VPREPARE Gatekeeper v1.1</p>
            <div className="flex items-center justify-center gap-2 text-emerald-500/50">
                <ShieldCheck className="w-3 h-3" />
                <span className="text-[8px] font-black uppercase tracking-widest">End-to-End Encryption Active</span>
            </div>
        </div>

      </div>
    </div>
  );
};
