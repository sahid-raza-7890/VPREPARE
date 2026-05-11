import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Play, Shield, Trophy, Zap, Clock, ChevronRight, Award, Star, Loader2, ArrowLeft } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '../ui/Card';
import { Button } from '../ui/Button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/Tabs';
import RevisionGauntlet from './RevisionGauntlet';
import { fetchUserRevisions } from '../../services/revisionService';
import { useAuth } from '../../hooks/useAuth';

/**
 * RevisionCard Component (Internal)
 * Handles the display of READY vs LOCKED revision tasks.
 */
const RevisionCard = ({ data, dayLevel, onStart }) => {
  const { title, points, cooldownRemaining, unlockTime } = data;
  const isReady = !cooldownRemaining && !unlockTime;

  if (!isReady) {
    return (
      <Card className="opacity-60 bg-muted/30 border-dashed">
        <CardContent className="p-6 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center">
              <Lock className="w-5 h-5 text-muted-foreground" />
            </div>
            <div>
              <h4 className="font-bold text-muted-foreground">{title}</h4>
              <p className="text-[10px] uppercase tracking-widest font-black flex items-center gap-1">
                <Clock className="w-3 h-3" /> {cooldownRemaining ? `Penalty: ${Math.floor(cooldownRemaining/60)}m left` : `Unlocks in ${unlockTime}`}
              </p>
            </div>
          </div>
          <Button disabled variant="secondary" size="sm">{cooldownRemaining ? "Locked Out" : "Upcoming"}</Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="group hover:border-primary/50 transition-all shadow-md hover:shadow-primary/10">
      <CardContent className="p-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center group-hover:bg-primary/20 transition-colors">
            <Zap className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h4 className="font-black text-lg">{title}</h4>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-primary">+{points} pts</span>
              <div className="h-1 w-1 rounded-full bg-muted-foreground/30" />
              <span className="text-xs text-muted-foreground">Gauntlet Ready</span>
            </div>
          </div>
        </div>
        <Button 
          onClick={() => onStart(data)}
          className="font-bold shadow-lg shadow-primary/20 group-hover:scale-105 transition-transform"
        >
          Enter Gauntlet
          <ChevronRight className="w-4 h-4 ml-1" />
        </Button>
      </CardContent>
    </Card>
  );
};

/**
 * RevisionHub Component
 * The central command center for spaced-repetition and the Revision Gauntlet.
 */
const RevisionHub = () => {
  const { user } = useAuth();
  const [selectedRevision, setSelectedRevision] = useState(null);
  const [revisionData, setRevisionData] = useState(null);
  const [loading, setLoading] = useState(true);

  // --- FETCH EFFECT ---
  useEffect(() => {
    async function loadData() {
      if (!user) return;
      try {
        setLoading(true);
        const data = await fetchUserRevisions(user.id);
        setRevisionData(data);
      } catch (err) {
        console.error("[REVISION HUB] Load error:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [user]);

  // If a revision is selected, we replace the entire dashboard with the Gauntlet
  if (selectedRevision) {
    return (
      <div className="fixed inset-0 z-[100] bg-background">
        <div className="absolute top-4 left-4 z-[110]">
          <Button variant="ghost" size="sm" onClick={() => setSelectedRevision(null)} className="text-muted-foreground">
            <ArrowLeft className="w-4 h-4 mr-2" /> Exit to Hub
          </Button>
        </div>
        <RevisionGauntlet 
          masterBank={selectedRevision.masterBank}
          examKit={selectedRevision.examKit}
          dayLevel={selectedRevision.dayLevel}
          onDashboardReturn={() => {
            setSelectedRevision(null);
            // Refresh data after completion/failure
            fetchUserRevisions(user.id).then(setRevisionData);
          }}
        />
      </div>
    );
  }

  if (loading || !revisionData) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-4">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
        <p className="text-sm font-black uppercase tracking-widest text-muted-foreground animate-pulse">Syncing Neural Pathways...</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto py-12 px-6">
      {/* Header */}
      <header className="mb-12">
        <div className="flex items-center gap-3 mb-2">
          <Shield className="w-8 h-8 text-primary" />
          <h1 className="text-4xl font-black tracking-tighter">Revision Command Center</h1>
        </div>
        <p className="text-muted-foreground text-lg">Survive the Gauntlet. Earn your Master Badges.</p>
      </header>

      {/* Tabs Section */}
      <Tabs defaultValue="day1" className="mb-16">
        <TabsList className="mb-8 p-1 bg-muted/50 border border-border">
          <TabsTrigger value="day1" className="relative px-8">
            Day 1
            {revisionData.day1.pending.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full animate-pulse" />
            )}
          </TabsTrigger>
          <TabsTrigger value="day3" className="relative px-8">
            Day 3
            {revisionData.day3.pending.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full animate-pulse" />
            )}
          </TabsTrigger>
          <TabsTrigger value="day7" className="relative px-8">
            Day 7
            {revisionData.day7.pending.length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 bg-primary rounded-full animate-pulse" />
            )}
          </TabsTrigger>
        </TabsList>

        <AnimatePresence mode="wait">
          <motion.div
            key="content"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <TabsContent value="day1" className="grid gap-4">
              {[...revisionData.day1.pending, ...revisionData.day1.locked].length > 0 ? (
                <>
                  {revisionData.day1.pending.map(rev => <RevisionCard key={rev.id} data={rev} onStart={setSelectedRevision} />)}
                  {revisionData.day1.locked.map(rev => <RevisionCard key={rev.id} data={rev} onStart={setSelectedRevision} />)}
                </>
              ) : (
                <p className="text-center py-10 text-muted-foreground italic">No Day 1 revisions scheduled.</p>
              )}
            </TabsContent>

            <TabsContent value="day3" className="grid gap-4">
              {[...revisionData.day3.pending, ...revisionData.day3.locked].length > 0 ? (
                <>
                  {revisionData.day3.pending.map(rev => <RevisionCard key={rev.id} data={rev} onStart={setSelectedRevision} />)}
                  {revisionData.day3.locked.map(rev => <RevisionCard key={rev.id} data={rev} onStart={setSelectedRevision} />)}
                </>
              ) : (
                <p className="text-center py-10 text-muted-foreground italic">No Day 3 revisions scheduled.</p>
              )}
            </TabsContent>

            <TabsContent value="day7" className="grid gap-4">
              {[...revisionData.day7.pending, ...revisionData.day7.locked].length > 0 ? (
                <>
                  {revisionData.day7.pending.map(rev => <RevisionCard key={rev.id} data={rev} onStart={setSelectedRevision} />)}
                  {revisionData.day7.locked.map(rev => <RevisionCard key={rev.id} data={rev} onStart={setSelectedRevision} />)}
                </>
              ) : (
                <p className="text-center py-10 text-muted-foreground italic">No Day 7 revisions scheduled.</p>
              )}
            </TabsContent>
          </motion.div>
        </AnimatePresence>
      </Tabs>

      {/* Master Badge Gallery */}
      <section className="mt-20">
        <div className="flex items-center gap-2 mb-8">
          <Trophy className="w-6 h-6 text-yellow-500" />
          <h2 className="text-2xl font-black tracking-tight uppercase">Mastered Topics (VPREPARE Certified)</h2>
        </div>

        <div className="flex gap-6 overflow-x-auto pb-8 scrollbar-hide">
          {revisionData.mastered.length > 0 ? (
            revisionData.mastered.map((badge) => (
              <motion.div
                key={badge.id}
                whileHover={{ y: -5, scale: 1.02 }}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="shrink-0"
              >
                <Card className="w-64 border-2 border-yellow-500/20 bg-gradient-to-br from-yellow-500/5 to-transparent relative overflow-hidden">
                  <div className="absolute -top-10 -right-10 w-32 h-32 bg-yellow-500/10 blur-[40px] rounded-full" />
                  <CardHeader className="text-center pb-4">
                    <div className="mx-auto w-16 h-16 bg-yellow-500/20 rounded-full flex items-center justify-center border-2 border-yellow-500/30 mb-4 shadow-lg shadow-yellow-500/10">
                      <span className="text-3xl">{badge.icon || "🏆"}</span>
                    </div>
                    <CardTitle className="text-lg font-black tracking-tight">{badge.title}</CardTitle>
                    <CardDescription className="text-[10px] font-black text-yellow-600 uppercase tracking-widest flex items-center justify-center gap-1">
                      <Award className="w-3 h-3" /> Master Sync
                    </CardDescription>
                  </CardHeader>
                  <CardFooter className="bg-yellow-500/5 border-t border-yellow-500/10 p-3 flex justify-center">
                    <code className="text-[10px] font-mono text-muted-foreground uppercase">{badge.code || `VPR-MASTER-${Math.random().toString(36).substring(7).toUpperCase()}`}</code>
                  </CardFooter>
                </Card>
              </motion.div>
            ))
          ) : (
            <div className="w-full py-16 flex flex-col items-center justify-center border-2 border-dashed border-muted rounded-2xl bg-muted/10 opacity-50">
              <Star className="w-12 h-12 text-muted-foreground mb-4" />
              <p className="font-bold text-muted-foreground">Complete a Day 7 Gauntlet to earn your first Master Badge.</p>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

// Helper for exit button
const ArrowLeft = ({ className }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="m12 19-7-7 7-7"/><path d="M19 12H5"/></svg>
);

export default RevisionHub;
