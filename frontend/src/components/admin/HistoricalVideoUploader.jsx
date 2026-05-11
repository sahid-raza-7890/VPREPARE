import { Video, UploadCloud, Clapperboard, Save, History, Clock, FileText, CheckCircle, AlertTriangle } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription, CardFooter } from '../ui/Card';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Textarea } from '../ui/Textarea';
import { supabase } from '../../lib/supabase';

/**
 * HistoricalVideoUploader Component
 * Admin tool for publishing historical scenario content to the VPREPARE database.
 */
const HistoricalVideoUploader = () => {
  // --- FORM STATE ---
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    videoUrl: '',
    thumbnailUrl: '',
    era: '',
    duration: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState(null);

  // --- HANDLERS ---
  const handleChange = (e) => {
    const { id, value } = e.target;
    setFormData(prev => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);
    setSuccess(false);
    setError(null);

    try {
      // 🚨 LIVE WIRING: Sending to Supabase
      const { error: dbError } = await supabase
        .from('videos')
        .insert([{ 
          title: formData.title, 
          description: formData.description, 
          video_src: formData.videoUrl, 
          thumbnail: formData.thumbnailUrl, 
          era: formData.era, 
          duration: formData.duration 
        }]);

      if (dbError) throw dbError;

      console.log("[ADMIN] Historical Scenario Published:", formData);
      
      // Success Logic
      setSuccess(true);
      setFormData({
        title: '',
        description: '',
        videoUrl: '',
        thumbnailUrl: '',
        era: '',
        duration: ''
      });

      // Clear success toast after 3s
      setTimeout(() => setSuccess(false), 3000);
    } catch (err) {
      console.error("[ADMIN] Upload failed:", err.message);
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-10 px-6">
      <header className="mb-8 flex items-center gap-4">
        <div className="p-3 bg-primary/10 rounded-2xl">
          <Clapperboard className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h1 className="text-3xl font-black tracking-tight">VPREPARE Command Center</h1>
          <p className="text-muted-foreground">Historical Scenarios Studio // Content Pipeline</p>
        </div>
      </header>

      <form onSubmit={handleSubmit}>
        <Card className="border-2 border-primary/10 shadow-2xl overflow-hidden">
          <CardHeader className="bg-muted/30 border-b pb-8">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-xl font-bold flex items-center gap-2">
                  <History className="w-5 h-5 text-primary" />
                  Scenario Metadata
                </CardTitle>
                <CardDescription>Configure the historical context and assets for this lesson.</CardDescription>
              </div>
              <div className="hidden md:block">
                <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border-2 transition-all ${
                  success ? 'bg-green-500/10 text-green-500 border-green-500/20' : 'bg-primary/5 text-primary border-primary/10'
                }`}>
                  {success ? 'Protocol Success' : 'Ready for Sync'}
                </div>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Left Column: Contextual Data */}
              <div className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="title" className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    <FileText className="w-3 h-3" /> Title
                  </label>
                  <Input 
                    id="title" 
                    placeholder="The Fall of the Berlin Wall" 
                    value={formData.title} 
                    onChange={handleChange}
                    required 
                    className="h-12 border-2 focus:border-primary"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="era" className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    <History className="w-3 h-3" /> Historical Era
                  </label>
                  <Input 
                    id="era" 
                    placeholder="Cold War (1947–1991)" 
                    value={formData.era} 
                    onChange={handleChange}
                    required 
                    className="h-12 border-2"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="duration" className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    <Clock className="w-3 h-3" /> Runtime
                  </label>
                  <Input 
                    id="duration" 
                    placeholder="3 min 45 sec" 
                    value={formData.duration} 
                    onChange={handleChange}
                    required 
                    className="h-12 border-2"
                  />
                </div>
              </div>

              {/* Right Column: Asset Links & Narrative */}
              <div className="space-y-6">
                <div className="space-y-2">
                  <label htmlFor="videoUrl" className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    <Video className="w-3 h-3" /> Video CDN URL
                  </label>
                  <Input 
                    id="videoUrl" 
                    placeholder="https://cdn.vprepare.ai/videos/..." 
                    value={formData.videoUrl} 
                    onChange={handleChange}
                    required 
                    className="h-12 border-2"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="thumbnailUrl" className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    <UploadCloud className="w-3 h-3" /> Poster/Thumbnail URL
                  </label>
                  <Input 
                    id="thumbnailUrl" 
                    placeholder="https://cdn.vprepare.ai/thumbs/..." 
                    value={formData.thumbnailUrl} 
                    onChange={handleChange}
                    required 
                    className="h-12 border-2"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="description" className="text-xs font-black uppercase tracking-widest text-muted-foreground flex items-center gap-2">
                    <FileText className="w-3 h-3" /> Historical Context
                  </label>
                  <Textarea 
                    id="description" 
                    placeholder="Describe the significance and key events covered in this scenario..." 
                    value={formData.description} 
                    onChange={handleChange}
                    required 
                    className="min-h-[120px] border-2 resize-none"
                  />
                </div>
              </div>
            </div>
          </CardContent>

          <CardFooter className="p-8 bg-muted/20 border-t flex items-center justify-between">
            <div className="flex items-center gap-3 text-xs text-muted-foreground italic">
              <Shield className="w-4 h-4" />
              Secure Admin Session Active
            </div>
            <Button 
              type="submit" 
              disabled={isSubmitting} 
              className="px-8 h-12 font-black shadow-xl shadow-primary/20"
            >
              {isSubmitting ? (
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 animate-spin" /> Publishing...
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Save className="w-4 h-4" /> Save Historical Scenario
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
                <p className="font-black text-sm uppercase tracking-widest">Upload Failed</p>
                <p className="text-xs opacity-90">{error}</p>
              </div>
              <Button size="icon" variant="ghost" onClick={() => setError(null)} className="h-6 w-6">
                <span className="text-lg">×</span>
              </Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mock Success Toast */}
      <AnimatePresence>
        {success && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="fixed bottom-8 right-8 z-[100]"
          >
            <div className="bg-green-600 text-white px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-4 border-2 border-green-500/20">
              <CheckCircle className="w-6 h-6" />
              <div>
                <p className="font-black text-sm uppercase tracking-widest">Scenario Published</p>
                <p className="text-xs opacity-90">Archived successfully to historical database.</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default HistoricalVideoUploader;
