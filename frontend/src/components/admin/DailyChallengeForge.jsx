import { Code, Zap, CheckCircle, Target, Save, FileCode, Trophy, ListChecks, AlertTriangle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { supabase } from '../../lib/supabase';

/**
 * DailyChallengeForge Component
 * Admin tool for drafting and publishing daily coding/logic challenges to VPREPARE.
 */
const DailyChallengeForge = () => {
  // --- FORM STATE ---
  const [formData, setFormData] = useState({
    topic: '',
    title: '',
    language: 'JavaScript',
    codeSnippet: '',
    options: ['', '', '', ''],
    correctAnswer: 0,
    explanation: '',
    reward: 10
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState(null);

  // --- HANDLERS ---
  const handleInputChange = (e) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleOptionChange = (index, value) => {
    const newOptions = [...formData.options];
    newOptions[index] = value;
    setFormData(prev => ({ ...prev, options: newOptions }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      // 🚨 LIVE WIRING: Sending to Supabase
      const { error: dbError } = await supabase
        .from('daily_challenges')
        .insert([{ 
          topic: formData.topic, 
          title: formData.title, 
          language: formData.language, 
          code_snippet: formData.codeSnippet, 
          options: formData.options, // Supabase handles JS arrays to JSONB automatically
          correct_answer: formData.correctAnswer, 
          explanation: formData.explanation, 
          reward: parseInt(formData.reward) 
        }]);

      if (dbError) throw dbError;

      console.log("[ADMIN] Daily Challenge Forged:", formData);

      // Success Reset
      setShowSuccess(true);
      setFormData({
        topic: '',
        title: '',
        language: 'JavaScript',
        codeSnippet: '',
        options: ['', '', '', ''],
        correctAnswer: 0,
        explanation: '',
        reward: 10
      });
      
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err) {
      console.error("[ADMIN] Forge failure:", err.message);
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-10 px-6">
      <header className="mb-8 flex items-center gap-4">
        <div className="p-3 bg-primary/10 rounded-2xl">
          <Target className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-black tracking-tight uppercase">Daily Challenge Forge</h1>
          <p className="text-muted-foreground">VPREPARE Admin // Logic & Code Engine</p>
        </div>
      </header>

      <form onSubmit={handleSubmit}>
        <Card className="border-2 border-primary/10 shadow-2xl overflow-hidden bg-card/50 backdrop-blur-sm">
          <CardHeader className="bg-muted/30 border-b pb-8">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  <Code className="w-5 h-5 text-primary" />
                  Challenge Architecture
                </CardTitle>
                <CardDescription>Draft the logic, snippets, and assessment for today's global rotation.</CardDescription>
              </div>
              <div className="flex items-center gap-2 px-4 py-1 bg-primary/5 rounded-full border border-primary/10">
                <Trophy className="w-4 h-4 text-primary" />
                <span className="text-[10px] font-black uppercase tracking-widest text-primary">{formData.reward} XP REWARD</span>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-8 space-y-8">
            {/* Top Section: Metadata */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="md:col-span-2 space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Challenge Title</label>
                <Input id="title" value={formData.title} onChange={handleInputChange} placeholder="Async Mastery..." required />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Topic</label>
                <Input id="topic" value={formData.topic} onChange={handleInputChange} placeholder="JS Async" required />
              </div>
              <div className="space-y-2">
                <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Language</label>
                <Input id="language" value={formData.language} onChange={handleInputChange} placeholder="JavaScript" required />
              </div>
            </div>

            {/* Middle Section: The Code Snippet */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <FileCode className="w-3 h-3" /> Source Code Snippet
              </label>
              <Textarea 
                id="codeSnippet" 
                value={formData.codeSnippet} 
                onChange={handleInputChange}
                placeholder="// Enter logic problem here..." 
                className="font-mono min-h-[180px] bg-black/40 text-green-400 border-2 border-primary/20 p-4"
                required
              />
            </div>

            {/* Bottom Section: Assessment Options */}
            <div className="space-y-4">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <ListChecks className="w-3 h-3" /> Answer Options (Select correct index)
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {formData.options.map((opt, i) => (
                  <div key={i} className="flex items-center gap-3 group">
                    <button
                      type="button"
                      onClick={() => setFormData(prev => ({ ...prev, correctAnswer: i }))}
                      className={`w-10 h-10 rounded-xl border-2 flex items-center justify-center transition-all ${
                        formData.correctAnswer === i 
                          ? 'bg-primary border-primary text-primary-foreground shadow-lg shadow-primary/20' 
                          : 'bg-muted border-border hover:border-primary/40'
                      }`}
                    >
                      {formData.correctAnswer === i ? <CheckCircle className="w-5 h-5" /> : (i + 1)}
                    </button>
                    <Input 
                      value={opt} 
                      onChange={(e) => handleOptionChange(i, e.target.value)}
                      placeholder={`Option ${i + 1}`}
                      required
                      className={formData.correctAnswer === i ? 'border-primary' : ''}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Final Section: Explanation */}
            <div className="space-y-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                <Zap className="w-3 h-3" /> Solution Explanation
              </label>
              <Textarea 
                id="explanation" 
                value={formData.explanation} 
                onChange={handleInputChange}
                placeholder="Explain why the correct answer is correct..." 
                className="min-h-[100px]"
                required
              />
            </div>
          </CardContent>

          <CardFooter className="p-8 bg-muted/20 border-t flex items-center justify-between">
            <div className="flex items-center gap-2">
              <label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Reward Points</label>
              <input 
                type="number" 
                id="reward" 
                value={formData.reward} 
                onChange={handleInputChange}
                className="w-16 bg-background border-2 border-primary/20 rounded-md px-2 py-1 text-sm font-bold text-center"
              />
            </div>
            <Button 
              type="submit" 
              disabled={isSubmitting} 
              className="px-10 h-12 font-black shadow-xl shadow-primary/20"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 animate-spin" /> Forging...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Save className="w-4 h-4" /> Save Daily Challenge
                </div>
              )}
            </Button>
          </CardFooter>
        </Card>
      </form>

      {/* Error Notification */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 right-8 z-[100]"
          >
            <div className="bg-destructive text-destructive-foreground px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border-2 border-destructive/20">
              <AlertTriangle className="w-6 h-6" />
              <div>
                <p className="font-black text-sm uppercase tracking-widest">Forge Failed</p>
                <p className="text-xs opacity-90">{error}</p>
              </div>
              <Button size="icon" variant="ghost" onClick={() => setError(null)} className="h-6 w-6">
                <span className="text-lg">×</span>
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Success Notification */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 50, scale: 0.9 }}
            className="fixed bottom-8 right-8 z-[100]"
          >
            <div className="bg-primary text-primary-foreground px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border-2 border-primary/20">
              <div className="bg-primary-foreground/20 p-2 rounded-full">
                <CheckCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="font-black text-sm uppercase tracking-widest leading-none mb-1">Challenge Forged</p>
                <p className="text-[10px] opacity-80 uppercase tracking-tighter">Added to the global rotation successfully.</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default DailyChallengeForge;
