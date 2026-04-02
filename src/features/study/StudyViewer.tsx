import React, { useEffect, useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Button } from '../../components/ui/Button';
import { Progress } from '../../components/ui/Progress';
import { Card, CardContent } from '../../components/ui/Card';
import { useBehavioralTracking } from '../../hooks/useBehavioralTracking';
import { useAuth } from '../../hooks/useAuth';
import { supabase } from '../../lib/supabase';
import { ArrowLeft, Eye, Timer, CheckCircle } from 'lucide-react';

interface Course {
  id: string;
  title: string;
  description: string;
  subject: string;
  content: {
    sections: Array<{
      title: string;
      content: string;
    }>;
  };
  estimated_time: number;
}

interface StudyViewerProps {
  courseId: string;
  onComplete: (sessionId: string) => void;
  onBack: () => void;
}

export const StudyViewer: React.FC<StudyViewerProps> = ({ courseId, onComplete, onBack }) => {
  const { profile } = useAuth();
  const [course, setCourse] = useState<Course | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [showAd, setShowAd] = useState(true);
  const [adCountdown, setAdCountdown] = useState(15);
  const [isContentUnlocked, setIsContentUnlocked] = useState(false);
  const [showMinTimeWarning, setShowMinTimeWarning] = useState(false);
  const contentRef = useRef<HTMLDivElement>(null);
  const checkpointsRef = useRef<HTMLElement[]>([]);

  const { trackingData, setupCheckpoints, hasMetMinimumRequirements } = useBehavioralTracking();

  useEffect(() => {
    loadCourse();
    createSession();
  }, [courseId]);

  useEffect(() => {
    if (showAd && adCountdown > 0) {
      const timer = setTimeout(() => setAdCountdown(adCountdown - 1), 1000);
      return () => clearTimeout(timer);
    } else if (adCountdown === 0) {
      setIsContentUnlocked(true);
      setShowAd(false);
    }
  }, [showAd, adCountdown]);

  useEffect(() => {
    if (isContentUnlocked && checkpointsRef.current.length > 0) {
      setupCheckpoints(checkpointsRef.current);
    }
  }, [isContentUnlocked, setupCheckpoints]);

  const loadCourse = async () => {
    const { data } = await supabase.from('courses').select('*').eq('id', courseId).single();
    if (data) setCourse(data);
  };

  const createSession = async () => {
    if (!profile) return;

    const { data } = await supabase
      .from('study_sessions')
      .insert({
        user_id: profile.id,
        course_id: courseId,
      })
      .select()
      .single();

    if (data) setSessionId(data.id);
  };

  const handleProceedToQuiz = async () => {
    if (!hasMetMinimumRequirements()) {
      setShowMinTimeWarning(true);
      setTimeout(() => setShowMinTimeWarning(false), 3000);
      return;
    }

    if (sessionId) {
      await supabase
        .from('study_sessions')
        .update({
          engagement_score: Math.round(
            trackingData.scrollPercentage * 0.4 +
              (trackingData.activeTime / trackingData.totalTime) * 100 * 0.4 +
              (trackingData.checkpointsCompleted / 3) * 100 * 0.2
          ),
          scroll_percentage: trackingData.scrollPercentage,
          active_time: trackingData.activeTime,
          checkpoint_completed: trackingData.checkpointsCompleted,
        })
        .eq('id', sessionId);

      onComplete(sessionId);
    }
  };

  if (!course) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading course...</p>
        </div>
      </div>
    );
  }

  if (showAd) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md"
        >
          <Card>
            <CardContent className="p-12">
              <div className="w-full h-48 bg-gradient-to-br from-accent to-muted rounded-lg mb-6 flex items-center justify-center">
                <p className="text-4xl font-bold text-muted-foreground">AD</p>
              </div>
              <h2 className="text-2xl font-bold mb-2">Content Unlocking</h2>
              <p className="text-muted-foreground mb-6">
                Please wait while we prepare your learning content
              </p>
              <div className="flex items-center justify-center gap-2">
                <Timer className="w-5 h-5 text-primary" />
                <span className="text-3xl font-bold text-primary">{adCountdown}s</span>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    );
  }

  const meetsRequirements = hasMetMinimumRequirements();
  const requirementProgress = Math.min(
    ((trackingData.totalTime / 900) * 50 + (trackingData.scrollPercentage / 90) * 50),
    100
  );

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b border-border">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between mb-3">
            <Button variant="ghost" size="sm" onClick={onBack}>
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
            <h1 className="text-xl font-bold">{course.title}</h1>
            <div className="w-20"></div>
          </div>

          <div className="grid grid-cols-3 gap-4 text-sm">
            <div className="flex items-center gap-2">
              <Eye className="w-4 h-4 text-blue-400" />
              <div>
                <p className="text-xs text-muted-foreground">Scroll</p>
                <p className="font-semibold">{trackingData.scrollPercentage}%</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Timer className="w-4 h-4 text-green-400" />
              <div>
                <p className="text-xs text-muted-foreground">Time</p>
                <p className="font-semibold">
                  {Math.floor(trackingData.totalTime / 60)}:
                  {(trackingData.totalTime % 60).toString().padStart(2, '0')}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-4 h-4 text-yellow-400" />
              <div>
                <p className="text-xs text-muted-foreground">Checkpoints</p>
                <p className="font-semibold">{trackingData.checkpointsCompleted}/3</p>
              </div>
            </div>
          </div>

          <div className="mt-3">
            <Progress value={requirementProgress} className="h-2" />
            <p className="text-xs text-muted-foreground mt-1">
              {meetsRequirements
                ? 'Requirements met! Proceed to quiz when ready'
                : 'Keep reading to unlock quiz (15 min + 90% scroll required)'}
            </p>
          </div>
        </div>
      </div>

      <main className="container mx-auto px-4 py-8 max-w-4xl" ref={contentRef}>
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {course.content.sections.map((section, index) => (
            <Card
              key={index}
              ref={(el) => {
                if (el) checkpointsRef.current[index] = el;
              }}
              className="checkpoint"
            >
              <CardContent className="p-8">
                <h2 className="text-2xl font-bold mb-4">{section.title}</h2>
                <div className="prose prose-invert max-w-none">
                  <p className="text-foreground/90 leading-relaxed whitespace-pre-line">
                    {section.content}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}

          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="sticky bottom-6 flex justify-center"
          >
            <Card className="inline-block">
              <CardContent className="p-4">
                {showMinTimeWarning && (
                  <motion.p
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="text-sm text-destructive mb-3"
                  >
                    Please complete minimum requirements before proceeding
                  </motion.p>
                )}
                <Button
                  size="lg"
                  onClick={handleProceedToQuiz}
                  disabled={!meetsRequirements}
                  className="w-full"
                >
                  Proceed to Quiz
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>
      </main>
    </div>
  );
};