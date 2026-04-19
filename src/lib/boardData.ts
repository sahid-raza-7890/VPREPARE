/**
 * Pan-India Education Board Data for Intermediate (Class 11 & 12)
 * Each board has locale-specific terminology for year labels.
 */

export interface BoardInfo {
  id: string;
  name: string;
  shortName: string;
  state: string;
  type: 'national' | 'state';
  terminology: {
    class11: string;
    class12: string;
  };
}

export interface StreamInfo {
  id: string;
  name: string;
  icon: string;
  color: string;
  description: string;
  subjects: string[];
}

export const EDUCATION_BOARDS: BoardInfo[] = [
  // ── NATIONAL BOARDS ──
  { id: 'cbse', name: 'Central Board of Secondary Education', shortName: 'CBSE', state: 'National', type: 'national', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'icse', name: 'Indian Certificate of Secondary Education', shortName: 'ICSE / ISC', state: 'National', type: 'national', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'nios', name: 'National Institute of Open Schooling', shortName: 'NIOS', state: 'National', type: 'national', terminology: { class11: 'Class 11', class12: 'Class 12' } },

  // ── STATE BOARDS ──
  { id: 'tsbie', name: 'Telangana State Board', shortName: 'TSBIE', state: 'Telangana', type: 'state', terminology: { class11: '1st Year Inter', class12: '2nd Year Inter' } },
  { id: 'bieap', name: 'Board of Intermediate Education AP', shortName: 'BIEAP', state: 'Andhra Pradesh', type: 'state', terminology: { class11: '1st Year Inter', class12: '2nd Year Inter' } },
  { id: 'puc', name: 'Pre-University Board Karnataka', shortName: 'PUC', state: 'Karnataka', type: 'state', terminology: { class11: '1st PUC', class12: '2nd PUC' } },
  { id: 'hsc-mh', name: 'Maharashtra State Board', shortName: 'HSC', state: 'Maharashtra', type: 'state', terminology: { class11: 'FYJC (11th)', class12: 'SYJC (12th)' } },
  { id: 'wbchse', name: 'West Bengal Council of Higher Secondary Education', shortName: 'WBCHSE', state: 'West Bengal', type: 'state', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'bseb', name: 'Bihar School Examination Board', shortName: 'BSEB', state: 'Bihar', type: 'state', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'upmsp', name: 'Uttar Pradesh Board', shortName: 'UPMSP', state: 'Uttar Pradesh', type: 'state', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'rbse', name: 'Rajasthan Board of Secondary Education', shortName: 'RBSE', state: 'Rajasthan', type: 'state', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'cgbse', name: 'Chhattisgarh Board', shortName: 'CGBSE', state: 'Chhattisgarh', type: 'state', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'gseb', name: 'Gujarat Secondary Education Board', shortName: 'GSEB', state: 'Gujarat', type: 'state', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'kbpe', name: 'Kerala Board of Public Examinations', shortName: 'KBPE', state: 'Kerala', type: 'state', terminology: { class11: 'Plus One', class12: 'Plus Two' } },
  { id: 'tn-hsc', name: 'Tamil Nadu Higher Secondary', shortName: 'TN HSC', state: 'Tamil Nadu', type: 'state', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'pseb', name: 'Punjab School Education Board', shortName: 'PSEB', state: 'Punjab', type: 'state', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'hbse', name: 'Haryana Board', shortName: 'HBSE', state: 'Haryana', type: 'state', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'jac', name: 'Jharkhand Academic Council', shortName: 'JAC', state: 'Jharkhand', type: 'state', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'oce', name: 'Odisha Council of Higher Secondary', shortName: 'CHSE', state: 'Odisha', type: 'state', terminology: { class11: 'Plus One', class12: 'Plus Two' } },
  { id: 'mbose', name: 'Meghalaya Board', shortName: 'MBOSE', state: 'Meghalaya', type: 'state', terminology: { class11: 'Class 11', class12: 'Class 12' } },
  { id: 'ahsec', name: 'Assam Higher Secondary Education Council', shortName: 'AHSEC', state: 'Assam', type: 'state', terminology: { class11: 'HS 1st Year', class12: 'HS 2nd Year' } },
  { id: 'gbshse', name: 'Goa Board', shortName: 'GBSHSE', state: 'Goa', type: 'state', terminology: { class11: 'HSSC I', class12: 'HSSC II' } },
];

export const STREAMS: StreamInfo[] = [
  {
    id: 'science',
    name: 'Science',
    icon: '🔬',
    color: '#3b82f6',
    description: 'Focused on Engineering or Medical',
    subjects: ['Physics', 'Chemistry', 'Mathematics', 'Biology', 'Computer Science', 'English'],
  },
  {
    id: 'commerce',
    name: 'Commerce',
    icon: '💼',
    color: '#f59e0b',
    description: 'Focused on Finance or Business',
    subjects: ['Accountancy', 'Economics', 'Business Studies', 'Mathematics', 'English', 'Informatics Practices'],
  },
  {
    id: 'arts',
    name: 'Arts / Humanities',
    icon: '📜',
    color: '#a855f7',
    description: 'Focused on Social Sciences',
    subjects: ['History', 'Political Science', 'Geography', 'Sociology', 'Psychology', 'English'],
  },
];

/**
 * Get the localized year label for a specific board.
 * Example: getBoardYearLabel('puc', 1) => '1st PUC'
 */
export function getBoardYearLabel(boardId: string, year: 1 | 2): string {
  const board = EDUCATION_BOARDS.find(b => b.id === boardId);
  if (!board) return year === 1 ? 'Class 11' : 'Class 12';
  return year === 1 ? board.terminology.class11 : board.terminology.class12;
}
