import { supabaseAdmin } from './src/lib/supabase.mjs';

async function seedCOA() {
  console.log('🚀 Seeding Computer Organization and Architecture course...');

  const courseData = {
    title: 'Computer Organization and Architecture',
    subject: 'Computer Science',
    difficulty: 'Intermediate',
    source_material: `UNIT I: Digital Computers: Introduction, Block diagram of Digital Computer, Definition of Computer Organization, Computer Design and Computer Architecture. Register Transfer Language and Micro operations: Register Transfer language, Register Transfer, Bus and memory transfers, Arithmetic Micro operations, logic micro operations, shift micro operations, Arithmetic logic shift unit. Basic Computer Organization and Design: Instruction codes, Computer Registers Computer instructions, Timing and Control, Instruction cycle, Memory Reference Instructions, Input Output and Interrupt.
UNIT II: Micro programmed Control: Control memory, Address sequencing, micro program example, design of control unit. Central Processing Unit: General Register Organization, Instruction Formats, Addressing modes, Data Transfer and Manipulation, Program Control.
UNIT III: Data Representation: Data types, Complements, Fixed Point Representation, Floating Point Representation. Computer Arithmetic: Addition and subtraction, multiplication Algorithms, Division Algorithms, Floating point Arithmetic operations. Decimal Arithmetic unit, Decimal Arithmetic operations.
UNIT IV: Input-Output Organization: Input-Output Interface, Asynchronous data transfer, Modes of Transfer, Priority Interrupt Direct memory Access. Memory Organization: Memory Hierarchy, Main Memory, Auxiliary memory, Associate Memory, Cache Memory.
UNIT V: Reduced Instruction Set Computer: CISC Characteristics, RISC Characteristics. Pipeline and Vector Processing: Parallel Processing, Pipelining, Arithmetic Pipeline, Instruction Pipeline, RISC Pipeline, Vector Processing, Array Processor. Multi Processors: Characteristics of Multiprocessors, Interconnection Structures, Inter-processor arbitration, Inter-processor communication and synchronization, Cache Coherence.`,
    syllabus_json: {
        course_title: "Computer Organization and Architecture",
        difficulty_level: "Intermediate"
    },
    generation_status: 'draft'
  };

  const { data: course, error: courseError } = await supabaseAdmin
    .from('courses')
    .insert(courseData)
    .select()
    .single();

  if (courseError) {
    console.error('Error creating course:', courseError.message);
    return;
  }

  console.log(`✅ Course created: ${course.id}`);

  const units = [
    { course_id: course.id, unit_number: 1, title: 'Digital Computers & RTL', topics_json: [
        { topic_title: 'Introduction to Digital Computers', topic_number: '1.1' },
        { topic_title: 'Register Transfer Language (RTL)', topic_number: '1.2' },
        { topic_title: 'Micro operations (Arithmetic, Logic, Shift)', topic_number: '1.3' },
        { topic_title: 'Basic Computer Organization and Design', topic_number: '1.4' }
    ]},
    { course_id: course.id, unit_number: 2, title: 'Control Unit & CPU', topics_json: [
        { topic_title: 'Micro programmed Control & Control Memory', topic_number: '2.1' },
        { topic_title: 'Central Processing Unit (CPU) Organization', topic_number: '2.2' },
        { topic_title: 'Instruction Formats and Addressing Modes', topic_number: '2.3' }
    ]},
    { course_id: course.id, unit_number: 3, title: 'Data & Arithmetic', topics_json: [
        { topic_title: 'Data Representation (Fixed/Floating Point)', topic_number: '3.1' },
        { topic_title: 'Computer Arithmetic Algorithms (Add/Sub/Mul/Div)', topic_number: '3.2' },
        { topic_title: 'Floating Point and Decimal Arithmetic', topic_number: '3.3' }
    ]},
    { course_id: course.id, unit_number: 4, title: 'I/O & Memory', topics_json: [
        { topic_title: 'Input-Output Organization and Interfaces', topic_number: '4.1' },
        { topic_title: 'Asynchronous Data Transfer and DMA', topic_number: '4.2' },
        { topic_title: 'Memory Organization (Hierarchy, Main, Cache)', topic_number: '4.3' }
    ]},
    { course_id: course.id, unit_number: 5, title: 'RISC & Parallelism', topics_json: [
        { topic_title: 'RISC vs CISC Characteristics', topic_number: '5.1' },
        { topic_title: 'Pipelining (Arithmetic and Instruction)', topic_number: '5.2' },
        { topic_title: 'Multi Processors and Cache Coherence', topic_number: '5.3' }
    ]}
  ];

  const { data: createdUnits, error: unitsError } = await supabaseAdmin
    .from('units')
    .insert(units)
    .select();

  if (unitsError) {
    console.error('Error creating units:', unitsError.message);
    return;
  }

  console.log(`✅ ${createdUnits.length} units created.`);

  // Create generation jobs
  const jobs = createdUnits.map(u => ({
    course_id: course.id,
    unit_id: u.id,
    status: 'pending',
    priority: 1
  }));

  const { error: jobsError } = await supabaseAdmin.from('generation_jobs').insert(jobs);
  if (jobsError) {
    console.error('Error creating jobs:', jobsError.message);
  } else {
    console.log('🚀 Generation jobs queued!');
  }
}

seedCOA();
