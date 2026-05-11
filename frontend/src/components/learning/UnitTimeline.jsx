import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Zap, BookOpen, Brain, CheckCircle, ChevronRight, AlertCircle, Trophy } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '../ui/Card';
import { Button } from '../ui/Button';
import UnitCompleteModal from './UnitCompleteModal';

/**
 * UnitTimeline Component
 * A gamified, TryHackMe-style vertical timeline for VPREPARE V-8 content.
 */
const UnitTimeline = ({ unitData, courseId, unitId, onFinish }) => {
  const [activeNode, setActiveNode] = useState(1);
  const [isCompleted, setIsCompleted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [quizState, setQuizState] = useState({ selected: null, isWrong: false, isCorrect: false });

  // ... (rest of nodes mapping remains same, but we update Node 4's logic)
  const nodes = [
    // ... Node 1, 2, 3 logic remains exactly the same
    {
      id: 1,
      title: "The Hook",
      icon: <Zap className="w-5 h-5" />,
      content: (
        <div className="space-y-4">
          <p className="text-xl font-bold text-primary italic">"{unitData.schema.layer_1_hook}"</p>
          <p className="text-muted-foreground leading-relaxed">{unitData.schema.layer_2_story}</p>
        </div>
      ),
    },
    {
      id: 2,
      title: "The Core",
      icon: <BookOpen className="w-5 h-5" />,
      content: (
        <div className="space-y-4">
          <div className="p-4 bg-secondary/30 rounded-lg border border-secondary">
            <h4 className="font-semibold mb-2 flex items-center gap-2">
              <Brain className="w-4 h-4 text-primary" /> Technical Concept
            </h4>
            <p className="text-sm leading-relaxed">{unitData.schema.layer_3_concept}</p>
          </div>
          <div className="p-4 bg-primary/5 rounded-lg border border-primary/20 border-dashed">
            <h4 className="font-semibold mb-2 text-primary">Analogy</h4>
            <p className="text-sm italic">"{unitData.schema.layer_4_analogy}"</p>
          </div>
        </div>
      ),
    },
    {
      id: 3,
      title: "The Challenge",
      icon: <Brain className="w-5 h-5" />,
      content: (() => {
        const quiz = unitData.schema.layer_6_master_question_bank?.standard?.[0] || unitData.schema.layer_6_challenge;
        return (
          <div className="space-y-4">
            <p className="font-medium text-lg">{quiz.question}</p>
            <div className="grid grid-cols-1 gap-2">
              {quiz.options.map((option, index) => (
                <Button
                  key={index}
                  variant={quizState.selected === option ? (quizState.isCorrect ? "default" : "destructive") : "outline"}
                  className={`justify-start h-auto py-3 px-4 text-left whitespace-normal ${
                    quizState.isWrong && quizState.selected === option ? "animate-shake" : ""
                  }`}
                  onClick={() => handleQuizSubmit(option)}
                  disabled={quizState.isCorrect}
                >
                  <span className="mr-2 opacity-50">{String.fromCharCode(65 + index)}.</span>
                  {option}
                </Button>
              ))}
            </div>
            {quizState.isWrong && (
              <motion.p 
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="text-destructive text-sm flex items-center gap-2"
              >
                <AlertCircle className="w-4 h-4" /> {quiz.reason}
              </motion.p>
            )}
          </div>
        );
      })(),
    },
    {
      id: 4,
      title: "The Anchor",
      icon: <CheckCircle className="w-5 h-5" />,
      content: (
        <div className="space-y-4">
          <div className="relative overflow-hidden group p-6 bg-gradient-to-br from-primary/10 to-background border border-primary/20 rounded-xl">
            <div className="absolute top-0 right-0 p-2 opacity-10">
              <Zap className="w-12 h-12" />
            </div>
            <h4 className="text-xs uppercase tracking-widest text-primary font-bold mb-2">Memory Anchor</h4>
            <p className="text-lg font-bold mb-4">{unitData.schema.layer_7_memory_anchor.flashcard_question}</p>
            <div className="pt-4 border-t border-primary/10">
              <p className="text-muted-foreground">{unitData.schema.layer_7_memory_anchor.flashcard_answer}</p>
            </div>
            <div className="mt-4 inline-block px-2 py-1 bg-primary/20 text-primary text-[10px] font-bold rounded uppercase">
              {unitData.schema.layer_7_memory_anchor.topic_tag}
            </div>
          </div>
        </div>
      ),
    },
  ];

  const handleQuizSubmit = (option) => {
    const quiz = unitData.schema.layer_6_master_question_bank?.standard?.[0] || unitData.schema.layer_6_challenge;
    const isCorrect = option === quiz.correct_answer;
    setQuizState({ selected: option, isCorrect, isWrong: !isCorrect });
  };

  /**
   * Final Completion Logic
   * Sends memory anchor data to backend for Spaced Repetition queue.
   */
  const handleFinalCompletion = async () => {
    setIsSubmitting(true);
    try {
      console.log("[AI] 🧠 Wiring Spaced Repetition for unit:", unitId);
      
      // 🚨 THE CRITICAL DB HOOK: Sending anchor data to Phase 1 Spaced Repetition API
      const response = await fetch('/api/spaced-repetition/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          course_id: courseId,
          unit_id: unitId,
          anchor_data: unitData.schema.layer_7_memory_anchor,
          completion_timestamp: new Date().toISOString()
        })
      });

      if (!response.ok) {
        console.warn("[AI] Spaced Repetition API failed, but continuing for UX.");
      }

      // Success or UX-first fallback
      setIsCompleted(true);
    } catch (err) {
      console.error("[AI] 💀 Failed to trigger database hook:", err.message);
      // We still complete the UI to avoid blocking the user
      setIsCompleted(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleContinue = () => {
    if (activeNode < 4) {
      setActiveNode(prev => prev + 1);
      setQuizState({ selected: null, isWrong: false, isCorrect: false });
    } else {
      handleFinalCompletion();
    }
  };

  return (
    <div className="max-w-2xl mx-auto py-10 px-4">
      {/* Reward Modal Rendering */}
      <AnimatePresence>
        {isCompleted && (
          <UnitCompleteModal 
            topicTag={unitData.schema.layer_7_memory_anchor.topic_tag}
            onDashboardReturn={onFinish}
          />
        )}
      </AnimatePresence>

      <div className={`relative ${isCompleted ? 'blur-md pointer-events-none' : ''}`}>
        {/* The Vertical Line */}
        <div className="absolute left-6 top-0 bottom-0 w-0.5 bg-border">
          <motion.div 
            className="w-full bg-primary origin-top"
            initial={{ scaleY: 0 }}
            animate={{ scaleY: (activeNode - 1) / (nodes.length - 1) }}
            transition={{ duration: 0.5, ease: "easeInOut" }}
          />
        </div>

        {/* Nodes */}
        <div className="space-y-12">
          {nodes.map((node) => {
            const isLocked = node.id > activeNode;
            const isCompletedNode = node.id < activeNode;
            
            return (
              <div key={node.id} className={`relative flex gap-8 ${isLocked ? 'opacity-40 grayscale' : ''}`}>
                {/* Node Icon */}
                <motion.div 
                  initial={false}
                  animate={{ 
                    backgroundColor: isCompletedNode ? 'var(--primary)' : (isLocked ? 'var(--background)' : 'var(--primary)'),
                    borderColor: isLocked ? 'var(--border)' : 'var(--primary)',
                    color: isLocked ? 'var(--muted-foreground)' : (isCompletedNode ? 'var(--primary-foreground)' : 'var(--primary-foreground)')
                  }}
                  className={`relative z-10 w-12 h-12 rounded-full border-2 flex items-center justify-center shrink-0 shadow-lg ${
                    !isLocked && !isCompletedNode ? 'ring-4 ring-primary/20' : ''
                  }`}
                >
                  {isCompletedNode ? <CheckCircle className="w-6 h-6" /> : node.icon}
                </motion.div>

                {/* Node Content */}
                <AnimatePresence>
                  {!isLocked && (
                    <motion.div
                      initial={{ opacity: 0, y: -20 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex-1 pb-4"
                    >
                      <Card className="overflow-hidden border-primary/10 shadow-md">
                        <CardHeader className="bg-muted/30 pb-3">
                          <CardTitle className="text-sm font-bold flex items-center justify-between">
                            {node.title}
                            {isCompletedNode && <span className="text-[10px] bg-primary/20 text-primary px-2 py-0.5 rounded">COMPLETED</span>}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="pt-6">
                          {node.id === 3 ? (
                            <motion.div
                              animate={quizState.isWrong ? { x: [-10, 10, -10, 10, 0] } : {}}
                              transition={{ duration: 0.4 }}
                            >
                              {node.content}
                            </motion.div>
                          ) : (
                            node.content
                          )}
                        </CardContent>
                        {activeNode === node.id && (
                          <CardFooter className="bg-muted/10 border-t flex justify-end p-4">
                            <Button 
                              onClick={handleContinue}
                              disabled={(node.id === 3 && !quizState.isCorrect) || isSubmitting}
                              className="group"
                            >
                              {node.id === 3 ? "Unlock Next Level" : (node.id === 4 ? "Complete Unit" : "Continue")}
                              {isSubmitting ? (
                                <Zap className="ml-2 w-4 h-4 animate-spin" />
                              ) : (
                                <ChevronRight className="ml-2 w-4 h-4 transition-transform group-hover:translate-x-1" />
                              )}
                            </Button>
                          </CardFooter>
                        )}
                      </Card>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </div>

      <style jsx global>{`
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-10px); }
          50% { transform: translateX(10px); }
          75% { transform: translateX(-10px); }
        }
        .animate-shake {
          animation: shake 0.4s ease-in-out;
        }
      `}</style>
    </div>
  );
};

export default UnitTimeline;
