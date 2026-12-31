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
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  Edit3,
  FolderPlus,
  GripVertical,
  ListChecks,
  Play,
  Plus,
  RotateCcw,
  Star,
  Trash2,
  Zap,
} from 'lucide-react';
import { DailyWellbeingCard, RoutinePacksBar } from '../components/AgendaPanels';
import { CountdownWidget } from '../components/CountdownWidget';
import { extractHashtags, readJsonSetting, type TaskExtraMeta } from '../utils/agendaExtras';
import { t } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { usePlannerStore } from '../store/usePlannerStore';
import type { Task, TaskCategory, TimeBlock } from '../types/models';
import {
  addDaysIso,
  formatDateLongTR,
  formatDateTR,
  minutesToTimeStr,
  timeStrToMinutes,
  todayIso,
} from '../utils/date';
import { ActiveTimerBar } from '../components/ActiveTimerBar';

const CATEGORIES: { id: TaskCategory; label: string; bg: string }[] = [
  { id: 'work', label: 'İş', bg: 'var(--lilac)' },
  { id: 'study', label: 'Ders', bg: 'var(--blue)' },
  { id: 'home', label: 'Ev', bg: 'var(--butter)' },
  { id: 'sport', label: 'Spor', bg: 'var(--mint)' },
  { id: 'rest', label: 'Dinlenme', bg: 'var(--pink)' },
  { id: 'personal', label: 'Kişisel', bg: 'var(--peach)' },
];

const ROUTINE_PACKS: { name: string; items: { title: string; category: TaskCategory; durationMin: number }[] }[] = [
  {
    name: '☀️ Sabah Rutini',
    items: [
      { title: '1 bardak su iç ve esne', category: 'sport', durationMin: 15 },
      { title: 'Günün 3 önceliğini seç', category: 'work', durationMin: 15 },
      { title: 'Kahvaltı & çay molası', category: 'home', durationMin: 30 },
    ],
  },
  {
    name: '📚 Ders Maratonu',
    items: [
      { title: 'Konu tekrarı', category: 'study', durationMin: 45 },
      { title: 'Kısa çay & göz dinlendirme', category: 'rest', durationMin: 15 },
      { title: 'Soru çözümü', category: 'study', durationMin: 45 },
    ],
  },
  {
    name: '🏡 Ev Toparlama',
    items: [
      { title: 'Çalışma masasını düzenle', category: 'home', durationMin: 15 },
      { title: 'Mutfak & yemek hazırlığı', category: 'home', durationMin: 30 },
      { title: 'Keyifli dinlenme', category: 'rest', durationMin: 30 },
    ],
  },
];

const PINNED_PRESETS: { title: string; category: TaskCategory; durationMin: number; icon: string }[] = [
  { title: 'Sabah rutini', category: 'personal', durationMin: 30, icon: '☀️' },
  { title: 'Derin çalışma', category: 'work', durationMin: 90, icon: '💻' },
  { title: 'Öğle yemeği', category: 'home', durationMin: 60, icon: '🍲' },
  { title: 'Ders çalış', category: 'study', durationMin: 60, icon: '📖' },
  { title: 'Spor', category: 'sport', durationMin: 45, icon: '🏋️' },
  { title: 'Yürüyüş', category: 'sport', durationMin: 30, icon: '👟' },
];

const DroppableActionZone: React.FC<{
  id: string;
  icon: string;
  title: string;
  subtitle: string;
  bg: string;
}> = ({ id, icon, title, subtitle, bg }) => {
  const { isOver, setNodeRef } = useDroppable({ id });
  return (
    <div
      ref={setNodeRef}
      className="pixel-card"
      style={{
        padding: 12,
        background: isOver ? 'var(--pink-light)' : bg,
        borderStyle: isOver ? 'solid' : 'dashed',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        flex: 1,
        transition: 'background-color 120ms ease',
      }}
    >
      <span style={{ fontSize: 26 }}>{icon}</span>
      <span className="font-pixel" style={{ fontSize: 13 }}>{title}</span>
      <span style={{ fontSize: 10.5, color: 'var(--ink-soft)' }}>{subtitle}</span>
    </div>
  );
};

const SLOT_HEIGHT = 20; // her 15 dakika = 20px (saatte 80px)

function computeOverlapColumns(blocks: TimeBlock[]): Map<string, { col: number; totalCols: number }> {
  const sorted = [...blocks].sort((a, b) => a.startMinute - b.startMinute || b.durationMin - a.durationMin);
  const result = new Map<string, { col: number; totalCols: number }>();

  const clusters: TimeBlock[][] = [];
  for (const b of sorted) {
    let placed = false;
    for (const cluster of clusters) {
      const maxEnd = Math.max(...cluster.map((x) => x.startMinute + x.durationMin));
      if (b.startMinute < maxEnd) {
        cluster.push(b);
        placed = true;
        break;
      }
    }
    if (!placed) clusters.push([b]);
  }

  for (const cluster of clusters) {
    const colEnds: number[] = [];
    const colAssign = new Map<string, number>();
    for (const b of cluster) {
      let col = colEnds.findIndex((end) => end <= b.startMinute);
      if (col === -1) {
        col = colEnds.length;
        colEnds.push(b.startMinute + b.durationMin);
      } else {
        colEnds[col] = b.startMinute + b.durationMin;
      }
      colAssign.set(b.id, col);
    }
    const totalCols = Math.max(1, colEnds.length);
    for (const b of cluster) {
      result.set(b.id, { col: colAssign.get(b.id) ?? 0, totalCols });
    }
  }
  return result;
}

const DraggableTaskCard: React.FC<{
  task: Task;
  meta: TaskExtraMeta;
  onUpdateMeta: (next: TaskExtraMeta) => void;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onQuickSchedule: () => void;
}> = ({ task, meta, onUpdateMeta, onToggle, onEdit, onDelete, onQuickSchedule }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `task:${task.id}`,
    data: { type: 'task', task },
  });
  const [showSubs, setShowSubs] = useState(false);
  const [newSub, setNewSub] = useState('');

  const subtasks = meta.subtasks ?? [];
  const doneSubs = subtasks.filter((s) => s.done).length;
  const hashtags = extractHashtags(task.title);

  const handleAddSub = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSub.trim()) return;
    onUpdateMeta({
      ...meta,
      subtasks: [...subtasks, { id: `sub_${Date.now()}`, title: newSub.trim(), done: false }],
    });
    setNewSub('');
  };

  const style: React.CSSProperties = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging ? 0.65 : 1,
    zIndex: isDragging ? 50 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      data-category={task.category}
      className="pixel-card"
      style={{
        ...style,
        padding: '10px 10px 10px 8px',
        background: task.isCompleted ? '#FBF7FC' : meta.important ? 'var(--butter-light)' : 'var(--cat-bg)',
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <div
          {...listeners}
          {...attributes}
          title="Zaman çizelgesine sürükle"
          style={{ cursor: 'grab', color: 'var(--ink-soft)', display: 'flex', padding: 2 }}
        >
          <GripVertical size={16} />
        </div>

        <input
          type="checkbox"
          checked={task.isCompleted}
          onChange={onToggle}
          style={{ width: 17, height: 17, cursor: 'pointer', accentColor: '#4B3A55' }}
        />

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              fontWeight: 700,
              fontSize: 14,
              textDecoration: task.isCompleted ? 'line-through' : 'none',
              color: task.isCompleted ? 'var(--ink-soft)' : 'var(--ink)',
              wordBreak: 'break-word',
            }}
          >
            {task.title}
          </div>
          <div style={{ fontSize: 11.5, color: 'var(--ink-soft)', display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2, alignItems: 'center' }}>
            <span>{t(`categories.${task.category}`)}</span>
            <span>• {task.durationMin} dk</span>
            {subtasks.length > 0 && (
              <span style={{ background: '#FFF', border: '1.5px solid var(--ink)', borderRadius: 4, padding: '0 4px', fontSize: 10.5, fontWeight: 700 }}>
                ✓ {doneSubs}/{subtasks.length}
              </span>
            )}
            {hashtags.map((tag) => (
              <span key={tag} style={{ background: 'var(--lilac-light)', border: '1px solid var(--ink)', borderRadius: 4, padding: '0 4px', fontSize: 10 }}>
                {tag}
              </span>
            ))}
          </div>
        </div>

        <button
          type="button"
          title={meta.important ? 'Önceliği kaldır' : 'Önemli olarak işaretle (★)'}
          onClick={() => onUpdateMeta({ ...meta, important: !meta.important })}
          style={{
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            color: meta.important ? '#D48C1C' : 'var(--ink-muted)',
            padding: 2,
          }}
        >
          <Star size={15} fill={meta.important ? '#F9C74F' : 'none'} />
        </button>

        <button
          type="button"
          title="Alt adımlar (Checklist)"
          onClick={() => setShowSubs((v) => !v)}
          style={{
            border: 'none',
            background: 'transparent',
            cursor: 'pointer',
            color: showSubs || subtasks.length > 0 ? 'var(--ink)' : 'var(--ink-muted)',
            padding: 2,
          }}
        >
          <ListChecks size={15} />
        </button>

        {task.isCompleted && (
          <span
            className="font-pixel"
            style={{
              fontSize: 10,
              fontWeight: 700,
              padding: '2px 5px',
              border: '2px solid #4B3A55',
              background: 'var(--mint)',
              transform: 'rotate(-7deg)',
              flexShrink: 0,
            }}
          >
            {t('common.completedStamp')}
          </span>
        )}

        <div style={{ display: 'flex', gap: 2 }}>
          <button
            type="button"
            className="pixel-btn pixel-btn--ghost"
            style={{ padding: 4 }}
            title="Çizelgeye ekle"
            onClick={onQuickSchedule}
          >
            <Plus size={14} />
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--ghost"
            style={{ padding: 4 }}
            title={t('common.edit')}
            onClick={onEdit}
          >
            <Edit3 size={14} />
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--ghost"
            style={{ padding: 4 }}
            title={t('common.delete')}
            onClick={onDelete}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {showSubs && (
        <div
          style={{
            borderTop: '1.5px dashed var(--ink-muted)',
            paddingTop: 6,
            paddingLeft: 24,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
          }}
        >
          {subtasks.map((sub) => (
            <div key={sub.id} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <input
                type="checkbox"
                checked={sub.done}
                onChange={() =>
                  onUpdateMeta({
                    ...meta,
                    subtasks: subtasks.map((x) => (x.id === sub.id ? { ...x, done: !x.done } : x)),
                  })
                }
                style={{ width: 14, height: 14, accentColor: '#4B3A55' }}
              />
              <span style={{ flex: 1, textDecoration: sub.done ? 'line-through' : 'none', opacity: sub.done ? 0.65 : 1 }}>
                {sub.title}
              </span>
              <button
                type="button"
                onClick={() =>
                  onUpdateMeta({ ...meta, subtasks: subtasks.filter((x) => x.id !== sub.id) })
                }
                style={{ border: 'none', background: 'transparent', cursor: 'pointer', fontSize: 12, color: 'var(--ink-soft)' }}
              >
                ×
              </button>
            </div>
          ))}
          <form onSubmit={handleAddSub} style={{ display: 'flex', gap: 4 }}>
            <input
              type="text"
              className="pixel-input"
              placeholder="+ Alt adım ekle..."
              value={newSub}
              onChange={(e) => setNewSub(e.target.value)}
              style={{ flex: 1, fontSize: 11.5, padding: '3px 6px' }}
            />
            <button type="submit" className="pixel-btn pixel-btn--mint" style={{ fontSize: 11, padding: '2px 7px', boxShadow: 'none' }}>
              +
            </button>
          </form>
        </div>
      )}
    </div>
  );
};

const DroppableSlot: React.FC<{ minute: number; isHour: boolean }> = ({ minute, isHour }) => {
  const { isOver, setNodeRef } = useDroppable({
    id: `slot:${minute}`,
    data: { minute },
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        height: SLOT_HEIGHT,
        borderTop: isHour ? '1.5px solid rgba(75,58,85,0.22)' : '1px dashed rgba(75,58,85,0.09)',
        background: isOver ? 'rgba(245,169,196,0.35)' : 'transparent',
        position: 'relative',
      }}
    >
      {isHour && (
        <span
          style={{
            position: 'absolute',
            left: -46,
            top: -8,
            fontSize: 11.5,
            fontWeight: 800,
            fontVariantNumeric: 'tabular-nums',
            color: 'var(--ink-soft)',
          }}
        >
          {minutesToTimeStr(minute)}
        </span>
      )}
    </div>
  );
};

const TimelineBlockCard: React.FC<{
  block: TimeBlock;
  startBound: number;
  col: number;
  totalCols: number;
  onStart: () => void;
  onResize: (newDuration: number) => void;
  onContextMenu: (e: React.MouseEvent) => void;
}> = ({ block, startBound, col, totalCols, onStart, onResize, onContextMenu }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `block:${block.id}`,
    data: { type: 'block', block },
  });

  const topPx = ((block.startMinute - startBound) / 15) * SLOT_HEIGHT;
  const heightPx = Math.max(SLOT_HEIGHT, (block.durationMin / 15) * SLOT_HEIGHT);
  const widthPct = 100 / totalCols;
  const leftPct = col * widthPct;

  const handleResizePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    e.preventDefault();
    const startY = e.clientY;
    const origDur = block.durationMin;

    const onMove = (ev: PointerEvent) => {
      const deltaSlots = Math.round((ev.clientY - startY) / SLOT_HEIGHT);
      const nextDur = Math.max(15, origDur + deltaSlots * 15);
      if (nextDur !== block.durationMin) {
        onResize(nextDur);
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  return (
    <div
      ref={setNodeRef}
      data-category={block.category}
      onContextMenu={onContextMenu}
      style={{
        position: 'absolute',
        top: topPx,
        left: `calc(${leftPct}% + 2px)`,
        width: `calc(${widthPct}% - 4px)`,
        height: heightPx - 2,
        background: block.status === 'completed' ? 'var(--mint-light)' : 'var(--cat-color)',
        border: '2px solid var(--ink)',
        borderRadius: 4,
        boxShadow: '0 2px 0 var(--ink)',
        padding: '3px 6px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        overflow: 'hidden',
        zIndex: isDragging ? 40 : 10,
        opacity: isDragging ? 0.75 : 1,
        transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 4 }}>
        <div
          {...listeners}
          {...attributes}
          style={{
            flex: 1,
            minWidth: 0,
            cursor: 'grab',
            fontWeight: 700,
            fontSize: 12.5,
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            textDecoration: block.status === 'completed' ? 'line-through' : 'none',
          }}
        >
          {block.title}
        </div>
        {block.status !== 'completed' ? (
          <button
            type="button"
            className="pixel-btn"
            style={{ padding: '2px 5px', fontSize: 11, boxShadow: '0 1px 0 var(--ink)' }}
            title={t('today.startMission')}
            onClick={(e) => {
              e.stopPropagation();
              onStart();
            }}
          >
            <Play size={11} />
          </button>
        ) : (
          <span className="font-pixel" style={{ fontSize: 10, fontWeight: 700 }}>
            ✓
          </span>
        )}
      </div>

      {heightPx >= 36 && (
        <div style={{ fontSize: 10.5, color: 'var(--ink)', opacity: 0.85 }}>
          {minutesToTimeStr(block.startMinute)}–{minutesToTimeStr(block.startMinute + block.durationMin)} ({block.durationMin} dk)
        </div>
      )}

      {/* Alt kenar boyutlandırma tutamacı */}
      <div
        onPointerDown={handleResizePointerDown}
        title="Süreyi değiştirmek için aşağı/yukarı çek"
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 6,
          cursor: 'ns-resize',
          background: 'rgba(75,58,85,0.12)',
        }}
      />
    </div>
  );
};

export const TodayScreen: React.FC = () => {
  const settings = useAppStore((s) => s.settings);
  const tasks = usePlannerStore((s) => s.tasks);
  const timeBlocks = usePlannerStore((s) => s.timeBlocks);
  const addTask = usePlannerStore((s) => s.addTask);
  const updateTask = usePlannerStore((s) => s.updateTask);
  const toggleTask = usePlannerStore((s) => s.toggleTask);
  const deleteTask = usePlannerStore((s) => s.deleteTask);
  const addTimeBlock = usePlannerStore((s) => s.addTimeBlock);
  const updateTimeBlock = usePlannerStore((s) => s.updateTimeBlock);
  const deleteTimeBlock = usePlannerStore((s) => s.deleteTimeBlock);
  const duplicateTimeBlock = usePlannerStore((s) => s.duplicateTimeBlock);
  const moveBlockToTomorrow = usePlannerStore((s) => s.moveBlockToTomorrow);
  const returnBlockToList = usePlannerStore((s) => s.returnBlockToList);
  const startBlockTimer = usePlannerStore((s) => s.startBlockTimer);
  const startQuickFocus = usePlannerStore((s) => s.startQuickFocus);

  const [selectedDate, setSelectedDate] = useState(todayIso());
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<TaskCategory>('work');
  const [newDuration, setNewDuration] = useState(30);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [routinesOpen, setRoutinesOpen] = useState(false);
  const [contextMenu, setContextMenu] = useState<{ x: number; y: number; blockId: string } | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 180, tolerance: 5 } })
  );

  const updateSettings = useAppStore((s) => s.updateSettings);
  const taskMetaMap = readJsonSetting<Record<string, TaskExtraMeta>>(settings.monthlyIntentions, '__taskMeta', {});
  const updateTaskMeta = (taskId: string, nextMeta: TaskExtraMeta) => {
    void updateSettings({
      monthlyIntentions: {
        ...settings.monthlyIntentions,
        __taskMeta: JSON.stringify({ ...taskMetaMap, [taskId]: nextMeta }),
      },
    });
  };

  const dayTasks = useMemo(
    () =>
      tasks
        .filter((x) => x.scheduledDate === selectedDate)
        .sort((a, b) => {
          const impA = taskMetaMap[a.id]?.important ? 1 : 0;
          const impB = taskMetaMap[b.id]?.important ? 1 : 0;
          return impB - impA;
        }),
    [tasks, selectedDate, taskMetaMap]
  );

  const dayBlocks = useMemo(
    () => timeBlocks.filter((b) => b.date === selectedDate),
    [timeBlocks, selectedDate]
  );

  const overlapMap = useMemo(() => computeOverlapColumns(dayBlocks), [dayBlocks]);

  const startBound = Math.floor(timeStrToMinutes(settings.wakeTime) / 60) * 60;
  const rawEnd = Math.ceil(timeStrToMinutes(settings.sleepTime) / 60) * 60;
  const endBound = rawEnd > startBound ? Math.min(1440, rawEnd + 60) : 1440;

  const slots: number[] = [];
  for (let m = startBound; m < endBound; m += 15) {
    slots.push(m);
  }

  const now = new Date();
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const showNowLine = selectedDate === todayIso() && nowMinutes >= startBound && nowMinutes <= endBound;
  const nowLineTop = ((nowMinutes - startBound) / 15) * SLOT_HEIGHT;

  const greetingKey =
    now.getHours() < 12
      ? 'today.greetingMorning'
      : now.getHours() < 18
      ? 'today.greetingDay'
      : 'today.greetingEvening';

  const handleAddTask = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!newTitle.trim()) return;
    await addTask(newTitle, newCategory, newDuration, selectedDate);
    setNewTitle('');
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const overId = String(over.id);
    const data = active.data.current as { type?: string; task?: Task; block?: TimeBlock } | undefined;

    if (overId === 'action:trash') {
      if (data?.type === 'task' && data.task) {
        await deleteTask(data.task.id, true);
      } else if (data?.type === 'block' && data.block) {
        await deleteTimeBlock(data.block.id, true);
      }
      return;
    }

    if (overId === 'action:postpone') {
      if (data?.type === 'task' && data.task) {
        await updateTask(data.task.id, { scheduledDate: addDaysIso(data.task.scheduledDate, 1) });
      } else if (data?.type === 'block' && data.block) {
        await moveBlockToTomorrow(data.block.id);
      }
      return;
    }

    if (!overId.startsWith('slot:')) return;
    const targetMinute = Number(overId.replace('slot:', ''));

    if (data?.type === 'task' && data.task) {
      await addTimeBlock({
        taskId: data.task.id,
        title: data.task.title,
        category: data.task.category,
        date: selectedDate,
        startMinute: targetMinute,
        durationMin: data.task.durationMin,
      });
    } else if (data?.type === 'block' && data.block) {
      await updateTimeBlock(data.block.id, { startMinute: targetMinute });
    }
  };

  const handleQuickSchedule = async (task: Task) => {
    const defaultStart = Math.max(startBound, Math.floor(nowMinutes / 15) * 15);
    await addTimeBlock({
      taskId: task.id,
      title: task.title,
      category: task.category,
      date: selectedDate,
      startMinute: Math.min(endBound - 30, defaultStart),
      durationMin: task.durationMin,
    });
  };

  return (
    <div
      style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1, minHeight: 0 }}
      onClick={() => contextMenu && setContextMenu(null)}
    >
      {/* Üst başlık */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
        }}
      >
        <div>
          <h1 style={{ fontSize: 25 }}>
            {t(greetingKey, { name: settings.userName || 'Ajan' })}
          </h1>
          <div style={{ fontSize: 13, color: 'var(--ink-soft)', fontWeight: 700 }}>
            {formatDateTR(selectedDate)} · {formatDateLongTR(selectedDate)}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="pixel-btn"
            style={{ padding: '6px 8px' }}
            onClick={() => setSelectedDate((d) => addDaysIso(d, -1))}
            title="Önceki gün"
          >
            <ChevronLeft size={16} />
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--pink"
            style={{ padding: '6px 10px', fontSize: 13 }}
            onClick={() => setSelectedDate(todayIso())}
          >
            {t('today.backToToday')}
          </button>
          <button
            type="button"
            className="pixel-btn"
            style={{ padding: '6px 8px' }}
            onClick={() => setSelectedDate((d) => addDaysIso(d, 1))}
            title="Sonraki gün"
          >
            <ChevronRight size={16} />
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--mint"
            style={{ padding: '6px 10px', fontSize: 13 }}
            onClick={() => void startQuickFocus('Hızlı Odak Görevi', 'work', 25)}
          >
            <Zap size={14} />
            25 dk Hızlı Görev
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--butter"
            style={{ padding: '6px 10px', fontSize: 13 }}
            onClick={() => setRoutinesOpen(true)}
          >
            <FolderPlus size={14} />
            Rutinler
          </button>
        </div>
      </div>

      {/* Aktif Sayaç Çubuğu */}
      <ActiveTimerBar />

      {/* Üç Sütunlu Sürükle-Bırak Alanı (Görevler + Sabitler | Çizelge | İlerleme + Çöp + Ertele) */}
      <DndContext sensors={sensors} onDragEnd={(e) => void handleDragEnd(e)}>
        <div
          className="today-grid"
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(250px, 0.95fr) minmax(300px, 1.35fr) 142px',
            gap: 12,
            flex: 1,
            minHeight: 0,
          }}
        >
          {/* SOL SÜTUN: Görev Dosyaları */}
          <section
            className="pixel-card"
            style={{
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 12,
              minHeight: 0,
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 17 }}>📁 {t('today.taskListTitle')}</h2>
              <span style={{ fontSize: 12, color: 'var(--ink-soft)', fontWeight: 700 }}>
                {dayTasks.filter((x) => x.isCompleted).length}/{dayTasks.length} bitti
              </span>
            </div>

            <form onSubmit={(e) => void handleAddTask(e)} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <input
                  type="text"
                  className="pixel-input"
                  placeholder={t('today.taskPlaceholder')}
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
                <button type="submit" className="pixel-btn pixel-btn--pink" style={{ flexShrink: 0 }}>
                  <Plus size={16} />
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 6 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                  {CATEGORIES.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setNewCategory(c.id)}
                      style={{
                        padding: '3px 8px',
                        borderRadius: 4,
                        border: newCategory === c.id ? '2px solid var(--ink)' : '1.5px solid transparent',
                        background: c.bg,
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                        color: 'var(--ink)',
                      }}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, fontWeight: 700 }}>
                  <Clock size={13} />
                  <select
                    value={newDuration}
                    onChange={(e) => setNewDuration(Number(e.target.value))}
                    style={{
                      border: '2px solid var(--ink)',
                      borderRadius: 4,
                      padding: '2px 4px',
                      background: '#FFF',
                      fontWeight: 700,
                    }}
                  >
                    {[15, 30, 45, 60, 90, 120].map((m) => (
                      <option key={m} value={m}>
                        {m} dk
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </form>

            <RoutinePacksBar targetDate={selectedDate} />
            <CountdownWidget compact />

            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, minHeight: 140, paddingRight: 2 }}>
              {dayTasks.length === 0 ? (
                <div
                  style={{
                    padding: 20,
                    textAlign: 'center',
                    color: 'var(--ink-soft)',
                    fontSize: 13.5,
                    background: 'var(--bg)',
                    borderRadius: 4,
                    border: '2px dashed var(--lilac)',
                  }}
                >
                  Henüz görev dosyası yok. Yukarıya yazıp Enter&apos;a basabilir veya sağdaki çizelgeye sürükleyebilirsin!
                </div>
              ) : (
                dayTasks.map((task) => (
                  <DraggableTaskCard
                    key={task.id}
                    task={task}
                    meta={taskMetaMap[task.id] ?? {}}
                    onUpdateMeta={(m) => updateTaskMeta(task.id, m)}
                    onToggle={() => void toggleTask(task.id)}
                    onEdit={() => setEditingTask(task)}
                    onDelete={() => void deleteTask(task.id, true)}
                    onQuickSchedule={() => void handleQuickSchedule(task)}
                  />
                ))
              )}
            </div>

            <DailyWellbeingCard date={selectedDate} />

            {/* Sabit Görevler (Pinned tasks — tek tıkla bugüne ekle!) */}
            <div style={{ borderTop: '2px dashed var(--lilac)', paddingTop: 8 }}>
              <div className="font-pixel" style={{ fontSize: 12, color: 'var(--ink-soft)', marginBottom: 6 }}>
                📌 Sabit Görevler (Tıkla & Ekle)
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {PINNED_PRESETS.map((p) => (
                  <button
                    key={p.title}
                    type="button"
                    data-category={p.category}
                    onClick={() => void addTask(p.title, p.category, p.durationMin, selectedDate)}
                    style={{
                      padding: '3px 7px',
                      borderRadius: 4,
                      border: '1.5px solid var(--ink)',
                      background: 'var(--cat-bg)',
                      fontSize: 11.5,
                      fontWeight: 700,
                      cursor: 'pointer',
                      color: 'var(--ink)',
                    }}
                  >
                    {p.icon} {p.title} {p.durationMin}dk
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* SAĞ SÜTUN: 15 Dakikalık Zaman Çizelgesi */}
          <section
            className="pixel-card"
            style={{
              padding: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              minHeight: 0,
              overflow: 'hidden',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: 17 }}>⏱ {t('today.timelineTitle')}</h2>
              <span style={{ fontSize: 11.5, color: 'var(--ink-soft)' }}>
                Sürükle · Alt kenardan uzat · Sağ tık menüsü
              </span>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', paddingLeft: 52, paddingRight: 6, paddingTop: 8 }}>
              <div style={{ position: 'relative' }}>
                {slots.map((m) => (
                  <DroppableSlot key={m} minute={m} isHour={m % 60 === 0} />
                ))}

                {/* Şu anki saati gösteren pembe çizgi */}
                {showNowLine && (
                  <div
                    style={{
                      position: 'absolute',
                      top: nowLineTop,
                      left: -6,
                      right: 0,
                      height: 2.5,
                      background: '#E85D95',
                      zIndex: 25,
                      pointerEvents: 'none',
                    }}
                  >
                    <span
                      style={{
                        position: 'absolute',
                        left: -4,
                        top: -4,
                        width: 10,
                        height: 10,
                        borderRadius: '50%',
                        background: '#E85D95',
                        border: '1.5px solid #4B3A55',
                      }}
                    />
                  </div>
                )}

                {/* Zaman blokları */}
                {dayBlocks.map((block) => {
                  const ov = overlapMap.get(block.id) ?? { col: 0, totalCols: 1 };
                  return (
                    <TimelineBlockCard
                      key={block.id}
                      block={block}
                      startBound={startBound}
                      col={ov.col}
                      totalCols={ov.totalCols}
                      onStart={() => void startBlockTimer(block.id)}
                      onResize={(dur) => void updateTimeBlock(block.id, { durationMin: dur })}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        setContextMenu({ x: e.clientX, y: e.clientY, blockId: block.id });
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </section>

          {/* 3. SAĞ YARDIMCI ŞERİT: Bugün Bitti % + Çöp Kutusu + Ertele */}
          <aside style={{ display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
            {(() => {
              const totalItems = dayTasks.length;
              const doneItems = dayTasks.filter((x) => x.isCompleted).length;
              const pct = totalItems ? Math.round((doneItems / totalItems) * 100) : 0;
              return (
                <div className="pixel-card" style={{ padding: 10, background: '#FFFFFF' }}>
                  <div style={{ fontSize: 11, color: 'var(--ink-soft)', fontWeight: 700 }}>Bugün bitti</div>
                  <div className="font-pixel" style={{ fontSize: 22 }}>%{pct}</div>
                  <div style={{ height: 10, background: 'var(--pink-light)', border: '1.5px solid var(--ink)', borderRadius: 2, overflow: 'hidden', margin: '4px 0' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: '#E85D95' }} />
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--ink-soft)', fontWeight: 700 }}>
                    {doneItems} / {totalItems} bitti
                  </div>
                </div>
              );
            })()}

            <DroppableActionZone
              id="action:trash"
              icon="🗑️"
              title="Çöp Kutusu"
              subtitle="Silmek için buraya sürükle"
              bg="#FFF8FB"
            />
            <DroppableActionZone
              id="action:postpone"
              icon="⏰"
              title="Ertele"
              subtitle="Yarına atmak için sürükle"
              bg="#F7F3FD"
            />
          </aside>
        </div>
      </DndContext>

      {/* Sağ Tık Menüsü */}
      {contextMenu && (
        <div
          className="pixel-card"
          style={{
            position: 'fixed',
            left: Math.min(contextMenu.x, window.innerWidth - 190),
            top: Math.min(contextMenu.y, window.innerHeight - 170),
            zIndex: 150,
            padding: 6,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            minWidth: 170,
          }}
        >
          <button
            type="button"
            className="pixel-btn pixel-btn--ghost"
            style={{ justifyContent: 'flex-start', fontSize: 13 }}
            onClick={() => {
              void duplicateTimeBlock(contextMenu.blockId);
              setContextMenu(null);
            }}
          >
            <Copy size={14} /> Kopyala
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--ghost"
            style={{ justifyContent: 'flex-start', fontSize: 13 }}
            onClick={() => {
              void moveBlockToTomorrow(contextMenu.blockId);
              setContextMenu(null);
            }}
          >
            <ChevronRight size={14} /> Yarına taşı
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--ghost"
            style={{ justifyContent: 'flex-start', fontSize: 13 }}
            onClick={() => {
              void returnBlockToList(contextMenu.blockId);
              setContextMenu(null);
            }}
          >
            <RotateCcw size={14} /> Listeye geri al
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--ghost"
            style={{ justifyContent: 'flex-start', fontSize: 13 }}
            onClick={() => {
              void deleteTimeBlock(contextMenu.blockId, true);
              setContextMenu(null);
            }}
          >
            <Trash2 size={14} /> Sil
          </button>
        </div>
      )}

      {/* Görev Düzenleme Modalı */}
      {editingTask && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(75,58,85,0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 120,
          }}
          onClick={() => setEditingTask(null)}
        >
          <div
            className="pixel-card"
            style={{ width: 380, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: 18 }}>Görev Dosyasını Düzenle</h3>
            <input
              type="text"
              className="pixel-input"
              value={editingTask.title}
              onChange={(e) => setEditingTask({ ...editingTask, title: e.target.value })}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <select
                className="pixel-input"
                value={editingTask.category}
                onChange={(e) =>
                  setEditingTask({ ...editingTask, category: e.target.value as TaskCategory })
                }
              >
                {CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.label}
                  </option>
                ))}
              </select>
              <select
                className="pixel-input"
                value={editingTask.durationMin}
                onChange={(e) => setEditingTask({ ...editingTask, durationMin: Number(e.target.value) })}
              >
                {[15, 30, 45, 60, 90, 120].map((m) => (
                  <option key={m} value={m}>
                    {m} dk
                  </option>
                ))}
              </select>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
              <button type="button" className="pixel-btn" onClick={() => setEditingTask(null)}>
                {t('common.cancel')}
              </button>
              <button
                type="button"
                className="pixel-btn pixel-btn--pink"
                onClick={async () => {
                  await updateTask(editingTask.id, {
                    title: editingTask.title,
                    category: editingTask.category,
                    durationMin: editingTask.durationMin,
                  });
                  setEditingTask(null);
                }}
              >
                {t('common.save')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Hazır Rutin Paketleri Modalı */}
      {routinesOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(75,58,85,0.35)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 120,
            padding: 16,
          }}
          onClick={() => setRoutinesOpen(false)}
        >
          <div
            className="pixel-card"
            style={{ width: 440, maxWidth: '100%', padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ fontSize: 18 }}>Hazır Rutin Paketleri</h3>
            <p style={{ margin: 0, fontSize: 13, color: 'var(--ink-soft)' }}>
              Tek tıkla bugünün görev dosyalarına ekleyebilirsin:
            </p>
            {ROUTINE_PACKS.map((pack) => (
              <div
                key={pack.name}
                className="pixel-card"
                style={{ padding: 12, background: 'var(--bg)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
              >
                <div>
                  <div className="font-pixel" style={{ fontSize: 14 }}>{pack.name}</div>
                  <div style={{ fontSize: 12, color: 'var(--ink-soft)' }}>
                    {pack.items.map((i) => i.title).join(' · ')}
                  </div>
                </div>
                <button
                  type="button"
                  className="pixel-btn pixel-btn--mint"
                  onClick={async () => {
                    for (const item of pack.items) {
                      await addTask(item.title, item.category, item.durationMin, selectedDate);
                    }
                    setRoutinesOpen(false);
                  }}
                >
                  Ekle
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
