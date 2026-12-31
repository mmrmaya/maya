import React, { useState } from 'react';
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { CalendarPlus, GripVertical, Pin, Plus, Trash2 } from 'lucide-react';
import { usePlannerStore } from '../store/usePlannerStore';
import type { Project, ProjectStep } from '../types/models';
import { formatDateTR } from '../utils/date';

const PROJECT_COLORS = ['#C9B6E8', '#F5A9C4', '#AFD4F0', '#B8E2C8', '#F9E2A0', '#F9C6A8'];

const SortableStepRow: React.FC<{
  step: ProjectStep;
  onToggle: () => void;
  onSendToday: () => void;
  onDelete: () => void;
}> = ({ step, onToggle, onSendToday, onDelete }) => {
  const { attributes, listeners, setNodeRef, transform, transition } = useSortable({ id: step.id });
  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const recLabel =
    step.recurrenceType === 'daily'
      ? 'Her gün'
      : step.recurrenceType === 'weekdays'
      ? 'Hafta içi'
      : step.recurrenceType === 'monthly'
      ? 'Aylık'
      : '';

  return (
    <div
      ref={setNodeRef}
      style={{
        ...style,
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '6px 8px',
        background: '#FFFFFF',
        border: '1.5px solid var(--ink)',
        borderRadius: 4,
      }}
    >
      <span {...attributes} {...listeners} style={{ cursor: 'grab', color: 'var(--ink-soft)', display: 'flex' }}>
        <GripVertical size={14} />
      </span>
      <input
        type="checkbox"
        checked={step.isCompleted}
        onChange={onToggle}
        style={{ width: 16, height: 16, accentColor: '#4B3A55', cursor: 'pointer' }}
      />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: 13.5,
            fontWeight: 700,
            textDecoration: step.isCompleted ? 'line-through' : 'none',
            color: step.isCompleted ? 'var(--ink-soft)' : 'var(--ink)',
          }}
        >
          {step.title}
        </div>
        {(step.dueDate || recLabel) && (
          <div style={{ fontSize: 11, color: 'var(--ink-soft)' }}>
            {step.dueDate ? formatDateTR(step.dueDate) : ''} {recLabel ? `· ↻ ${recLabel}` : ''}
          </div>
        )}
      </div>
      <button
        type="button"
        className="pixel-btn pixel-btn--blue"
        style={{ fontSize: 11, padding: '3px 7px', boxShadow: '0 2px 0 var(--ink)' }}
        onClick={onSendToday}
        title="Bugün listesine ekle (iki yönlü eşleşir)"
      >
        <CalendarPlus size={12} /> Bugüne ekle
      </button>
      <button type="button" className="pixel-btn pixel-btn--ghost" style={{ padding: 4 }} onClick={onDelete}>
        <Trash2 size={13} />
      </button>
    </div>
  );
};

const ProjectCard: React.FC<{
  project: Project;
  steps: ProjectStep[];
  onFocusNotice: (msg: string) => void;
}> = ({ project, steps, onFocusNotice }) => {
  const toggleProjectFocus = usePlannerStore((s) => s.toggleProjectFocus);
  const deleteProject = usePlannerStore((s) => s.deleteProject);
  const addProjectStep = usePlannerStore((s) => s.addProjectStep);
  const toggleProjectStep = usePlannerStore((s) => s.toggleProjectStep);
  const reorderProjectSteps = usePlannerStore((s) => s.reorderProjectSteps);
  const deleteProjectStep = usePlannerStore((s) => s.deleteProjectStep);
  const sendStepToToday = usePlannerStore((s) => s.sendStepToToday);

  const [stepTitle, setStepTitle] = useState('');
  const [stepDue, setStepDue] = useState('');
  const [stepRec, setStepRec] = useState<ProjectStep['recurrenceType']>('none');

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }));
  const doneCount = steps.filter((s) => s.isCompleted).length;
  const pct = steps.length ? Math.round((doneCount / steps.length) * 100) : 0;

  const handleDragEnd = async (e: DragEndEvent) => {
    const { active, over } = e;
    if (!over || active.id === over.id) return;
    const oldIdx = steps.findIndex((s) => s.id === active.id);
    const newIdx = steps.findIndex((s) => s.id === over.id);
    const next = arrayMove(steps, oldIdx, newIdx);
    await reorderProjectSteps(project.id, next.map((s) => s.id));
  };

  return (
    <div className="pixel-card" style={{ padding: 14, background: `${project.color}38`, display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 20 }}>{project.icon}</span>
          <div>
            <h3 style={{ fontSize: 17 }}>{project.title}</h3>
            {project.targetDate && (
              <div style={{ fontSize: 11.5, color: 'var(--ink-soft)', fontWeight: 700 }}>
                Hedef: {formatDateTR(project.targetDate)}
              </div>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            className={`pixel-btn ${project.isFocus ? 'pixel-btn--butter' : ''}`}
            style={{ padding: '4px 8px', fontSize: 11.5 }}
            onClick={async () => {
              const res = await toggleProjectFocus(project.id);
              if (!res.ok && res.reason) onFocusNotice(res.reason);
            }}
          >
            <Pin size={13} /> {project.isFocus ? 'Odak' : 'Sabitle'}
          </button>
          <button
            type="button"
            className="pixel-btn pixel-btn--ghost"
            style={{ padding: 4 }}
            onClick={() => void deleteProject(project.id)}
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {/* İlerleme çubuğu */}
      <div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
          <span>İlerleme</span>
          <span>%{pct} ({doneCount}/{steps.length})</span>
        </div>
        <div style={{ height: 10, background: '#FFF', border: '2px solid var(--ink)', borderRadius: 3, overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: project.color, transition: 'width 0.3s ease' }} />
        </div>
      </div>

      {/* Adımlar (Sürükle-Sırala) */}
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={(e) => void handleDragEnd(e)}>
        <SortableContext items={steps.map((s) => s.id)} strategy={verticalListSortingStrategy}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {steps.map((step) => (
              <SortableStepRow
                key={step.id}
                step={step}
                onToggle={() => void toggleProjectStep(step.id)}
                onSendToday={() => void sendStepToToday(step.id)}
                onDelete={() => void deleteProjectStep(step.id)}
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>

      {/* Yeni Adım Ekle */}
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!stepTitle.trim()) return;
          await addProjectStep({
            projectId: project.id,
            title: stepTitle,
            dueDate: stepDue || null,
            recurrenceType: stepRec,
            recurrenceDays: [],
          });
          setStepTitle('');
          setStepDue('');
          setStepRec('none');
        }}
        style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}
      >
        <input
          type="text"
          className="pixel-input"
          style={{ flex: 1, minWidth: 140, padding: '6px 8px', fontSize: 13 }}
          placeholder="Yeni adım ekle..."
          value={stepTitle}
          onChange={(e) => setStepTitle(e.target.value)}
        />
        <input
          type="date"
          className="pixel-input"
          style={{ width: 135, padding: '6px 6px', fontSize: 12 }}
          value={stepDue}
          onChange={(e) => setStepDue(e.target.value)}
        />
        <select
          className="pixel-input"
          style={{ width: 110, padding: '6px 6px', fontSize: 12 }}
          value={stepRec}
          onChange={(e) => setStepRec(e.target.value as ProjectStep['recurrenceType'])}
        >
          <option value="none">Tekrar yok</option>
          <option value="daily">Her gün</option>
          <option value="weekdays">Hafta içi</option>
          <option value="monthly">Aylık</option>
        </select>
        <button type="submit" className="pixel-btn pixel-btn--pink" style={{ padding: '6px 10px' }}>
          <Plus size={14} />
        </button>
      </form>
    </div>
  );
};

export const ProjectsScreen: React.FC = () => {
  const projects = usePlannerStore((s) => s.projects);
  const projectSteps = usePlannerStore((s) => s.projectSteps);
  const addProject = usePlannerStore((s) => s.addProject);

  const [title, setTitle] = useState('');
  const [icon, setIcon] = useState('🗂️');
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const [targetDate, setTargetDate] = useState('');
  const [focusNotice, setFocusNotice] = useState<string | null>(null);

  const focusProjects = projects.filter((p) => p.isFocus);
  const otherProjects = projects.filter((p) => !p.isFocus);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addProject({ title, color, icon, targetDate: targetDate || null });
    setTitle('');
    setTargetDate('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div>
        <h1 style={{ fontSize: 25 }}>Projeler & Dosya Klasörleri</h1>
        <div style={{ fontSize: 13, color: 'var(--ink-soft)', fontWeight: 700 }}>
          En fazla 5 odak projesi üstte sabitlenir · &quot;Bugüne ekle&quot; ile adımlar Bugün ekranıyla eşleşir.
        </div>
      </div>

      {focusNotice && (
        <div
          className="pixel-card"
          style={{ padding: 12, background: 'var(--butter-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <span style={{ fontSize: 13.5, fontWeight: 700 }}>💡 {focusNotice}</span>
          <button type="button" className="pixel-btn" style={{ padding: '4px 8px', fontSize: 12 }} onClick={() => setFocusNotice(null)}>
            Tamam
          </button>
        </div>
      )}

      {/* Yeni Proje Formu */}
      <form className="pixel-card" style={{ padding: 14, display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }} onSubmit={(e) => void handleCreate(e)}>
        <input
          type="text"
          className="pixel-input"
          style={{ width: 58, textAlign: 'center' }}
          value={icon}
          onChange={(e) => setIcon(e.target.value)}
        />
        <input
          type="text"
          className="pixel-input"
          style={{ flex: 1, minWidth: 180 }}
          placeholder="Yeni proje adı..."
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <input
          type="date"
          className="pixel-input"
          style={{ width: 150 }}
          value={targetDate}
          onChange={(e) => setTargetDate(e.target.value)}
          title="Hedef tarih"
        />
        <div style={{ display: 'flex', gap: 4 }}>
          {PROJECT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setColor(c)}
              style={{
                width: 24,
                height: 24,
                borderRadius: 4,
                background: c,
                border: color === c ? '2.5px solid var(--ink)' : '1.5px solid rgba(75,58,85,0.25)',
                cursor: 'pointer',
              }}
            />
          ))}
        </div>
        <button type="submit" className="pixel-btn pixel-btn--lilac">
          <Plus size={15} /> Proje Oluştur
        </button>
      </form>

      {focusProjects.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 style={{ fontSize: 16 }}>📌 Odak Projeleri ({focusProjects.length}/5)</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
            {focusProjects.map((p) => (
              <ProjectCard
                key={p.id}
                project={p}
                steps={projectSteps.filter((st) => st.projectId === p.id)}
                onFocusNotice={setFocusNotice}
              />
            ))}
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 14 }}>
        {otherProjects.length === 0 && focusProjects.length === 0 ? (
          <div className="pixel-card" style={{ padding: 20, background: 'var(--bg)', color: 'var(--ink-soft)' }}>
            Henüz proje eklemedin. Büyük bir hedefini küçük adımlara bölmek için yukarıdan ilk projeni oluşturabilirsin!
          </div>
        ) : (
          otherProjects.map((p) => (
            <ProjectCard
              key={p.id}
              project={p}
              steps={projectSteps.filter((st) => st.projectId === p.id)}
              onFocusNotice={setFocusNotice}
            />
          ))
        )}
      </div>
    </div>
  );
};
