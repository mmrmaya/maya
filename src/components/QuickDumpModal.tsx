import React, { useState } from 'react';
import { ArrowRight, BookLock, Plus, Trash2, X } from 'lucide-react';
import { usePlannerStore } from '../store/usePlannerStore';
import type { TaskCategory } from '../types/models';
import { todayIso } from '../utils/date';

export const QuickDumpModal: React.FC = () => {
  const open = usePlannerStore((s) => s.quickDumpOpen);
  const setOpen = usePlannerStore((s) => s.setQuickDumpOpen);
  const dumpItems = usePlannerStore((s) => s.dumpItems);
  const addDumpItem = usePlannerStore((s) => s.addDumpItem);
  const convertDumpToTask = usePlannerStore((s) => s.convertDumpToTask);
  const deleteDumpItem = usePlannerStore((s) => s.deleteDumpItem);

  const [text, setText] = useState('');
  const [cat, setCat] = useState<TaskCategory>('personal');

  if (!open) return null;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    await addDumpItem(text);
    setText('');
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(75,58,85,0.4)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 160,
        padding: 16,
      }}
      onClick={() => setOpen(false)}
    >
      <div
        className="pixel-card"
        style={{
          width: 480,
          maxWidth: '100%',
          maxHeight: '85vh',
          padding: 20,
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h3 style={{ fontSize: 19, display: 'flex', alignItems: 'center', gap: 6 }}>
            <BookLock size={18} /> Gizli Not Defteri (Ctrl+K)
          </h3>
          <button type="button" className="pixel-btn pixel-btn--ghost" onClick={() => setOpen(false)}>
            <X size={16} />
          </button>
        </div>

        <form onSubmit={(e) => void handleAdd(e)} style={{ display: 'flex', gap: 6 }}>
          <input
            type="text"
            className="pixel-input"
            placeholder="Aklından geçeni hemen bırak, sonra göreve çevir..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoFocus
          />
          <button type="submit" className="pixel-btn pixel-btn--pink">
            <Plus size={16} />
          </button>
        </form>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
          <span style={{ fontWeight: 700, color: 'var(--ink-soft)' }}>Göreve çevirirken kategori:</span>
          <select
            className="pixel-input"
            style={{ width: 130, padding: '4px 6px', fontSize: 12 }}
            value={cat}
            onChange={(e) => setCat(e.target.value as TaskCategory)}
          >
            <option value="work">İş</option>
            <option value="study">Ders</option>
            <option value="home">Ev</option>
            <option value="sport">Spor</option>
            <option value="rest">Dinlenme</option>
            <option value="personal">Kişisel</option>
          </select>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, overflowY: 'auto', flex: 1 }}>
          {dumpItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 18, fontSize: 13, color: 'var(--ink-soft)' }}>
              Gizli not defterin tertemiz! İstediğin zaman Ctrl+K ile hızlıca not düşebilirsin.
            </div>
          ) : (
            dumpItems.map((item) => (
              <div
                key={item.id}
                className="pixel-card"
                style={{ padding: '8px 10px', background: 'var(--bg)', display: 'flex', alignItems: 'center', gap: 8 }}
              >
                <span style={{ flex: 1, fontSize: 13.5, fontWeight: 600 }}>{item.content}</span>
                <button
                  type="button"
                  className="pixel-btn pixel-btn--mint"
                  style={{ fontSize: 11.5, padding: '4px 8px' }}
                  onClick={() => void convertDumpToTask(item.id, cat, todayIso())}
                >
                  Göreve çevir <ArrowRight size={12} />
                </button>
                <button
                  type="button"
                  className="pixel-btn pixel-btn--ghost"
                  style={{ padding: 4 }}
                  onClick={() => void deleteDumpItem(item.id)}
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
