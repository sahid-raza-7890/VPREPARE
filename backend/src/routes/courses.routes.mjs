import express from 'express';

export function registerCourseRoutes({ app, supabaseAdmin, authGuard }) {
  const router = express.Router();

  /**
   * CREATE Draft Course (Atomic Save after Extraction)
   * POST /api/courses
   */
  app.post('/api/courses', authGuard, async (req, res) => {
    const { title, subject, difficulty, syllabus, source_file_path, source_material, units } = req.body;
    const admin_id = req.user.id;

    // HARD VALIDATION (MANDATORY)
    if (!title || !title.trim()) {
        console.warn("❌ Course creation blocked: Missing title");
        return res.status(400).json({
            error: "Course title is required."
        });
    }

    try {
      console.log("📥 Creating course with title:", title.trim());

      const { data: courseData, error: courseError } = await supabaseAdmin
        .from('courses')
        .insert({
          title: title.trim(),
          subject,
          difficulty,
          syllabus_json: syllabus,
          source_file_path,
          source_material, // THE CRITICAL LINK
          created_by: admin_id,
          status: 'draft'
        })
        .select()
        .single();

      if (courseError) {
        console.error("❌ Bridge: DB Insert Error (Course):", courseError);
        return res.status(500).json({ error: courseError.message });
      }

      console.log("✅ Course created:", courseData.id);

      // 🔥 INSERT UNITS (FIX 2)
      if (units && Array.isArray(units) && units.length > 0) {
        console.log("📥 Incoming units (Raw):", JSON.stringify(units).slice(0, 500)); // Log first 500 chars
        
        const unitsToInsert = units.map((u, index) => ({
          course_id: courseData.id,
          unit_number: u.unit_number || u.module_number || (index + 1), // Safe fallback
          title: u.unit_title || u.module_title || u.title || `Unit ${index + 1}`, // Safe fallback
          topics_json: u.topics || [],
          status: 'pending'
        }));

        console.log("💾 Units prepared for insert:", JSON.stringify(unitsToInsert).slice(0, 500));

        const { error: unitsError } = await supabaseAdmin
          .from('units')
          .insert(unitsToInsert);

        if (unitsError) {
          console.error("❌ Units insert failed FULL:", unitsError);
          return res.status(500).json({ 
            error: "Course created, but units failed to save.",
            details: unitsError.message,
            code: unitsError.code
          });
        }

        console.log(`✅ ${unitsToInsert.length} units inserted successfully.`);
      } else {
        console.warn("⚠️ No units provided in request body or units is not an array");
      }

      res.status(201).json({ success: true, course: courseData, id: courseData.id });
    } catch (err) {
      console.error("❌ Bridge: Server Error:", err);
      res.status(500).json({ error: err.message || 'Internal server error' });
    }
  });

  /**
   * DELETE Course (Robust with error forwarding)
   * DELETE /api/courses/:id
   */
  app.delete('/api/courses/:id', authGuard, async (req, res) => {
    const { id } = req.params;
    
    console.log(`[Courses] Requested deletion for course: ${id}`);

    try {
      const { error } = await supabaseAdmin
        .from('courses')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('[Courses] DB DELETE FAILED:', error);
        return res.status(500).json({ 
          error: `Database rejection: ${error.message}. This usually means modules or study data still depend on this course.` 
        });
      }

      res.json({ success: true, message: "Course deleted successfully" });
    } catch (err) {
      console.error('[Courses] Deletion Exception:', err);
      res.status(500).json({ error: err.message || "Termination failed" });
    }
  });

  /**
   * PUBLISH Course (Verification Gate)
   * PUT /api/courses/:id/publish
   */
  app.put('/api/courses/:id/publish', authGuard, async (req, res) => {
    const { id } = req.params;

    try {
      console.log(`🚀 Publish Gate: Checking course ${id}...`);

      // 1. Fetch units
      const { data: units, error: unitsError } = await supabaseAdmin
        .from('units')
        .select('status')
        .eq('course_id', id);

      if (unitsError) throw unitsError;

      // 2. Validate all units are 'generated'
      const hasUnits = units && units.length > 0;
      const invalidUnit = units.find((u) => u.status !== 'generated');

      if (!hasUnits || invalidUnit) {
        console.warn(`❌ Publish blocked: ${!hasUnits ? 'No units found' : 'Not all units generated'}`);
        return res.status(400).json({
          error: "All units must be successfully generated before publishing."
        });
      }

      // 3. Update course status and tier
      const { tier } = req.body;
      const { error: updateError } = await supabaseAdmin
        .from('courses')
        .update({ 
          status: 'published',
          tier: tier || 'school' // Default to school if not provided
        })
        .eq('id', id);

      if (updateError) throw updateError;

      console.log(`✅ Course ${id} published successfully`);
      res.status(200).json({ success: true, message: "Course published successfully" });

    } catch (err) {
      console.error("❌ Publish Error:", err);
      res.status(500).json({ error: err.message || "Publishing failed" });
    }
  });

  /**
   * GET Published Courses (Public Catalog)
   * GET /api/courses
   */
  app.get('/api/courses', async (req, res) => {
    try {
      console.log("🌐 Fetching public course catalog (V2 Units Join)...");
      const { data, error } = await supabaseAdmin
        .from('courses')
        .select('*, units(*)')
        .eq('status', 'published')
        .order('created_at', { ascending: false })
        .order('unit_number', { ascending: true, referencedTable: 'units' });

      if (error) {
        console.error("❌ PUBLIC CATALOG DB ERROR:", error);
        throw error;
      }

      // Mission 1: Explicit check for units. If a course has no units, it shouldn't be in the public catalog.
      const validCourses = (data || []).filter(c => c.units && c.units.length > 0);
      res.json(validCourses);
    } catch (err) {
      console.error("❌ Public Catalog Fetch Error:", err);
      res.status(500).json({ error: "Failed to fetch courses: " + err.message });
    }
  });

  /**
   * GET Units by Course ID
   * GET /api/units?course_id=...
   */
  app.get('/api/units', authGuard, async (req, res) => {
    const { course_id } = req.query;

    if (!course_id) {
      return res.status(400).json({ error: "Missing course_id parameter" });
    }

    try {
      console.log(`📥 Fetching units for course: ${course_id}`);
      // JOIN with generation_jobs to see real-time processing status
      const { data, error } = await supabaseAdmin
        .from('units')
        .select('*, generation_jobs(status, request_id)')
        .eq('course_id', course_id)
        .order('unit_number', { ascending: true });

      if (error) {
        console.error("❌ Fetch Units Error:", error);
        return res.status(500).json({ error: error.message });
      }

      // Map the joined data to a clean format
      const unitsWithJobs = (data || []).map(u => {
        const job = Array.isArray(u.generation_jobs) ? u.generation_jobs[0] : u.generation_jobs;
        return {
          ...u,
          job_status: job?.status || 'idle',
          request_id: job?.request_id
        };
      });

      res.json(unitsWithJobs);
    } catch (err) {
      console.error("❌ Fetch Units Exception:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  });
}
