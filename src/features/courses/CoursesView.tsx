import React from 'react';
import { CoursesView as CoursesSection } from '../../views/CoursesView';

interface LegacyCoursesViewProps {
  courseView?: unknown;
  setCourseView?: unknown;
  setActiveTab?: unknown;
  setIsMobileMenuOpen?: unknown;
}

export const CoursesView: React.FC<LegacyCoursesViewProps> = () => <CoursesSection />;
