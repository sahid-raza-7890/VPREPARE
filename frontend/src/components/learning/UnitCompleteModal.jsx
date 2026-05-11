import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Trophy, ArrowLeft, Star, Zap } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '../ui/Card';
import { Button } from '../ui/Button';

/**
 * UnitCompleteModal Component
 * Displays a dopamine-rewarding modal when a student completes a unit.
 */
const UnitCompleteModal = ({ topicTag, xpEarned = 50, onDashboardReturn }) => {
  // CONFETTI INTEGRATION: 
  // To add confetti, install 'canvas-confetti' and import it here.
  // useEffect(() => { confetti({ particleCount: 150, spread: 70, origin: { y: 0.6 } }); }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm">
      <motion.div
        initial={{ scale: 0.8, opacity: 0 }}
        animate={{ 
          scale: 1, 
          opacity: 1,
          transition: { type: "spring", stiffness: 300, damping: 20 }
        }}
        className="w-full max-w-md"
      >
        <Card className="relative overflow-hidden border-2 border-primary/20 shadow-2xl">
          {/* Animated Background Glow */}
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-64 h-64 bg-primary/20 blur-[100px] rounded-full -z-10" />
          
          <CardHeader className="text-center pt-10">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="mx-auto w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-4"
            >
              <Trophy className="w-10 h-10 text-primary" />
            </motion.div>
            <CardTitle className="text-3xl font-black tracking-tight mb-2">Unit Conquered!</CardTitle>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-secondary rounded-full text-xs font-bold uppercase tracking-widest text-secondary-foreground">
              <Star className="w-3 h-3 fill-current" /> {topicTag}
            </div>
          </CardHeader>

          <CardContent className="text-center pb-8">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.4, type: "spring" }}
              className="flex items-center justify-center gap-3 mb-6"
            >
              <Zap className="w-8 h-8 text-yellow-500 fill-yellow-500" />
              <span className="text-5xl font-black text-transparent bg-clip-text bg-gradient-to-r from-yellow-500 to-orange-600">
                +{xpEarned} XP
              </span>
            </motion.div>
            <p className="text-muted-foreground">
              You've successfully added this topic to your Spaced Repetition queue. We'll remind you to review it tomorrow!
            </p>
          </CardContent>

          <CardFooter className="flex-col gap-3 p-6 bg-muted/30">
            <Button 
              onClick={onDashboardReturn}
              className="w-full h-12 text-lg font-bold shadow-lg shadow-primary/20"
            >
              Return to Dashboard
            </Button>
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
              Powered by V-8 Content Engine
            </p>
          </CardFooter>
        </Card>
      </motion.div>
    </div>
  );
};

export default UnitCompleteModal;
