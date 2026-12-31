import React, { useMemo, useState } from 'react';
import { Search, Tag, X } from 'lucide-react';
import { usePlannerStore } from '../store/usePlannerStore';
import { extractHashtags } from '../utils/agendaExtras';
import { formatDateTR } from '../utils/date';

interface GlobalSearchModalProps {
  onClose: () => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({ onClose }) => {
  const tasks = usePlannerStore((s) => s.tasks);
  const timeBlocks = usePlannerStore((s) => s.timeBlocks);
  const journals = usePlannerStore((s) => s.dayJournals);
  const dumpItems = usePlannerStore((s) => s.dumpItems);
  const mediaItems = usePlannerStore((s) => s.mediaItems);

  const [query, setQuery] = useState('');

  // Tüm görev, blok ve notlardaki #etiketleri otomatik topla
  const allTags = useMemo(() => {
    const set = new Set<string>(['#okul', '#sağlık', '#kişisel']);
    tasks.forEach((t) => extractHashtags(t.title).forEach((tag) => set.add(tag)));
    timeBlocks.forEach((b) => extractHashtags(b.title).forEach((tag) => set.add(tag)));
    dumpItems.forEach((d) => extractHashtags(d.content).forEach((tag) => set.add(tag)));
    journals.forEach((j) => extractHashtags(j.note).forEach((tag) => set.add(tag)));
    return Array.from(set).slice(0, 12);
  }, [tasks, timeBlocks, dumpItems, journals]);

  const q = query.trim().toLowerCase();

  const results = useMemo(() => {
    if (!q) return [];
    const list: { id: string; badge: string; color: string; title: string; meta: string }[] = [];

    tasks.forEach((t) => {
      if (t.title.toLowerCase().includes(q)) {
        list.push({
          id: `t_${t.id}`,
          badge: t.isCompleted ? '✓ Görev' : 'Görev',
          color: 'var(--pink-light)',
          title: t.title,
          meta: `${formatDateTR(t.scheduledDate)} · ${t.durationMin} dk`,
        });
      }
    });

    timeBlocks.forEach((b) => {
      if (b.title.toLowerCase().includes(q)) {
        list.push({
          id: `b_${b.id}`,
          badge: 'Blok',
          color: 'var(--lilac-light)',
          title: b.title,
          meta: `${formatDateTR(b.date)} · ${b.durationMin} dk`,
        });
      }
    });

    journals.forEach((j) => {
      if (j.note.toLowerCase().includes(q)) {
        list.push({
          id: `j_${j.date}`,
          badge: 'Günlük',
          color: 'var(--butter-light)',
          title: j.note.slice(0, 110),
          meta: formatDateTR(j.date),
        });
      }
    });

    dumpItems.forEach((d) => {
      if (d.content.toLowerCase().includes(q)) {
        list.push({
          id: `d_${d.id}`,
          badge: 'Gizli Not',
          color: 'var(--blue-light)',
          title: d.content,
          meta: 'Zihin Kutusu',
        });
      }
    });

    mediaItems.forEach((m) => {
      if (
        m.title.toLowerCase().includes(q) ||
        m.creator.toLowerCase().includes(q) ||
        m.tags.toLowerCase().includes(q) ||
        m.notes.toLowerCase().includes(q)
      ) {
        list.push({
          id: `m_${m.id}`,
          badge: m.mediaType.toUpperCase(),
          color: 'var(--mint-light)',
          title: `${m.title}${m.creator ? ` — ${m.creator}` : ''}`,
          meta: `${m.status} · ${m.progress}/${m.total}`,
        });
      }
    });

    return list.slice(0, 40);
  }, [q, tasks, timeBlocks, journals, dumpItems, mediaItems]);

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 95,
        background: 'rgba(75, 58, 85, 0.42)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: '64px 16px 16px',
      }}
      onClick={onClose}
    >
      <div
        className="pixel-card"
        style={{
          width: 'min(620px, 100%)',
          maxHeight: '78vh',
          padding: 16,
          background: '#FFFDF9',
          display: 'flex',
          flexDirection: 'column',
          gap: 12,
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div className="font-pixel" style={{ fontSize: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Search size={16} /> Hızlı Arama & #Etiketler (Ctrl+F)
          </div>
          <button type="button" className="pixel-btn" style={{ padding: '4px 8px' }} onClick={onClose}>
            <X size={14} />
          </button>
        </div>

        <input
          type="text"
          className="pixel-input"
          autoFocus
          placeholder="Görev, not, günlük, kitap, anime veya #etiket ara..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          style={{ fontSize: 14, padding: '8px 10px' }}
        />

        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', alignItems: 'center' }}>
          <Tag size={12} />
          {allTags.map((tag) => (
            <button
              key={tag}
              type="button"
              className={`pixel-btn ${query.toLowerCase() === tag ? 'pixel-btn--pink' : ''}`}
              style={{ fontSize: 11, padding: '2px 7px', boxShadow: '0 2px 0 var(--ink)' }}
              onClick={() => setQuery(tag)}
            >
              {tag}
            </button>
          ))}
        </div>

        <div style={{ overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, flex: 1 }}>
          {!q ? (
            <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', textAlign: 'center', padding: 18 }}>
              Aramak istediğin kelimeyi yaz veya yukarıdan bir <strong>#etiket</strong> seç!
              <br />
              Görevlerine <code>#okul</code>, <code>#sağlık</code>, <code>#kişisel</code> ekleyerek anında filtreleyebilirsin.
            </div>
          ) : results.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', textAlign: 'center', padding: 18 }}>
              "{query}" için sonuç bulunamadı.
            </div>
          ) : (
            results.map((r) => (
              <div
                key={r.id}
                style={{
                  padding: '8px 10px',
                  background: r.color,
                  border: '2px solid var(--ink)',
                  borderRadius: 6,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: 700, wordBreak: 'break-word' }}>{r.title}</div>
                  <div style={{ fontSize: 11, color: 'var(--ink-soft)' }}>{r.meta}</div>
                </div>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '2px 6px',
                    background: '#FFF',
                    border: '1.5px solid var(--ink)',
                    borderRadius: 4,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {r.badge}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
