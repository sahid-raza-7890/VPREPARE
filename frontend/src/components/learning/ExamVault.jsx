import React from 'react';
import { Printer, ShieldAlert, FileText, Download } from 'lucide-react';
import { Card, CardHeader, CardTitle, CardContent } from '../ui/Card';
import { Button } from '../ui/Button';

/**
 * ExamVault Component
 * A high-density, print-optimized view for the V-8 Exam Kit layer.
 * Strictly designed for cramming and physical cheat sheets.
 */
const ExamVault = ({ courseData = [] }) => {
  return (
    <div className="min-h-screen bg-background p-4 md:p-8 print:p-0 print:bg-white print:text-black">
      {/* Header Section - Hidden during print if needed, but here we keep a simple title */}
      <div className="max-w-4xl mx-auto mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 print:mb-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-primary/10 rounded-lg print:hidden">
            <ShieldAlert className="w-6 h-6 text-primary" />
          </div>
          <div>
            <h1 className="text-3xl font-black tracking-tight print:text-xl">The Exam Vault</h1>
            <p className="text-muted-foreground text-sm print:hidden">
              Your high-density AI-generated cheat sheets for maximum retention.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 print:hidden">
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => window.print()}
            className="font-bold border-2"
          >
            <Printer className="w-4 h-4 mr-2" />
            Print Cheat Sheet
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto mb-8 h-px bg-border print:hidden" />

      {/* Main Content Grid */}
      <div className="max-w-4xl mx-auto grid grid-cols-1 gap-6 print:gap-4">
        {courseData.map((unit, index) => {
          const examKit = unit.layer_5_exam_kit;
          
          if (!examKit) return null;

          return (
            <Card 
              key={index} 
              className="border-2 border-border print:border-black print:shadow-none print:break-inside-avoid overflow-hidden"
            >
              <CardHeader className="bg-muted/30 py-3 px-6 border-b print:bg-gray-100 print:py-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg font-bold flex items-center gap-2 print:text-sm">
                    <FileText className="w-4 h-4 text-primary print:hidden" />
                    Unit {index + 1}: {unit.title}
                  </CardTitle>
                  <span className="text-[10px] font-black uppercase tracking-widest text-muted-foreground print:text-[8px]">
                    VPREPARE V-8 ENGINE
                  </span>
                </div>
              </CardHeader>
              <CardContent className="p-6 space-y-4 print:p-4 print:space-y-2">
                {/* Likely Question */}
                <div className="space-y-1">
                  <h4 className="text-xs font-black text-primary uppercase tracking-wider print:text-black print:text-[10px]">
                    Probable Exam Question
                  </h4>
                  <p className="text-lg font-bold leading-tight print:text-sm">
                    {examKit.likely_question}
                  </p>
                </div>

                {/* Perfect Answer Bullets */}
                <div className="space-y-2">
                  <h4 className="text-xs font-black text-muted-foreground uppercase tracking-wider print:text-black print:text-[10px]">
                    The Perfect Response
                  </h4>
                  <ul className="list-disc pl-5 space-y-1 text-sm leading-relaxed print:text-xs print:space-y-0">
                    {examKit.perfect_answer_bullets.map((bullet, bIndex) => (
                      <li key={bIndex} className="pl-1">
                        {bullet}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Footer Meta for print identity */}
                <div className="hidden print:block pt-2 mt-2 border-t border-dotted border-black/20 text-[8px] italic text-gray-500">
                  Strictly for educational use. Generated via VPREPARE Platform.
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Footer Info - Print Only */}
      <footer className="mt-12 text-center text-xs text-muted-foreground print:block print:mt-4 print:text-gray-400">
        <p>© 2026 VPREPARE Platform. All rights reserved.</p>
      </footer>

      {/* Global CSS for Print Breaks */}
      <style jsx global>{`
        @media print {
          body {
            background: white !important;
          }
          @page {
            margin: 1cm;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

export default ExamVault;
