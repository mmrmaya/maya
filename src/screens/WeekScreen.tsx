import React, { useMemo, useState } from 'react';
import {
  DndContext,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { ArrowRightCircle, BookOpen, Calendar, ChevronLeft, ChevronRight, Sparkles, Trash2 } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { usePlannerStore } from '../store/usePlannerStore';
import type { TaskCategory, TimeBlock } from '../types/models';
import {
  readJsonSetting,
  TIMETABLE_COLORS,
  type TimetableSlot,
} from '../utils/agendaExtras';
import {
  addDaysIso,
  formatDateTR,
  getDayShortTR,
  getWeekStartIso,
  minutesToTimeStr,
  todayIso,
} from '../utils/date';

const DraggableWeekBlock: React.FC<{ block: TimeBlock }> = ({ block }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `wblock:${block.id}`,
    data: { block },
  });

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      data-category={block.category}
      style={{
        padding: '6px 8px',
        background: block.status === 'completed' ? 'var(--mint-light)' : 'var(--cat-color)',
        border: '2px solid var(--ink)',
        borderRadius: 4,
        fontSize: 12,
        fontWeight: 700,
        cursor: 'grab',
        opacity: isDragging ? 0.65 : 1,
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
        zIndex: isDragging ? 40 : 1,
      }}
    >
      <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {block.status === 'completed' ? '✓ ' : ''}
        {block.title}
      </div>
      <div style={{ fontSize: 10.5, opacity: 0.85 }}>
        {minutesToTimeStr(block.startMinute)} · {block.durationMin} dk
      </div>
    </div>
  );
};

const DayColumn: React.FC<{ date: string; dayIndex: number; blocks: TimeBlock[] }> = ({
  date,
  dayIndex,
  blocks,
}) => {
  const { isOver, setNodeRef } = useDroppable({ id: `wday:${date}` });
  const addTimeBlock = usePlannerStore((s) => s.addTimeBlock);
  const deleteTimeBlock = usePlannerStore((s) => s.deleteTimeBlock);
  const [title, setTitle] = useState('');
  const [timeStr, setTimeStr] = useState('10:00');
  const isToday = date === todayIso();

  const handleQuickAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    const [hh, mm] = timeStr.split(':').map((n) => parseInt(n, 10) || 0);
    await addTimeBlock({
      title: clean,
      category: 'work',
      date,
      startMinute: hh * 60 + mm,
      durationMin: 45,
    });
    setTitle('');
  };

  return (
    <div
      ref={setNodeRef}
      className="pixel-card"
      style={{
        padding: 8,
        minHeight: 280,
        background: isOver ? 'var(--pink-light)' : isToday ? '#FFF9FC' : '#FFFFFF',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
      }}
    >
      <div
        style={{
          borderBottom: '2px solid var(--ink)',
          paddingBottom: 5,
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <span className="font-pixel" style={{ fontSize: 13 }}>
          {getDayShortTR(dayIndex)}
        </span>
        <span style={{ fontSize: 11, color: 'var(--ink-soft)', fontWeight: 700 }}>
          {formatDateTR(date).slice(0, 5)}
        </span>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
        {blocks.length === 0 ? (
          <div style={{ fontSize: 11, color: 'var(--ink-muted)', textAlign: 'center', marginTop: 12 }}>
            Aşağıdan plan yaz
          </div>
        ) : (
          blocks.map((b) => (
            <div key={b.id} style={{ position: 'relative' }}>
              <DraggableWeekBlock block={b} />
              <button
                type="button"
                title="Sil"
                onClick={(e) => {
                  e.stopPropagation();
                  void deleteTimeBlock(b.id);
                }}
                style={{
                  position: 'absolute',
                  top: 2,
                  right: 3,
                  border: 'none',
                  background: 'transparent',
                  cursor: 'pointer',
                  fontSize: 11,
                  fontWeight: 800,
                  color: 'var(--ink-soft)',
                  padding: '0 3px',
                }}
              >
                ×
              </button>
            </div>
          ))
        )}
      </div>

      <form
        onSubmit={(e) => void handleQuickAdd(e)}
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: 4,
          borderTop: '1.5px dashed var(--ink-muted)',
          paddingTop: 6,
        }}
      >
        <input
          type="text"
          className="pixel-input"
          placeholder="+ Plan yaz..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          style={{ fontSize: 11, padding: '4px 6px' }}
        />
        <div style={{ display: 'flex', gap: 4 }}>
          <input
            type="time"
            className="pixel-input"
            value={timeStr}
            onChange={(e) => setTimeStr(e.target.value)}
            style={{ fontSize: 10.5, padding: '2px 4px', flex: 1 }}
          />
          <button
            type="submit"
            className="pixel-btn pixel-btn--pink"
            style={{ fontSize: 11, padding: '2px 7px', boxShadow: '0 2px 0 var(--ink)' }}
          >
            +
          </button>
        </div>
      </form>
    </div>
  );
};

export const WeekScreen: React.FC = () => {
  const [weekTab, setWeekTab] = useState<'plan' | 'timetable'>('plan');
  const [weekStart, setWeekStart] = useState(getWeekStartIso(todayIso()));
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const weeklyGoals = usePlannerStore((s) => s.weeklyGoals);
  const timeBlocks = usePlannerStore((s) => s.timeBlocks);
  const tasks = usePlannerStore((s) => s.tasks);
  const saveWeeklyGoal = usePlannerStore((s) => s.saveWeeklyGoal);
  const updateTimeBlock = usePlannerStore((s) => s.updateTimeBlock);
  const addTimeBlock = usePlannerStore((s) => s.addTimeBlock);
  const transferUnfinishedToDate = usePlannerStore((s) => s.transferUnfinishedToDate);

  // Ders / Çalışma Programı Tablosu durumu
  const timetable = readJsonSetting<TimetableSlot[]>(settings.monthlyIntentions, '__timetable', []);
  const [ttDay, setTtDay] = useState(0);
  const [ttStart, setTtStart] = useState('09:00');
  const [ttEnd, setTtEnd] = useState('10:00');
  const [ttTitle, setTtTitle] = useState('');
  const [ttColor, setTtColor] = useState(TIMETABLE_COLORS[2]);
  const [ttCategory, setTtCategory] = useState<TaskCategory>('study');
  const [ttNotice, setTtNotice] = useState<string | null>(null);

  const saveTimetable = async (next: TimetableSlot[]) => {
    await updateSettings({
      monthlyIntentions: {
        ...settings.monthlyIntentions,
        __timetable: JSON.stringify(next),
      },
    });
  };

  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ttTitle.trim()) return;
    const next: TimetableSlot[] = [
      ...timetable,
      {
        id: `tt_${Date.now()}`,
        dayIndex: ttDay,
        startTime: ttStart,
        endTime: ttEnd,
        title: ttTitle.trim(),
        color: ttColor,
        category: ttCategory,
      },
    ];
    await saveTimetable(next);
    setTtTitle('');
  };

  const handleDeleteSlot = async (id: string) => {
    await saveTimetable(timetable.filter((s) => s.id !== id));
  };

  const handleImportTodayTimetable = async () => {
    const today = todayIso();
    const jsDay = new Date().getDay(); // 0=Paz, 1=Pzt..
    const dayIdx = (jsDay + 6) % 7; // 0=Pzt..6=Paz
    const todaySlots = timetable.filter((s) => s.dayIndex === dayIdx);
    if (todaySlots.length === 0) {
      setTtNotice(`Bugün (${getDayShortTR(dayIdx)}) için ders programında kayıt yok.`);
      return;
    }
    for (const s of todaySlots) {
      const [sh, sm] = s.startTime.split(':').map((n) => parseInt(n, 10) || 0);
      const [eh, em] = s.endTime.split(':').map((n) => parseInt(n, 10) || 0);
      const startMin = sh * 60 + sm;
      const dur = Math.max(15, eh * 60 + em - startMin);
      await addTimeBlock({
        title: s.title,
        category: s.category,
        date: today,
        startMinute: startMin,
        durationMin: dur,
      });
    }
    setTtNotice(`${todaySlots.length} ders/rutin Bugün zaman çizelgesine aktarıldı! ✨`);
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 5 } })
  );

  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDaysIso(weekStart, i)),
    [weekStart]
  );

  const unfinishedBeforeWeek = useMemo(
    () => tasks.filter((t) => !t.isCompleted && t.scheduledDate < weekStart),
    [tasks, weekStart]
  );

  const handleDragEnd = async (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over) return;
    const overId = String(over.id);
    if (!overId.startsWith('wday:')) return;
    const targetDate = overId.replace('wday:', '');
    const block = (active.data.current as { block?: TimeBlock } | undefined)?.block;
    if (block && block.date !== targetDate) {
      await updateTimeBlock(block.id, { date: targetDate });
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 25 }}>Haftalık Plan</h1>
          <div style={{ fontSize: 13, color: 'var(--ink-soft)', fontWeight: 700 }}>
            {formatDateTR(days[0])} – {formatDateTR(days[6])}
          </div>
        </div>

        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className={`pixel-btn ${weekTab === 'plan' ? 'pixel-btn--pink' : ''}`}
            onClick={() => setWeekTab('plan')}
          >
            <Calendar size={14} /> Haftalık Plan
          </button>
          <button
            type="button"
            className={`pixel-btn ${weekTab === 'timetable' ? 'pixel-btn--lilac' : ''}`}
            onClick={() => setWeekTab('timetable')}
          >
            <BookOpen size={14} /> Ders / Rutin Programı ({timetable.length})
          </button>
          {weekTab === 'plan' && (
            <>
              <button
                type="button"
                className="pixel-btn"
                onClick={() => setWeekStart((w) => addDaysIso(w, -7))}
              >
                <ChevronLeft size={16} />
              </button>
              <button
                type="button"
                className="pixel-btn pixel-btn--lilac"
                onClick={() => setWeekStart(getWeekStartIso(todayIso()))}
              >
                Bu Hafta
              </button>
              <button
                type="button"
                className="pixel-btn"
                onClick={() => setWeekStart((w) => addDaysIso(w, 7))}
              >
                <ChevronRight size={16} />
              </button>
            </>
          )}
          {unfinishedBeforeWeek.length > 0 && (
            <button
              type="button"
              className="pixel-btn pixel-btn--butter"
              onClick={() =>
                void transferUnfinishedToDate(
                  unfinishedBeforeWeek.map((t) => t.id),
                  todayIso()
                )
              }
            >
              <ArrowRightCircle size={15} />
              Bu haftaya aktar ({unfinishedBeforeWeek.length})
            </button>
          )}
        </div>
      </div>

      {weekTab === 'timetable' ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div className="pixel-card" style={{ padding: 12, background: 'var(--butter-light)', display: 'flex', flexDirection: 'column', gap: 8 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
              <div className="font-pixel" style={{ fontSize: 15 }}>📚 Sabit Ders / Kurs / Rutin Tablosu</div>
              <button
                type="button"
                className="pixel-btn pixel-btn--mint"
                style={{ fontSize: 12 }}
                onClick={() => void handleImportTodayTimetable()}
              >
                <Sparkles size={14} /> Bugünün Programını Aktar
              </button>
            </div>
            {ttNotice && (
              <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--ink)' }}>✨ {ttNotice}</div>
            )}
            <form
              onSubmit={(e) => void handleAddSlot(e)}
              style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}
            >
              <select
                className="pixel-input"
                value={ttDay}
                onChange={(e) => setTtDay(Number(e.target.value))}
                style={{ width: 82, fontSize: 12, padding: '5px 6px' }}
              >
                {[0, 1, 2, 3, 4, 5, 6].map((idx) => (
                  <option key={idx} value={idx}>{getDayShortTR(idx)}</option>
                ))}
              </select>
              <input
                type="time"
                className="pixel-input"
                value={ttStart}
                onChange={(e) => setTtStart(e.target.value)}
                style={{ width: 92, fontSize: 12, padding: '4px 6px' }}
              />
              <span style={{ fontWeight: 700 }}>–</span>
              <input
                type="time"
                className="pixel-input"
                value={ttEnd}
                onChange={(e) => setTtEnd(e.target.value)}
                style={{ width: 92, fontSize: 12, padding: '4px 6px' }}
              />
              <input
                type="text"
                className="pixel-input"
                placeholder="Ders / Kurs / Rutin adı..."
                value={ttTitle}
                onChange={(e) => setTtTitle(e.target.value)}
                style={{ flex: 1, minWidth: 150, fontSize: 12, padding: '5px 8px' }}
              />
              <select
                className="pixel-input"
                value={ttCategory}
                onChange={(e) => setTtCategory(e.target.value as TaskCategory)}
                style={{ width: 95, fontSize: 12, padding: '5px 6px' }}
              >
                <option value="study">Ders</option>
                <option value="work">İş</option>
                <option value="sport">Spor</option>
                <option value="home">Ev</option>
                <option value="rest">Dinlenme</option>
                <option value="personal">Kişisel</option>
              </select>
              <div style={{ display: 'flex', gap: 3 }}>
                {TIMETABLE_COLORS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setTtColor(col)}
                    style={{
                      width: 20,
                      height: 20,
                      borderRadius: 4,
                      background: col,
                      border: ttColor === col ? '2.5px solid var(--ink)' : '1.5px solid var(--ink-muted)',
                      cursor: 'pointer',
                    }}
                  />
                ))}
              </div>
              <button type="submit" className="pixel-btn pixel-btn--pink" style={{ fontSize: 12, padding: '5px 10px' }}>
                + Ekle
              </button>
            </form>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))', gap: 10 }}>
            {[0, 1, 2, 3, 4, 5, 6].map((dayIdx) => {
              const daySlots = timetable
                .filter((s) => s.dayIndex === dayIdx)
                .sort((a, b) => a.startTime.localeCompare(b.startTime));
              return (
                <div
                  key={dayIdx}
                  className="pixel-card"
                  style={{ padding: 8, minHeight: 240, display: 'flex', flexDirection: 'column', gap: 6, background: '#FFF' }}
                >
                  <div className="font-pixel" style={{ fontSize: 13.5, borderBottom: '2px solid var(--ink)', paddingBottom: 4 }}>
                    {getDayShortTR(dayIdx)}
                  </div>
                  {daySlots.length === 0 ? (
                    <div style={{ fontSize: 11, color: 'var(--ink-muted)', textAlign: 'center', marginTop: 18 }}>Boş</div>
                  ) : (
                    daySlots.map((slot) => (
                      <div
                        key={slot.id}
                        style={{
                          padding: '6px 7px',
                          background: slot.color,
                          border: '2px solid var(--ink)',
                          borderRadius: 5,
                          fontSize: 11.5,
                          fontWeight: 700,
                          position: 'relative',
                        }}
                      >
                        <button
                          type="button"
                          onClick={() => void handleDeleteSlot(slot.id)}
                          style={{
                            position: 'absolute',
                            top: 3,
                            right: 3,
                            border: 'none',
                            background: 'transparent',
                            cursor: 'pointer',
                            color: 'var(--ink)',
                          }}
                        >
                          <Trash2 size={11} />
                        </button>
                        <div style={{ paddingRight: 14 }}>{slot.title}</div>
                        <div style={{ fontSize: 10.5, opacity: 0.85 }}>
                          {slot.startTime} – {slot.endTime}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        <>
          {/* 3 Haftalık Hedef */}
          <div className="pixel-card" style={{ padding: 14, background: 'var(--lilac-light)' }}>
            <div className="font-pixel" style={{ fontSize: 15, marginBottom: 10 }}>
              ✦ Bu Haftanın 3 Hedefi
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
              {[1, 2, 3].map((slot) => {
                const g = weeklyGoals.find((x) => x.weekStartDate === weekStart && x.slotIndex === slot);
                return (
                  <div
                    key={slot}
                    className="pixel-card"
                    style={{ padding: '8px 10px', display: 'flex', alignItems: 'center', gap: 8 }}
                  >
                    <input
                      type="checkbox"
                      checked={g?.isCompleted ?? false}
                      onChange={(e) =>
                        void saveWeeklyGoal(weekStart, slot, g?.title ?? '', e.target.checked)
                      }
                      style={{ width: 16, height: 16, accentColor: '#4B3A55' }}
                    />
                    <input
                      type="text"
                      placeholder={`${slot}. haftalık hedef...`}
                      defaultValue={g?.title ?? ''}
                      key={`${weekStart}-${slot}-${g?.title ?? ''}`}
                      onBlur={(e) =>
                        void saveWeeklyGoal(weekStart, slot, e.target.value, g?.isCompleted ?? false)
                      }
                      style={{
                        border: 'none',
                        outline: 'none',
                        width: '100%',
                        fontSize: 13.5,
                        fontWeight: 700,
                        textDecoration: g?.isCompleted ? 'line-through' : 'none',
                        background: 'transparent',
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* 7 Günlük Sütunlar */}
          <DndContext sensors={sensors} onDragEnd={(e) => void handleDragEnd(e)}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(125px, 1fr))',
                gap: 10,
              }}
            >
              {days.map((d, idx) => (
                <DayColumn
                  key={d}
                  date={d}
                  dayIndex={idx}
                  blocks={timeBlocks
                    .filter((b) => b.date === d)
                    .sort((a, b) => a.startMinute - b.startMinute)}
                />
              ))}
            </div>
          </DndContext>
        </>
      )}
    </div>
  );
};
