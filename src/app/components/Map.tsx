import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'react-router';
import { useGameStore } from '../store';
import { QUESTS, Track, Quest, Term, getResourcesForQuest } from '../data';
import { motion, AnimatePresence } from 'motion/react';
import { Drawer } from 'vaul';
import { CheckCircle2, Star, GripVertical, Calendar, ListPlus, GitBranch, ArrowRight, BookOpen, Info, ExternalLink, Lock, Search, ChevronDown, ChevronUp, Download, List, GitFork, MessageSquare, Send } from 'lucide-react';
import * as Progress from '@radix-ui/react-progress';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import { TouchBackend } from 'react-dnd-touch-backend';

import { ImageWithFallback } from './figma/ImageWithFallback';

const ItemTypes = {
  QUEST: 'quest',
};

export function MapView() {
  const [activeTrack, setActiveTrack] = useState<Track | 'all'>('all');
  const [bankOpen, setBankOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [tutorialOpen, setTutorialOpen] = useState(true);
  const [viewMode, setViewMode] = useState<'tree' | 'list'>('tree');
  const { xp, role, toggleQuest } = useGameStore();
  const isAdvisor = role === 'advisor';

  const [searchParams] = useSearchParams();
  const highlightQuest = searchParams.get('quest') || undefined;

  const customQuests = useGameStore(s => s.customQuests) || [];
  const contentOverrides = useGameStore(s => s.contentOverrides);
  const allQuests = [...QUESTS, ...(customQuests || [])].map(q => ({...q, ...((contentOverrides || {})[q.id] || {})}));
  const customPlacements = useGameStore(s => s.customPlacements) || {};
  const lockedPlacements = useGameStore(s => s.lockedPlacements) || {};
  const completedQuests = useGameStore(s => s.completedQuests) || [];
  const totalXP = allQuests.reduce((acc, q) => acc + q.xp, 0);
  const progressPercent = Math.min(100, Math.round((xp / totalXP) * 100)) || 0;

  return (
    <DndProvider backend={typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches ? TouchBackend : HTML5Backend}>
      <div className="flex-1 flex overflow-hidden print:overflow-visible bg-app-bg relative print:block">
        
        {/* Main Map Area */}
        <div className="flex-1 overflow-y-auto print:overflow-visible relative pb-24 sm:pb-8 print:pb-0 flex flex-col items-center print:block">
          
          {/* Advisor Banner */}
          {isAdvisor && (
            <div className="w-full bg-red-500 text-white text-xs font-bold text-center py-2 flex items-center justify-center gap-2">
              <Lock size={14} /> ADVISOR MODE: Viewing student's trail. Lock electives to prevent student changes.
            </div>
          )}

          {role === 'peer-mentor' && (
            <div className="w-full bg-blue-500 text-white text-xs font-bold text-center py-2 flex items-center justify-center gap-2">
              <Info size={14} /> PEER MENTOR MODE: Viewing student's trail. View only, but you can leave comments below.
            </div>
          )}
          {/* Top Header / Stats */}
          <div className="sticky top-0 z-30 bg-card-surface/90 backdrop-blur-md border-b border-desktop-bg p-4 w-full">
            <div className="flex items-center justify-between mb-3 max-w-4xl mx-auto">
              <div>
                <h2 className="text-xl font-bold text-primary-text">Quest Trail</h2>
                <p className="text-xs text-secondary-text font-medium">{xp} XP • {progressPercent}% Completed</p>
              </div>
              <div className="flex items-center gap-3 print:hidden">
                <div className="hidden sm:flex bg-desktop-bg rounded-lg p-1 border border-progress-track">
                  <button onClick={() => setViewMode('tree')} className={`p-1.5 rounded-md transition-colors ${viewMode === 'tree' ? 'bg-card-surface shadow-sm text-rit-orange' : 'text-muted-text hover:text-secondary-text'}`} title="Tree View">
                    <GitFork size={16} />
                  </button>
                  <button onClick={() => setViewMode('list')} className={`p-1.5 rounded-md transition-colors ${viewMode === 'list' ? 'bg-card-surface shadow-sm text-rit-orange' : 'text-muted-text hover:text-secondary-text'}`} title="List View">
                    <List size={16} />
                  </button>
                </div>
                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-2 bg-desktop-bg text-primary-text px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm border border-progress-track hover:bg-progress-track transition-colors"
                >
                  <Download size={16} />
                  <span className="hidden sm:inline">Export PDF</span>
                </button>
                <button
                  onClick={() => setBankOpen(!bankOpen)}
                  className="sm:hidden flex items-center gap-2 bg-rit-orange text-white px-3 py-1.5 rounded-lg text-sm font-bold shadow-sm"
                >
                  <ListPlus size={16} />
                  Bank
                </button>
              </div>
            </div>
            <div className="max-w-4xl mx-auto">
              <Progress.Root className="relative overflow-hidden bg-progress-track rounded-full w-full h-2">
                <Progress.Indicator 
                  className="bg-rit-orange w-full h-full transition-transform duration-500 ease-out" 
                  style={{ transform: `translateX(-${100 - progressPercent}%)` }} 
                />
              </Progress.Root>
            </div>
            
            
          </div>

          {/* The Chronological Trail */}
          <div className="p-4 w-full max-w-4xl flex flex-col items-center relative mt-4">
            {viewMode === 'list' && (
              <div className="w-full bg-card-surface rounded-2xl border-2 border-desktop-bg shadow-sm p-4 sm:p-8 mt-4 print:border-none print:shadow-none print:p-0">
                <h1 className="text-2xl font-extrabold mb-8 text-primary-text print:block hidden">Tiger Trail - 5 Year Quest Plan</h1>
                {[1, 2, 3, 4, 5].map(year => (
                  <div key={year} className="mb-8">
                    <h2 className="text-lg font-bold border-b-2 border-progress-track pb-2 mb-4 flex items-center gap-2">
                      <Calendar size={18} className="text-rit-orange" /> Year {year}
                    </h2>
                    {['fall', 'spring', 'summer'].map(term => {
                      const termQ = allQuests.filter(q => {
                        const custom = customPlacements[q.id];
                        const placement = lockedPlacements[q.id] || (custom === 'bank' ? 'bank' : custom) || (q.startsInBank ? 'bank' : { year: q.year, term: q.term });
                        if (placement === 'bank') return false;
                        return placement.year === year && placement.term === term;
                      });
                      
                      const displayQuests = termQ.filter(q => {
                         if (activeTrack !== 'all' && q.track !== activeTrack) return false;
                         const title = contentOverrides[q.id]?.title || q.title;
                         if (searchQuery && !title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
                         return true;
                      });

                      if (displayQuests.length === 0) return null;

                      return (
                        <div key={term} className="mb-6 pl-4">
                          <h3 className="text-sm font-extrabold text-muted-text uppercase tracking-wider mb-3">{term}</h3>
                          <div className="space-y-2">
                            {displayQuests.map(q => {
                              const isCompleted = completedQuests.includes(q.id);
                              const isLocked = !!lockedPlacements[q.id];
                              const title = contentOverrides[q.id]?.title || q.title;
                              return (
                                <button 
                                  key={q.id} 
                                  onClick={() => toggleQuest(q.id)}
                                  className={`w-full flex items-center text-left gap-3 p-3 rounded-xl border break-inside-avoid hover:border-rit-orange/50 transition-colors group cursor-pointer ${
                                    q.track === 'academic' ? 'bg-track-academic/10 border-track-academic/20' :
                                    q.track === 'career' ? 'bg-track-career/10 border-track-career/20' :
                                    q.track === 'out-of-classroom' ? 'bg-track-out/10 border-track-out/20' :
                                    'bg-desktop-bg border-progress-track'
                                  }`}
                                >
                                  <div className="shrink-0 group-hover:scale-110 transition-transform">
                                    {isCompleted ? <CheckCircle2 size={18} className="text-rit-orange" /> : <div className="w-4 h-4 rounded-full border-2 border-muted-text group-hover:border-rit-orange/50" />}
                                  </div>
                                  <div className="flex-1">
                                    <h4 className={`text-sm font-bold transition-colors ${isCompleted ? 'text-secondary-text line-through' : 'text-primary-text group-hover:text-rit-orange'}`}>{title}</h4>
                                  </div>
                                  <div className="flex items-center gap-2 shrink-0">
                                    {q.required && <span className="text-[10px] font-bold bg-track-leadership/10 text-track-leadership px-1.5 py-0.5 rounded-sm print:border print:border-track-leadership">REQ</span>}
                                    {isLocked && <span className="text-[10px] font-bold bg-red-500/10 text-red-500 px-1.5 py-0.5 rounded-sm flex items-center gap-0.5"><Lock size={10} /> LOCKED</span>}
                                    <span className="text-[10px] font-bold bg-gold/10 text-gold px-1.5 py-0.5 rounded-sm flex items-center gap-0.5 print:border print:border-gold">
                                      <Star size={10} /> {q.xp}
                                    </span>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
            
            {viewMode === 'tree' && (
              <>
            
            {/* First Year Tutorial Banner */}
            {xp === 0 && (
              <motion.div 
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                className="print:hidden w-full max-w-2xl bg-rit-orange/10 border-2 border-rit-orange/30 rounded-2xl mb-8 text-left shadow-sm relative overflow-hidden flex flex-col"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-rit-orange/20 rounded-full blur-2xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
                
                <button 
                  onClick={() => setTutorialOpen(!tutorialOpen)}
                  className="w-full p-4 flex items-center justify-between relative z-10 hover:bg-rit-orange/5 transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-rit-orange text-white p-2 rounded-lg shadow-sm shrink-0">
                      <Info size={20} />
                    </div>
                    <h3 className="text-base font-extrabold text-primary-text">Welcome, First-Year!</h3>
                  </div>
                  <div className="text-rit-orange">
                    {tutorialOpen ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                  </div>
                </button>

                <AnimatePresence>
                  {tutorialOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-6 relative z-10 pt-2 sm:pl-[68px]">
                        <p className="text-sm text-secondary-text leading-relaxed mb-4">
                          This map is your ultimate 5-year guideline for the MCET major. Here is how to navigate your journey:
                        </p>
                        <ul className="text-sm text-secondary-text space-y-3 list-disc pl-4 font-medium marker:text-rit-orange">
                          <li><strong className="text-primary-text font-extrabold">The Main Trunk:</strong> The thick center line contains your core required courses. You must complete these to progress!</li>
                          <li><strong className="text-primary-text font-extrabold">Side Branches:</strong> Electives and optional quests branch off to the sides.</li>
                          <li><strong className="text-primary-text font-extrabold">Quest Bank:</strong> Open the Bank (top right) to drag and drop optional experiences onto empty branch sockets.</li>
                          <li><strong className="text-primary-text font-extrabold">Resources:</strong> Click any quest to reveal campus resources (like the Academic Success Center) tailored specifically to that topic!</li>
                        </ul>
                        <div className="mt-6 text-xs font-bold text-rit-orange uppercase tracking-wider">
                          Click a quest below to begin your adventure!
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}

            {[1, 2, 3, 4, 5].map((year) => (
              <YearSection
                key={year}
                year={year}
                activeTrack={activeTrack}
                searchQuery={searchQuery}
                highlightQuest={highlightQuest}
              />
            ))}
            
            <div className="mt-12 flex flex-col items-center justify-center opacity-50 relative z-10">
              <div className="w-16 h-16 rounded-full bg-desktop-bg flex items-center justify-center mb-4 border-4 border-app-bg">
                <Star className="text-muted-text" size={32} />
              </div>
              <p className="font-bold text-muted-text">Tiger Grad</p>
            </div>
              </>
            )}
          </div>
        </div>

        {/* Desktop Sidebar Bank */}
        <div className={`print:hidden hidden sm:flex flex-col bg-card-surface border-l border-desktop-bg transition-all duration-300 z-20 shadow-[-4px_0_15px_rgba(0,0,0,0.03)]
          ${bankOpen ? 'w-80' : 'w-16'}
        `}>
          <div className="p-4 border-b border-desktop-bg flex items-center justify-between">
            {bankOpen ? (
              <h3 className="font-bold text-primary-text flex items-center gap-2">
                <ListPlus size={18} className="text-rit-orange" /> Quest Bank
              </h3>
            ) : (
              <button onClick={() => setBankOpen(true)} className="mx-auto text-muted-text hover:text-rit-orange transition-colors p-2">
                <ListPlus size={24} />
              </button>
            )}
            {bankOpen && (
              <button onClick={() => setBankOpen(false)} className="text-muted-text hover:text-secondary-text bg-desktop-bg p-1 rounded-md">
                <ArrowRight size={16} />
              </button>
            )}
          </div>
          
          {bankOpen && (
            <div className="flex-1 overflow-y-auto p-4 bg-app-bg/50">
              <p className="text-xs text-secondary-text mb-4 font-medium leading-relaxed">
                Drag optional and elective quests from here onto your path to customize your 5-year plan.
              </p>
              
              <div className="flex gap-2 bg-desktop-bg p-1 rounded-lg overflow-x-auto mb-4">
                {(['all', 'academic', 'career', 'out-of-classroom'] as const).map(t => (
                  <button
                    key={t}
                    onClick={() => setActiveTrack(t)}
                    className={`px-2 py-1 rounded-md text-[10px] font-bold whitespace-nowrap transition-colors ${activeTrack === t ? 'bg-card-surface shadow-sm text-rit-orange' : 'text-muted-text hover:text-secondary-text'}`}
                  >
                    {t === 'all' ? 'All' : t.charAt(0).toUpperCase() + t.slice(1).replace('-', ' ')}
                  </button>
                ))}
              </div>

              <div className="relative mb-4">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-text" />
                  <input 
                    type="text" 
                    placeholder="Search bank..." 
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full bg-card-surface border border-progress-track rounded-lg pl-8 pr-3 py-1.5 text-xs text-primary-text focus:outline-none focus:border-rit-orange transition-colors"
                  />
                </div>
                <QuestBank activeTrack={activeTrack} searchQuery={searchQuery} />
            </div>
          )}
        </div>

        {/* Mobile Drawer Bank */}
        <div className="print:hidden">
        <Drawer.Root open={bankOpen && window.innerWidth < 640} onOpenChange={(open) => {
          if (window.innerWidth < 640) setBankOpen(open);
        }}>
          <Drawer.Portal>
            <Drawer.Overlay className="fixed inset-0 bg-black/40 z-50 backdrop-blur-sm sm:hidden" />
            <Drawer.Content className="bg-app-bg flex flex-col rounded-t-[32px] h-[80vh] fixed bottom-0 left-0 right-0 z-50 sm:hidden">
              <div className="p-4 bg-card-surface rounded-t-[32px] border-b border-desktop-bg">
                <div className="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-progress-track mb-4" />
                <div className="flex items-center justify-between">
                  <Drawer.Title className="font-bold text-primary-text flex items-center gap-2 text-lg">
                    <ListPlus size={20} className="text-rit-orange" /> Quest Bank
                  </Drawer.Title>
                  <Drawer.Description className="sr-only">
                    Drag optional quests to your path
                  </Drawer.Description>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-4">
                <div className="flex gap-2 bg-desktop-bg p-1 rounded-lg overflow-x-auto mb-4">
                  {(['all', 'academic', 'career', 'out-of-classroom'] as const).map(t => (
                    <button
                      key={t}
                      onClick={() => setActiveTrack(t)}
                      className={`px-3 py-1.5 rounded-md text-xs font-bold whitespace-nowrap transition-colors ${activeTrack === t ? 'bg-card-surface shadow-sm text-rit-orange' : 'text-muted-text hover:text-secondary-text'}`}
                    >
                      {t === 'all' ? 'All Tracks' : t.charAt(0).toUpperCase() + t.slice(1).replace('-', ' ')}
                    </button>
                  ))}
                </div>
                <QuestBank activeTrack={activeTrack} searchQuery={searchQuery} />
              </div>
            </Drawer.Content>
          </Drawer.Portal>
        </Drawer.Root>
        </div>

      </div>
    </DndProvider>
  );
}

function QuestBank({ activeTrack, searchQuery }: { activeTrack: Track | 'all', searchQuery: string }) {
  const contentOverrides = useGameStore(s => s.contentOverrides) || {};
  const customPlacements = useGameStore(s => s.customPlacements) || {};
  const lockedPlacements = useGameStore(s => s.lockedPlacements) || {};

  const getQuestPlacement = (quest: Quest) => {
    const locked = lockedPlacements[quest.id];
    if (locked) return locked;
    const custom = customPlacements[quest.id];
    if (lockedPlacements[quest.id]) return lockedPlacements[quest.id];
    if (custom === 'bank') return 'bank';
    if (custom) return custom;
    if (quest.startsInBank) return 'bank';
    return { year: quest.year, term: quest.term };
  };

  const customQuests = useGameStore(s => s.customQuests) || [];
  const allQuests = [...QUESTS, ...(customQuests || [])].map(q => ({...q, ...((contentOverrides || {})[q.id] || {})}));
  const bankQuests = allQuests.filter(q => {
    const placement = getQuestPlacement(q);
    if (placement !== 'bank') return false;
    if (activeTrack !== 'all' && q.track !== activeTrack) return false;
    const title = (contentOverrides || {})[q.id]?.title || q.title;
    if (searchQuery && !title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const [{ isOver }, drop] = useDrop(() => ({
    accept: ItemTypes.QUEST,
    drop: (item: { id: string }) => {
      useGameStore.getState().moveToBank(item.id);
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver(),
    }),
  }));

  return (
    <div ref={drop as any} className={`space-y-3 min-h-[200px] p-2 rounded-xl transition-colors ${isOver ? 'bg-rit-orange/10 border-2 border-dashed border-rit-orange/50' : ''}`}>
      <AnimatePresence>
        {bankQuests.map((quest) => (
          <motion.div
            key={quest.id}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
          >
            <DraggableBankQuest quest={quest} />
          </motion.div>
        ))}
        {bankQuests.length === 0 && (
          <div className="text-center p-8 text-muted-text text-sm font-medium">
            No quests available in the bank. Drag quests back here to remove them from your path.
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

function DraggableBankQuest({ quest }: { quest: Quest }) {
  const role = useGameStore(s => s.role);
  const isStudent = role === 'student';
  const canDragBank = isStudent || role === 'advisor'; // Mentors cannot drag

  const [{ isDragging }, drag] = useDrag(() => ({
    type: ItemTypes.QUEST,
    item: { id: quest.id },
    canDrag: canDragBank,
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  }), [quest.id, canDragBank]);

  const getTrackColor = (track: string) => {
    switch (track) {
      case 'academic': return 'bg-track-academic';
      case 'career': return 'bg-track-career';
      case 'out-of-classroom': return 'bg-track-out';
      default: return 'bg-muted-text';
    }
  };

  return (
    <div 
      ref={drag as any}
      className={`bg-card-surface p-3 rounded-xl border border-desktop-bg shadow-sm cursor-grab active:cursor-grabbing hover:border-rit-orange/50 transition-colors
        ${isDragging ? 'opacity-50' : 'opacity-100'}`}
    >
      <div className="flex gap-2 items-start">
        <GripVertical size={14} className="text-muted-text mt-0.5 flex-shrink-0" />
        <div>
          <div className="flex items-center gap-2 mb-1">
            <div className={`w-2 h-2 rounded-full ${getTrackColor(quest.track)}`} />
            <span className="text-[10px] font-bold text-muted-text uppercase">{quest.track.replace('-', ' ')}</span>
          </div>
          <h4 className="font-bold text-sm text-primary-text leading-tight">{quest.title}</h4>
          <div className="mt-2 flex items-center gap-2">
            <span className="text-[10px] font-bold bg-gold/10 text-gold px-1.5 py-0.5 rounded-sm flex items-center gap-0.5">
              <Star size={10} /> {quest.xp}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

function YearSection({ year, activeTrack, searchQuery, highlightQuest }: { year: number, activeTrack: Track | 'all', searchQuery: string, highlightQuest?: string }) {
  const startYear = 2025 + year;
  const endYear = startYear + 1;

  return (
    <div className="w-full relative">
      {/* Year Gate */}
      <div className="flex justify-center my-6 relative z-10">
        <div className="bg-card-surface rounded-full border-2 border-desktop-bg px-5 py-2 shadow-sm flex items-center gap-2" style={{
          background: 'linear-gradient(to right, var(--color-gate-wood-start), var(--color-gate-wood-end))'
        }}>
          <Calendar size={16} className="text-white" />
          <span className="font-extrabold text-white text-sm">Year {year}</span>
          <span className="text-[10px] text-white/80 font-bold tracking-wider">({startYear}-{endYear})</span>
        </div>
      </div>

      <div className="relative">
        <TermDropZone year={year} term="fall" activeTrack={activeTrack} searchQuery={searchQuery} highlightQuest={highlightQuest} />
        <TermDropZone year={year} term="spring" activeTrack={activeTrack} searchQuery={searchQuery} highlightQuest={highlightQuest} />
        <TermDropZone year={year} term="summer" activeTrack={activeTrack} searchQuery={searchQuery} highlightQuest={highlightQuest} />
      </div>
    </div>
  );
}

function TermDropZone({ year, term, activeTrack, searchQuery, highlightQuest }: { year: number, term: Term, activeTrack: Track | 'all', searchQuery: string, highlightQuest?: string }) {
  const lockedPlacements = useGameStore(s => s.lockedPlacements) || {};
  const { completedQuests, moveQuest } = useGameStore();
  const customPlacements = useGameStore(s => s.customPlacements) || {};

  const [{ isOver }, drop] = useDrop(() => ({
    accept: ItemTypes.QUEST,
    drop: (item: { id: string }) => {
      moveQuest(item.id, year, term);
    },
    collect: (monitor) => ({
      isOver: !!monitor.isOver(),
    }),
  }), [year, term, moveQuest]);

  const getQuestPlacement = (quest: Quest) => {
    const custom = customPlacements[quest.id];
    if (lockedPlacements[quest.id]) return lockedPlacements[quest.id];
    if (custom === 'bank') return 'bank';
    if (custom) return custom;
    if (quest.startsInBank) return 'bank';
    return { year: quest.year, term: quest.term };
  };

  const customQuests = useGameStore(s => s.customQuests) || [];
  const contentOverrides = useGameStore(s => s.contentOverrides) || {};
  const allQuests = [...QUESTS, ...(customQuests || [])].map(q => ({...q, ...((contentOverrides || {})[q.id] || {})}));
  const termQuests = allQuests.filter(q => {
    const placement = getQuestPlacement(q);
    if (placement === 'bank') return false;
    return placement.year === year && placement.term === term;
  });
  const filteredQuests = termQuests.filter(q =>
    (activeTrack === 'all' || q.track === activeTrack) &&
    q.title.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  // Remove the early return so empty semesters always render a drop zone!
  // if (termQuests.length === 0 && !isOver) return null;

  return (
    <div ref={drop as any} className={`relative py-8 transition-colors ${isOver ? 'bg-rit-orange/5 rounded-3xl' : ''}`}>
      {/* Central Path Line (The Trunk) */}
      <div className="absolute left-1/2 top-0 bottom-0 w-2.5 bg-progress-track -translate-x-1/2 z-0 rounded-full shadow-inner" />
      
      {/* Term Badge */}
      <div className="flex justify-center mb-8 relative z-10">
        <div className="bg-desktop-bg text-secondary-text text-[10px] font-extrabold px-3 py-1 rounded-full uppercase tracking-widest border border-progress-track">
          {term} Semester
        </div>
      </div>
      
      <div className="space-y-12 relative z-10 w-full mt-4">
        {filteredQuests.length > 0 ? (
          filteredQuests.map((quest, index) => (
            <WindingQuestNode
              key={quest.id}
              quest={quest}
              isCompleted={(completedQuests || []).includes(quest.id)}
              isLeft={index % 2 === 0}
              currentYear={year}
              currentTerm={term}
              isHighlighted={highlightQuest === quest.id}
            />
          ))
        ) : (
          <div className="h-24 flex justify-center items-center">
            <div className="bg-card-surface/80 backdrop-blur-sm border-2 border-desktop-bg text-secondary-text text-xs font-bold px-6 py-3 rounded-2xl shadow-sm flex flex-col items-center gap-1">
              <ListPlus size={16} />
              <span>Empty</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function WindingQuestNode({ quest, isCompleted, isLeft, currentYear, currentTerm, isHighlighted }: { quest: Quest, isCompleted: boolean, isLeft: boolean, currentYear: number, currentTerm: string, isHighlighted?: boolean }) {
  const highlightRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isHighlighted && highlightRef.current) {
      const t = setTimeout(() => {
        highlightRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 200);
      return () => clearTimeout(t);
    }
  }, [isHighlighted]);

  const lockedPlacements = useGameStore(s => s.lockedPlacements) || {};
  const role = useGameStore(s => s.role);
  const isLocked = lockedPlacements ? !!lockedPlacements[quest.id] : false;
  const isStudent = role === 'student';
  const canDrag = !isLocked && (!quest.required || quest.draggable === true) && (isStudent || role === 'advisor');
  const contentOverrides = useGameStore(s => s.contentOverrides) || {};
  const overrideTitle = contentOverrides[quest.id]?.title;
  const [{ isDragging }, drag] = useDrag(() => ({
    type: ItemTypes.QUEST,
    item: { id: quest.id },
    canDrag: canDrag,
    collect: (monitor) => ({
      isDragging: !!monitor.isDragging(),
    }),
  }), [quest.id, canDrag]);

  const [open, setOpen] = useState(false);
  const { toggleQuest } = useGameStore();

  const getTrackColor = (track: string) => {
    switch (track) {
      case 'academic': return 'bg-track-academic';
      case 'career': return 'bg-track-career';
      case 'out-of-classroom': return 'bg-track-out';
      default: return 'bg-muted-text';
    }
  };

  const trackColor = getTrackColor(quest.track);

  const cardContent = (
    <div 
      ref={drag as any}
      className={`relative w-full max-w-[240px] sm:max-w-[280px] bg-card-surface rounded-2xl p-4 shadow-sm border-2 text-left transition-all
        ${isCompleted ? 'border-rit-orange shadow-md' : 'border-desktop-bg hover:border-progress-track'}
        ${isDragging ? 'opacity-50' : 'opacity-100'}
        ${quest.required ? 'shadow-md' : ''}
        ${isHighlighted ? 'ring-4 ring-rit-orange ring-offset-2 ring-offset-app-bg border-rit-orange animate-pulse' : ''}
      `}
    >
      {!quest.required && (
        <div className="absolute top-3 right-3 cursor-grab active:cursor-grabbing text-muted-text hover:text-secondary-text z-20" onPointerDown={(e) => e.stopPropagation()}>
          <GripVertical size={16} />
        </div>
      )}

      <div className="flex items-start gap-2 mb-2 pr-6">
        <div className={`w-3 h-3 rounded-full mt-1 flex-shrink-0 ${trackColor}`} />
        <h4 className="font-bold text-sm text-primary-text leading-snug">{overrideTitle || quest.title}</h4>
      </div>
      
      <div className="flex items-center justify-between mt-3">
        <div className="flex flex-wrap gap-1">
          {isLocked && (
            <span className="text-[10px] font-bold bg-red-500/10 text-red-500 px-1.5 py-0.5 rounded-sm flex items-center gap-0.5">
              <Lock size={10} /> LOCKED
            </span>
          )}
          {quest.required && (
            <span className="text-[10px] font-bold bg-track-leadership/10 text-track-leadership px-1.5 py-0.5 rounded-sm">REQ</span>
          )}
          {!quest.required && (
            <span className="text-[10px] font-bold bg-track-academic-soft text-track-academic px-1.5 py-0.5 rounded-sm flex items-center gap-0.5">
              <GitBranch size={10} /> OPT
            </span>
          )}
        </div>
        {isCompleted ? (
          <CheckCircle2 className="text-rit-orange" size={18} />
        ) : (
          <div className="w-4 h-4 rounded-full border-2 border-progress-track" />
        )}
      </div>
    </div>
  );

  return (
    <div ref={highlightRef} className="flex w-full relative z-10 items-center justify-center mb-8 scroll-mt-24">
      {quest.required ? (
        // Main Trunk Node
        <div className="w-full flex justify-center relative">
          <Drawer.Root open={open} onOpenChange={setOpen}>
            <Drawer.Trigger asChild>
              <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="z-20">
                {cardContent}
              </motion.button>
            </Drawer.Trigger>
            <QuestDetailDrawer quest={quest} isCompleted={isCompleted} onToggle={() => { toggleQuest(quest.id); setOpen(false); }} trackColor={trackColor} isLocked={isLocked} currentYear={currentYear} currentTerm={currentTerm} />
          </Drawer.Root>
          {/* Node Dot on Trunk */}
          <div className={`absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full border-4 border-app-bg shadow-sm z-10
            ${isCompleted ? 'bg-rit-orange' : 'bg-desktop-bg'}`} 
          />
        </div>
      ) : isLeft ? (
        // Left Branch Node
        <>
          <div className="w-1/2 flex justify-end pr-8 sm:pr-16 relative">
            <Drawer.Root open={open} onOpenChange={setOpen}>
              <Drawer.Trigger asChild>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="z-20">
                  {cardContent}
                </motion.button>
              </Drawer.Trigger>
              <QuestDetailDrawer quest={quest} isCompleted={isCompleted} onToggle={() => { toggleQuest(quest.id); setOpen(false); }} trackColor={trackColor} isLocked={isLocked} currentYear={currentYear} currentTerm={currentTerm} />
            </Drawer.Root>
            {/* Elbow Connector Line */}
            <div className="absolute right-0 top-1/2 -translate-y-1/2 w-8 sm:w-16 h-1 bg-progress-track z-0 rounded-l-full" />
            <div className="absolute right-0 top-1/2 -translate-y-full w-1 h-8 bg-progress-track z-0" />
            {/* Node Dot */}
            <div className={`absolute -right-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-4 border-app-bg shadow-sm z-10
              ${isCompleted ? 'bg-rit-orange' : 'bg-desktop-bg'}`} 
            />
          </div>
          <div className="w-1/2" />
        </>
      ) : (
        // Right Branch Node
        <>
          <div className="w-1/2" />
          <div className="w-1/2 flex justify-start pl-8 sm:pl-16 relative">
            <Drawer.Root open={open} onOpenChange={setOpen}>
              <Drawer.Trigger asChild>
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="z-20">
                  {cardContent}
                </motion.button>
              </Drawer.Trigger>
              <QuestDetailDrawer quest={quest} isCompleted={isCompleted} onToggle={() => { toggleQuest(quest.id); setOpen(false); }} trackColor={trackColor} isLocked={isLocked} currentYear={currentYear} currentTerm={currentTerm} />
            </Drawer.Root>
            {/* Elbow Connector Line */}
            <div className="absolute left-0 top-1/2 -translate-y-1/2 w-8 sm:w-16 h-1 bg-progress-track z-0 rounded-r-full" />
            <div className="absolute left-0 top-1/2 -translate-y-full w-1 h-8 bg-progress-track z-0" />
            {/* Node Dot */}
            <div className={`absolute -left-2 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full border-4 border-app-bg shadow-sm z-10
              ${isCompleted ? 'bg-rit-orange' : 'bg-desktop-bg'}`} 
            />
          </div>
        </>
      )}
    </div>
  );
}

function QuestDetailDrawer({ quest, isCompleted, onToggle, trackColor, isLocked, currentYear, currentTerm }: { quest: Quest, isCompleted: boolean, onToggle: () => void, trackColor: string, isLocked?: boolean, currentYear?: number, currentTerm?: string }) {
  const role = useGameStore(s => s.role);
  const toggleLockQuest = useGameStore(s => s.toggleLockQuest);
  const [newComment, setNewComment] = useState('');
  const rawComments = useGameStore(s => s.comments);
  const comments = (rawComments || {})[quest.id] || [];
  const contentOverrides = useGameStore(s => s.contentOverrides) || {};
  const overrideTitle = contentOverrides[quest.id]?.title;
  const overrideDesc = contentOverrides[quest.id]?.desc;
  return (
    <Drawer.Portal>
      <Drawer.Overlay className="fixed inset-0 bg-black/40 z-50 backdrop-blur-sm" />
      <Drawer.Content className="bg-app-bg flex flex-col rounded-t-[32px] h-[85vh] sm:h-[75vh] mt-24 fixed bottom-0 left-0 right-0 z-50">
        <div className="pt-4 bg-card-surface rounded-t-[32px] flex-1 flex flex-col min-h-0 overflow-hidden max-w-2xl mx-auto w-full border-t border-desktop-bg">
          <div className="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-progress-track mb-6" />
          
          <div className="flex-1 overflow-y-auto px-6 pb-8 min-h-0">
            <div className="flex flex-wrap items-center gap-2 mb-4">
              <span className={`px-3 py-1 rounded-full text-xs font-bold text-white ${trackColor}`}>
                {quest.track.toUpperCase().replace('-', ' ')}
              </span>
              <span className="px-3 py-1 rounded-full bg-gold/10 text-gold text-xs font-bold flex items-center gap-1">
                <Star size={12} /> {quest.xp} XP
              </span>
            </div>
            
            <Drawer.Title className="text-2xl font-extrabold text-primary-text mb-4">{quest.title}</Drawer.Title>
            <Drawer.Description className="text-secondary-text mb-6 leading-relaxed">
              {quest.required 
                ? 'This is a required milestone to progress through your degree.' 
                : 'This is an optional quest to enhance your experience and build your resume. You dragged this into your path!'}
            </Drawer.Description>

            {quest.prerequisites && quest.prerequisites.length > 0 && (
              <div className="bg-app-bg p-4 rounded-xl border border-desktop-bg mb-6">
                <h5 className="text-xs font-bold text-muted-text uppercase tracking-wider mb-2">Prerequisites</h5>
                <ul className="text-sm font-medium text-primary-text list-disc pl-4">
                  {quest.prerequisites.map(prereqId => {
                    const customQuests = useGameStore(s => s.customQuests) || [];
                    const allQ = [...QUESTS, ...customQuests];
                    const preq = allQ.find(q => q.id === prereqId);
                    return <li key={prereqId}>{preq?.title || prereqId}</li>;
                  })}
                </ul>
              </div>
            )}

            {(() => {
              const resources = getResourcesForQuest(quest.title);
              if (resources.length === 0) return null;
              return (
                <div className="bg-desktop-bg/30 p-4 rounded-xl border border-rit-orange/20 mb-6">
                  <div className="flex items-center gap-2 mb-3">
                    <BookOpen size={16} className="text-rit-orange" />
                    <h5 className="text-xs font-bold text-rit-orange uppercase tracking-wider">Directed Topic Resources</h5>
                  </div>
                  <div className="space-y-3">
                    {resources.map((res, idx) => (
                      <div key={idx} className="bg-card-surface p-3 rounded-lg border border-desktop-bg shadow-sm">
                        <div className="flex items-start justify-between gap-2">
                          <h6 className="text-sm font-bold text-primary-text">{res.title}</h6>
                          {res.url && (
                            <a 
                              href={res.url} 
                              target="_blank" 
                              rel="noopener noreferrer"
                              className="text-rit-orange hover:text-deep-orange p-1 bg-rit-orange/10 rounded-md transition-colors flex-shrink-0"
                              title="Open link"
                            >
                              <ExternalLink size={14} />
                            </a>
                          )}
                        </div>
                        <p className="text-xs text-secondary-text mt-1 leading-relaxed">{res.description}</p>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}

            
            
            {/* Comments Section */}
            <div className="bg-desktop-bg/30 p-4 rounded-xl border border-progress-track mb-6 mt-4">
              <h5 className="text-xs font-bold text-muted-text uppercase tracking-wider mb-4 flex items-center gap-2">
                <MessageSquare size={14} /> Suggestions & Comments
              </h5>
              <div className="space-y-3 mb-4 max-h-40 overflow-y-auto pr-2">
                {comments.length > 0 ? comments.map((c: any, i: number) => (
                  <div key={i} className={`p-3 rounded-lg text-sm ${c.role === 'advisor' ? 'bg-red-500/10 border border-red-500/20' : c.role === 'peer-mentor' ? 'bg-blue-500/10 border border-blue-500/20' : 'bg-card-surface border border-desktop-bg shadow-sm'}`}>
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-bold text-xs text-primary-text">{c.author} <span className="opacity-50 text-[10px] uppercase font-normal">({c.role.replace('-', ' ')})</span></span>
                      <span className="text-[10px] text-muted-text">{new Date(c.timestamp).toLocaleDateString()}</span>
                    </div>
                    <p className="text-secondary-text">{c.text}</p>
                  </div>
                )) : <div className="text-xs text-muted-text italic p-2">No comments yet. Be the first to leave a suggestion!</div>}
              </div>
              <div className="flex gap-2">
                <input 
                  type="text" 
                  value={newComment} 
                  onChange={e => setNewComment(e.target.value)} 
                  placeholder="Add a comment..." 
                  className="flex-1 bg-card-surface border border-progress-track rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-rit-orange" 
                />
                <button 
                  onClick={() => { 
                    if(newComment.trim()) { 
                      useGameStore.getState().addComment(quest.id, newComment); 
                      setNewComment(''); 
                    } 
                  }} 
                  className="bg-rit-orange text-white p-2 rounded-lg hover:bg-deep-orange transition-colors shrink-0"
                >
                  <Send size={16} />
                </button>
              </div>
            </div>
            <div className="mt-auto pt-6 flex flex-col gap-2">
              {role === 'advisor' && (!quest.required || quest.draggable) && currentYear && currentTerm && (
                <button
                  onClick={() => { toggleLockQuest(quest.id, currentYear, currentTerm); }}
                  className={`w-full py-3 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2
                    ${isLocked 
                      ? 'bg-red-500/10 text-red-500 hover:bg-red-500/20' 
                      : 'bg-red-500 text-white shadow-md hover:bg-red-600'}
                  `}
                >
                  <Lock size={16} />
                  {isLocked ? 'Unlock Student Placement' : 'Lock to Current Semester'}
                </button>
              )}
              
              {role === 'student' && (
              <button
                onClick={onToggle}
                className={`w-full py-4 rounded-xl font-bold text-lg transition-all
                  ${isCompleted 
                    ? 'bg-desktop-bg text-secondary-text hover:bg-progress-track' 
                    : 'bg-rit-orange text-white shadow-lg shadow-rit-orange/30 hover:-translate-y-1'}
                `}
              >
                {isCompleted ? 'Undo Completion' : 'Complete Quest'}
              </button>
            )}
            </div>

          </div>
        </div>
      </Drawer.Content>
    </Drawer.Portal>
  );
}