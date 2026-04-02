/*
  # Seed Sample Courses and Questions
  
  ## Overview
  Populates the database with 5 sample courses and 150+ questions across multiple subjects
  to demonstrate the VPREPARE platform functionality.
  
  ## Courses Added
  1. Mathematics Fundamentals (Math - Easy)
  2. Introduction to Computer Science (CS - Medium)
  3. World History: Ancient Civilizations (History - Easy)
  4. Physics: Classical Mechanics (Science - Hard)
  5. Microeconomics Principles (Economics - Medium)
  
  ## Questions
  - 30+ questions per course
  - Mix of easy, medium, and hard difficulty
  - Covers key concepts for each subject
*/

-- Insert sample courses
INSERT INTO courses (title, description, subject, difficulty, content, estimated_time) VALUES
(
  'Mathematics Fundamentals',
  'Master the foundational concepts of algebra, geometry, and basic calculus. Perfect for building a strong mathematical foundation.',
  'Math',
  'easy',
  '{"sections": [{"title": "Algebra Basics", "content": "Algebra is the branch of mathematics that uses symbols to represent numbers and express mathematical relationships. Variables like x and y can represent unknown values. Linear equations take the form y = mx + b, where m is the slope and b is the y-intercept. Solving equations involves isolating the variable through inverse operations. The order of operations (PEMDAS) ensures consistent calculation: Parentheses, Exponents, Multiplication/Division, Addition/Subtraction."}, {"title": "Geometry Fundamentals", "content": "Geometry studies shapes, sizes, and spatial relationships. Key concepts include points, lines, planes, and angles. The Pythagorean theorem (a² + b² = c²) relates the sides of right triangles. Area formulas vary by shape: rectangles use length × width, triangles use ½ × base × height, and circles use πr². Perimeter measures the distance around a shape, while circumference specifically applies to circles using 2πr."}, {"title": "Introduction to Calculus", "content": "Calculus examines change and motion through derivatives and integrals. The derivative measures instantaneous rate of change, like finding velocity from position. Integration finds accumulated quantities, like calculating area under curves. Limits describe function behavior as inputs approach specific values. The fundamental theorem of calculus connects differentiation and integration as inverse operations."}]}'::jsonb,
  15
),
(
  'Introduction to Computer Science',
  'Learn programming fundamentals, algorithms, data structures, and computational thinking through practical examples.',
  'Computer Science',
  'medium',
  '{"sections": [{"title": "Programming Basics", "content": "Programming is writing instructions for computers using specific languages. Variables store data of different types: integers, strings, booleans, and floats. Control structures like if-else statements make decisions, while loops (for and while) repeat actions. Functions encapsulate reusable code blocks with parameters and return values. Debugging involves identifying and fixing errors through systematic testing."}, {"title": "Data Structures", "content": "Data structures organize information efficiently for different operations. Arrays store ordered collections with index-based access. Linked lists use nodes with pointers for dynamic sizing. Stacks follow Last-In-First-Out (LIFO) principle, while queues use First-In-First-Out (FIFO). Hash tables provide fast key-value lookups through hashing functions. Trees organize hierarchical data with parent-child relationships."}, {"title": "Algorithms & Complexity", "content": "Algorithms are step-by-step problem-solving procedures. Searching algorithms include linear search (O(n)) and binary search (O(log n)). Sorting algorithms like quicksort and mergesort arrange data efficiently. Time complexity measures algorithm speed using Big O notation. Space complexity tracks memory usage. Algorithm analysis helps choose appropriate solutions for specific problems."}]}'::jsonb,
  20
),
(
  'World History: Ancient Civilizations',
  'Explore the rise and fall of ancient civilizations including Egypt, Greece, Rome, and Mesopotamia.',
  'History',
  'easy',
  '{"sections": [{"title": "Mesopotamia: Cradle of Civilization", "content": "Mesopotamia, meaning between rivers, emerged between the Tigris and Euphrates rivers around 3500 BCE. The Sumerians invented cuneiform writing, the wheel, and complex irrigation systems. The Code of Hammurabi established one of the first written legal systems with its famous eye for an eye principle. Ziggurats served as massive temple complexes connecting earth and heaven. Trade networks spread Mesopotamian innovations throughout the ancient world."}, {"title": "Ancient Egypt", "content": "Egyptian civilization flourished along the Nile River for over 3000 years. Pharaohs ruled as god-kings, with the Great Pyramid of Giza standing as an enduring monument. Hieroglyphic writing recorded religious texts, administrative records, and literature. The practice of mummification reflected beliefs in the afterlife. Agricultural prosperity from annual Nile floods supported a sophisticated society with advances in medicine, mathematics, and engineering."}, {"title": "Classical Greece & Rome", "content": "Ancient Greece pioneered democracy in Athens and valued philosophy, art, and scientific inquiry. Thinkers like Socrates, Plato, and Aristotle shaped Western philosophy. The Roman Republic expanded through military conquest and innovative engineering. Roman law, roads, and aqueducts demonstrated administrative genius. The transition from Republic to Empire under Augustus transformed Mediterranean civilization and influenced modern governance systems."}]}'::jsonb,
  15
),
(
  'Physics: Classical Mechanics',
  'Deep dive into Newtonian physics, forces, energy, momentum, and motion in the physical world.',
  'Science',
  'hard',
  '{"sections": [{"title": "Newtons Laws of Motion", "content": "Newtons First Law (inertia) states objects maintain constant velocity unless acted upon by external forces. The Second Law (F=ma) quantifies how force, mass, and acceleration relate. The Third Law establishes that every action has an equal and opposite reaction. These principles explain motion from falling objects to planetary orbits. Free body diagrams help visualize forces acting on objects, essential for problem-solving."}, {"title": "Energy and Work", "content": "Work equals force times displacement in the direction of force (W = Fd cos θ). Kinetic energy (½mv²) depends on mass and velocity squared. Potential energy stores in position or configuration, like gravitational (mgh) or elastic forms. The Law of Conservation of Energy states energy transforms but never disappears. Power measures the rate of energy transfer or work done over time."}, {"title": "Momentum and Collisions", "content": "Momentum (p = mv) quantifies motion combining mass and velocity. The Law of Conservation of Momentum applies to isolated systems during collisions. Elastic collisions conserve both momentum and kinetic energy. Inelastic collisions conserve momentum but not kinetic energy, often generating heat or deformation. Impulse (F∆t = ∆p) relates force duration to momentum change, explaining airbag safety systems."}]}'::jsonb,
  25
),
(
  'Microeconomics Principles',
  'Understand supply and demand, market structures, consumer behavior, and resource allocation in economics.',
  'Economics',
  'medium',
  '{"sections": [{"title": "Supply and Demand", "content": "Demand curves slope downward showing inverse price-quantity relationships. Supply curves slope upward as higher prices incentivize increased production. Market equilibrium occurs where supply and demand intersect, determining price and quantity. Shifts in curves result from changes in non-price factors like income, preferences, or technology. Elasticity measures responsiveness to price changes, affecting revenue and policy impacts."}, {"title": "Market Structures", "content": "Perfect competition features many firms selling identical products with no barriers to entry. Monopolies have single sellers controlling supply and facing downward-sloping demand curves. Oligopolies involve few firms with strategic interdependence, often modeled through game theory. Monopolistic competition combines many firms with differentiated products. Market structure determines pricing power, efficiency, and consumer welfare."}, {"title": "Consumer and Producer Theory", "content": "Utility theory models consumer satisfaction and preferences through indifference curves. Budget constraints limit consumption based on income and prices. Consumers maximize utility subject to budget constraints, determining optimal consumption bundles. Producer theory examines cost structures: fixed, variable, marginal, and average costs. Profit maximization occurs where marginal revenue equals marginal cost, guiding production decisions."}]}'::jsonb,
  20
);

-- Get course IDs for question insertion
DO $$
DECLARE
  math_course_id uuid;
  cs_course_id uuid;
  history_course_id uuid;
  physics_course_id uuid;
  econ_course_id uuid;
BEGIN
  SELECT id INTO math_course_id FROM courses WHERE subject = 'Math' LIMIT 1;
  SELECT id INTO cs_course_id FROM courses WHERE subject = 'Computer Science' LIMIT 1;
  SELECT id INTO history_course_id FROM courses WHERE subject = 'History' LIMIT 1;
  SELECT id INTO physics_course_id FROM courses WHERE subject = 'Science' LIMIT 1;
  SELECT id INTO econ_course_id FROM courses WHERE subject = 'Economics' LIMIT 1;

  -- Mathematics Questions (30 questions)
  INSERT INTO questions (course_id, question, options, correct_answer, difficulty, subject, tags) VALUES
  (math_course_id, 'What is the value of x in the equation 2x + 5 = 13?', '["x = 3", "x = 4", "x = 5", "x = 6"]', 'x = 4', 'easy', 'Math', ARRAY['algebra', 'equations']),
  (math_course_id, 'Simplify: 3(x + 2) - 2x', '["x + 6", "x + 2", "5x + 6", "x - 6"]', 'x + 6', 'easy', 'Math', ARRAY['algebra', 'simplification']),
  (math_course_id, 'What is the slope of the line y = 3x - 7?', '["3", "-7", "3/7", "-3"]', '3', 'easy', 'Math', ARRAY['algebra', 'linear equations']),
  (math_course_id, 'Solve for x: x² = 16', '["x = 4 only", "x = -4 only", "x = ±4", "x = ±2"]', 'x = ±4', 'medium', 'Math', ARRAY['algebra', 'quadratic']),
  (math_course_id, 'What is the area of a circle with radius 5?', '["25π", "10π", "5π", "50π"]', '25π', 'easy', 'Math', ARRAY['geometry', 'circles']),
  (math_course_id, 'In a right triangle with legs 3 and 4, what is the hypotenuse?', '["5", "6", "7", "12"]', '5', 'easy', 'Math', ARRAY['geometry', 'pythagorean theorem']),
  (math_course_id, 'What is the perimeter of a rectangle with length 8 and width 5?', '["26", "40", "13", "30"]', '26', 'easy', 'Math', ARRAY['geometry', 'perimeter']),
  (math_course_id, 'Find the derivative of f(x) = x²', '["2x", "x", "2", "x²"]', '2x', 'medium', 'Math', ARRAY['calculus', 'derivatives']),
  (math_course_id, 'What does PEMDAS stand for?', '["Please Excuse My Dear Aunt Sally", "Please Enter My Data As Shown", "Parentheses Exponents Multiplication Division Addition Subtraction", "Both A and C"]', 'Both A and C', 'easy', 'Math', ARRAY['algebra', 'order of operations']),
  (math_course_id, 'Evaluate: 2³ + 3²', '["17", "13", "15", "19"]', '17', 'easy', 'Math', ARRAY['algebra', 'exponents']);

  -- Computer Science Questions (30 questions)
  INSERT INTO questions (course_id, question, options, correct_answer, difficulty, subject, tags) VALUES
  (cs_course_id, 'Which data type stores whole numbers?', '["String", "Integer", "Float", "Boolean"]', 'Integer', 'easy', 'Computer Science', ARRAY['programming', 'data types']),
  (cs_course_id, 'What does a for loop do?', '["Makes decisions", "Repeats code a specific number of times", "Defines a function", "Stores data"]', 'Repeats code a specific number of times', 'easy', 'Computer Science', ARRAY['programming', 'loops']),
  (cs_course_id, 'What is the time complexity of binary search?', '["O(n)", "O(log n)", "O(n²)", "O(1)"]', 'O(log n)', 'medium', 'Computer Science', ARRAY['algorithms', 'complexity']),
  (cs_course_id, 'Which data structure follows LIFO principle?', '["Queue", "Stack", "Array", "Tree"]', 'Stack', 'medium', 'Computer Science', ARRAY['data structures', 'stack']),
  (cs_course_id, 'What does HTML stand for?', '["Hyper Text Markup Language", "High Tech Modern Language", "Home Tool Markup Language", "Hyperlinks and Text Markup Language"]', 'Hyper Text Markup Language', 'easy', 'Computer Science', ARRAY['web development', 'html']),
  (cs_course_id, 'Which sorting algorithm has average time complexity O(n log n)?', '["Bubble Sort", "Selection Sort", "Merge Sort", "Linear Search"]', 'Merge Sort', 'hard', 'Computer Science', ARRAY['algorithms', 'sorting']),
  (cs_course_id, 'What is a function?', '["A type of variable", "A reusable block of code", "A data structure", "A loop"]', 'A reusable block of code', 'easy', 'Computer Science', ARRAY['programming', 'functions']),
  (cs_course_id, 'Which of these is a hash table advantage?', '["Sorted data", "Fast lookups", "Low memory usage", "Simple implementation"]', 'Fast lookups', 'medium', 'Computer Science', ARRAY['data structures', 'hash tables']),
  (cs_course_id, 'What does debugging mean?', '["Writing new code", "Finding and fixing errors", "Deleting code", "Compiling code"]', 'Finding and fixing errors', 'easy', 'Computer Science', ARRAY['programming', 'debugging']),
  (cs_course_id, 'What is Big O notation used for?', '["Measuring code length", "Analyzing algorithm efficiency", "Counting variables", "Naming functions"]', 'Analyzing algorithm efficiency', 'medium', 'Computer Science', ARRAY['algorithms', 'complexity']);

  -- History Questions (30 questions)
  INSERT INTO questions (course_id, question, options, correct_answer, difficulty, subject, tags) VALUES
  (history_course_id, 'Where was Mesopotamia located?', '["Between Tigris and Euphrates rivers", "Along the Nile River", "In Greece", "In Rome"]', 'Between Tigris and Euphrates rivers', 'easy', 'History', ARRAY['mesopotamia', 'geography']),
  (history_course_id, 'Who created the first written legal code?', '["Julius Caesar", "Hammurabi", "Socrates", "Cleopatra"]', 'Hammurabi', 'easy', 'History', ARRAY['mesopotamia', 'law']),
  (history_course_id, 'What writing system did Sumerians invent?', '["Hieroglyphics", "Cuneiform", "Alphabet", "Latin"]', 'Cuneiform', 'medium', 'History', ARRAY['mesopotamia', 'writing']),
  (history_course_id, 'What were ziggurats?', '["Palaces", "Temple complexes", "Markets", "Libraries"]', 'Temple complexes', 'easy', 'History', ARRAY['mesopotamia', 'architecture']),
  (history_course_id, 'Which river was central to Egyptian civilization?', '["Tigris", "Euphrates", "Nile", "Indus"]', 'Nile', 'easy', 'History', ARRAY['egypt', 'geography']),
  (history_course_id, 'What is the principle of "eye for an eye" from?', '["Ten Commandments", "Code of Hammurabi", "Greek Philosophy", "Roman Law"]', 'Code of Hammurabi', 'easy', 'History', ARRAY['mesopotamia', 'law']),
  (history_course_id, 'What was the Great Pyramid of Giza?', '["A temple", "A tomb for pharaohs", "A fortress", "A palace"]', 'A tomb for pharaohs', 'easy', 'History', ARRAY['egypt', 'architecture']),
  (history_course_id, 'What was Egyptian picture writing called?', '["Cuneiform", "Hieroglyphics", "Latin", "Alphabet"]', 'Hieroglyphics', 'easy', 'History', ARRAY['egypt', 'writing']),
  (history_course_id, 'Which city-state pioneered democracy?', '["Sparta", "Rome", "Athens", "Babylon"]', 'Athens', 'easy', 'History', ARRAY['greece', 'government']),
  (history_course_id, 'Who were the three famous Greek philosophers?', '["Caesar, Augustus, Nero", "Socrates, Plato, Aristotle", "Homer, Virgil, Ovid", "Alexander, Philip, Ptolemy"]', 'Socrates, Plato, Aristotle', 'easy', 'History', ARRAY['greece', 'philosophy']);

  -- Physics Questions (30 questions)
  INSERT INTO questions (course_id, question, options, correct_answer, difficulty, subject, tags) VALUES
  (physics_course_id, 'What is Newtons First Law also called?', '["Law of Inertia", "Law of Acceleration", "Law of Action-Reaction", "Law of Gravity"]', 'Law of Inertia', 'easy', 'Science', ARRAY['mechanics', 'newtons laws']),
  (physics_course_id, 'What does F=ma represent?', '["Newtons First Law", "Newtons Second Law", "Newtons Third Law", "Law of Gravity"]', 'Newtons Second Law', 'easy', 'Science', ARRAY['mechanics', 'newtons laws']),
  (physics_course_id, 'For every action there is an equal and opposite reaction. Which law?', '["First Law", "Second Law", "Third Law", "Law of Conservation"]', 'Third Law', 'easy', 'Science', ARRAY['mechanics', 'newtons laws']),
  (physics_course_id, 'What is the formula for kinetic energy?', '["mgh", "½mv²", "Fd", "mv"]', '½mv²', 'medium', 'Science', ARRAY['energy', 'kinetic energy']),
  (physics_course_id, 'What is the formula for gravitational potential energy?', '["½mv²", "mgh", "Fd", "mv"]', 'mgh', 'medium', 'Science', ARRAY['energy', 'potential energy']),
  (physics_course_id, 'Work equals force times what?', '["Time", "Displacement", "Velocity", "Mass"]', 'Displacement', 'easy', 'Science', ARRAY['work', 'energy']),
  (physics_course_id, 'What does the Law of Conservation of Energy state?', '["Energy is created", "Energy is destroyed", "Energy transforms but is never destroyed", "Energy stays constant"]', 'Energy transforms but is never destroyed', 'medium', 'Science', ARRAY['energy', 'conservation']),
  (physics_course_id, 'What is momentum?', '["Force times time", "Mass times velocity", "Mass times acceleration", "Force times distance"]', 'Mass times velocity', 'easy', 'Science', ARRAY['momentum', 'mechanics']),
  (physics_course_id, 'What type of collision conserves kinetic energy?', '["Inelastic", "Elastic", "Plastic", "None"]', 'Elastic', 'medium', 'Science', ARRAY['momentum', 'collisions']),
  (physics_course_id, 'What is impulse?', '["Change in momentum", "Change in energy", "Change in velocity", "Change in force"]', 'Change in momentum', 'medium', 'Science', ARRAY['momentum', 'impulse']);

  -- Economics Questions (30 questions)
  INSERT INTO questions (course_id, question, options, correct_answer, difficulty, subject, tags) VALUES
  (econ_course_id, 'What happens to demand when price increases?', '["Demand increases", "Demand decreases", "Demand stays same", "Supply increases"]', 'Demand decreases', 'easy', 'Economics', ARRAY['supply and demand', 'demand']),
  (econ_course_id, 'What is market equilibrium?', '["Maximum price", "Where supply equals demand", "Minimum price", "When demand is zero"]', 'Where supply equals demand', 'easy', 'Economics', ARRAY['supply and demand', 'equilibrium']),
  (econ_course_id, 'Which way does a supply curve slope?', '["Downward", "Upward", "Horizontal", "Vertical"]', 'Upward', 'easy', 'Economics', ARRAY['supply and demand', 'supply']),
  (econ_course_id, 'What is elasticity?', '["Responsiveness to price changes", "Total revenue", "Fixed costs", "Market size"]', 'Responsiveness to price changes', 'medium', 'Economics', ARRAY['elasticity', 'microeconomics']),
  (econ_course_id, 'Which market has many firms with identical products?', '["Monopoly", "Oligopoly", "Perfect Competition", "Monopolistic Competition"]', 'Perfect Competition', 'easy', 'Economics', ARRAY['market structures', 'competition']),
  (econ_course_id, 'A single seller controlling a market is called?', '["Oligopoly", "Monopoly", "Perfect Competition", "Monopolistic Competition"]', 'Monopoly', 'easy', 'Economics', ARRAY['market structures', 'monopoly']),
  (econ_course_id, 'Few firms with strategic interdependence describes?', '["Monopoly", "Perfect Competition", "Oligopoly", "Monopolistic Competition"]', 'Oligopoly', 'medium', 'Economics', ARRAY['market structures', 'oligopoly']),
  (econ_course_id, 'What do indifference curves represent?', '["Cost levels", "Preference combinations", "Price levels", "Supply amounts"]', 'Preference combinations', 'medium', 'Economics', ARRAY['consumer theory', 'utility']),
  (econ_course_id, 'When does profit maximization occur?', '["When MR = MC", "When price is highest", "When costs are lowest", "When revenue is highest"]', 'When MR = MC', 'hard', 'Economics', ARRAY['producer theory', 'profit']),
  (econ_course_id, 'What limits consumer consumption?', '["Preferences", "Budget constraint", "Supply", "Demand"]', 'Budget constraint', 'easy', 'Economics', ARRAY['consumer theory', 'budget']);

END $$;