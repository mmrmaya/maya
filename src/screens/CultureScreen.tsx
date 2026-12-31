import React, { useMemo, useState } from 'react';
import { CalendarPlus, Heart, Plus, Search, Star, Trash2 } from 'lucide-react';
import { usePlannerStore } from '../store/usePlannerStore';
import type { MediaStatus, MediaType } from '../types/models';

const TABS: { id: MediaType; icon: string; label: string; unit: string; step: number; creatorPlaceholder: string }[] = [
  { id: 'book', icon: '📚', label: 'Kitaplar', unit: 'sayfa', step: 10, creatorPlaceholder: 'Yazar' },
  { id: 'screen', icon: '🎬', label: 'Dizi & Film', unit: 'bölüm', step: 1, creatorPlaceholder: 'Yönetmen / Platform' },
  { id: 'anime', icon: '🌸', label: 'Anime', unit: 'bölüm', step: 1, creatorPlaceholder: 'Stüdyo / Tür' },
  { id: 'manga', icon: '📖', label: 'Manga / Webtoon', unit: 'chapter', step: 1, creatorPlaceholder: 'Çizer / Tür' },
];

const STATUS_LABELS: Record<MediaStatus, { label: string; bg: string }> = {
  planned: { label: 'Listede', bg: 'var(--blue-light)' },
  active: { label: 'Devam ediyor', bg: 'var(--butter-light)' },
  completed: { label: 'Bitti', bg: 'var(--mint-light)' },
  paused: { label: 'Beklemede', bg: 'var(--lilac-light)' },
};

export const CultureScreen: React.FC = () => {
  const mediaItems = usePlannerStore((s) => s.mediaItems);
  const addMediaItem = usePlannerStore((s) => s.addMediaItem);
  const updateMediaItem = usePlannerStore((s) => s.updateMediaItem);
  const bumpMediaProgress = usePlannerStore((s) => s.bumpMediaProgress);
  const deleteMediaItem = usePlannerStore((s) => s.deleteMediaItem);
  const sendMediaToToday = usePlannerStore((s) => s.sendMediaToToday);

  const [activeTab, setActiveTab] = useState<MediaType>('book');
  const [filterStatus, setFilterStatus] = useState<'all' | MediaStatus | 'fav'>('all');
  const [search, setSearch] = useState('');

  // Yeni kayıt formu
  const [title, setTitle] = useState('');
  const [creator, setCreator] = useState('');
  const [subtype, setSubtype] = useState('Dizi');
  const [total, setTotal] = useState('');
  const [notes, setNotes] = useState('');

  const tabInfo = TABS.find((t) => t.id === activeTab) ?? TABS[0];

  const filtered = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr-TR');
    return mediaItems.filter((m) => {
      if (m.mediaType !== activeTab) return false;
      if (filterStatus === 'fav' && !m.isFavorite) return false;
      if (filterStatus !== 'all' && filterStatus !== 'fav' && m.status !== filterStatus) return false;
      if (q && !m.title.toLocaleLowerCase('tr-TR').includes(q) && !m.creator.toLocaleLowerCase('tr-TR').includes(q)) {
        return false;
      }
      return true;
    });
  }, [mediaItems, activeTab, filterStatus, search]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await addMediaItem({
      mediaType: activeTab,
      subtype: activeTab === 'screen' ? subtype : '',
      title,
      creator,
      total: Number(total) || 0,
      notes,
      status: 'planned',
    });
    setTitle('');
    setCreator('');
    setTotal('');
    setNotes('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h1 style={{ fontSize: 24 }}>Kültür & İzleme/Okuma Köşesi</h1>
          <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 700 }}>
            Her ilerlemede +10 🪙, bitirince +30 🪙 Mim Coin kazanırsın!
          </div>
        </div>

        {/* 4 Ayrı Liste Sekmesi */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {TABS.map((t) => {
            const count = mediaItems.filter((m) => m.mediaType === t.id).length;
            return (
              <button
                key={t.id}
                type="button"
                className={`pixel-btn ${activeTab === t.id ? 'pixel-btn--pink' : ''}`}
                style={{ padding: '6px 11px', fontSize: 12.5 }}
                onClick={() => setActiveTab(t.id)}
              >
                {t.icon} {t.label} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Bu Yılki Kültür Özeti */}
      <div
        className="pixel-card"
        style={{
          padding: '10px 14px',
          background: 'var(--lilac-light)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 10,
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        <span>✨ Bu Yıl Bitirilenler:</span>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <span>📚 {mediaItems.filter((m) => m.mediaType === 'book' && m.status === 'completed').length} Kitap</span>
          <span>🎬 {mediaItems.filter((m) => m.mediaType === 'screen' && m.status === 'completed').length} Dizi/Film</span>
          <span>🌸 {mediaItems.filter((m) => m.mediaType === 'anime' && m.status === 'completed').length} Anime</span>
          <span>📖 {mediaItems.filter((m) => m.mediaType === 'manga' && m.status === 'completed').length} Manga</span>
        </div>
      </div>

      {/* Yeni Eser Ekleme Formu */}
      <form className="pixel-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 8 }} onSubmit={(e) => void handleAdd(e)}>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {activeTab === 'screen' && (
            <select
              className="pixel-input"
              style={{ width: 95 }}
              value={subtype}
              onChange={(e) => setSubtype(e.target.value)}
            >
              <option value="Dizi">Dizi</option>
              <option value="Film">Film</option>
            </select>
          )}
          <input
            type="text"
            className="pixel-input"
            style={{ flex: 2, minWidth: 170 }}
            placeholder={`${tabInfo.label} adı...`}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <input
            type="text"
            className="pixel-input"
            style={{ flex: 1, minWidth: 130 }}
            placeholder={tabInfo.creatorPlaceholder}
            value={creator}
            onChange={(e) => setCreator(e.target.value)}
          />
          <input
            type="number"
            min={0}
            className="pixel-input"
            style={{ width: 115 }}
            placeholder={`Toplam ${tabInfo.unit}`}
            value={total}
            onChange={(e) => setTotal(e.target.value)}
          />
          <button type="submit" className="pixel-btn pixel-btn--mint">
            <Plus size={15} /> Ekle
          </button>
        </div>
        <input
          type="text"
          className="pixel-input"
          style={{ fontSize: 13, padding: '6px 10px' }}
          placeholder="Favori alıntı veya kısa not (isteğe bağlı)..."
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
        />
      </form>

      {/* Arama ve Durum Filtresi */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
          {(
            [
              ['all', 'Tümü'],
              ['active', 'Devam'],
              ['planned', 'Listede'],
              ['completed', 'Bitti'],
              ['paused', 'Beklemede'],
              ['fav', '♥ Favori'],
            ] as ['all' | MediaStatus | 'fav', string][]
          ).map(([id, lbl]) => (
            <button
              key={id}
              type="button"
              className={`pixel-btn ${filterStatus === id ? 'pixel-btn--lilac' : ''}`}
              style={{ padding: '4px 9px', fontSize: 12, boxShadow: '0 2px 0 var(--ink)' }}
              onClick={() => setFilterStatus(id)}
            >
              {lbl}
            </button>
          ))}
        </div>

        <div style={{ position: 'relative', minWidth: 190 }}>
          <Search size={14} style={{ position: 'absolute', left: 9, top: 10, color: 'var(--ink-soft)' }} />
          <input
            type="text"
            className="pixel-input"
            style={{ padding: '6px 10px 6px 28px', fontSize: 13 }}
            placeholder="Ara..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Liste Kartları */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 12 }}>
        {filtered.length === 0 ? (
          <div className="pixel-card" style={{ padding: 22, background: 'var(--bg)', color: 'var(--ink-soft)', textAlign: 'center', gridColumn: '1 / -1' }}>
            {tabInfo.icon} Bu listede henüz kayıt yok. Yukarıdan ilk {tabInfo.label.toLocaleLowerCase('tr-TR')} kaydını ekleyebilirsin!
          </div>
        ) : (
          filtered.map((item) => {
            const st = STATUS_LABELS[item.status];
            const pct = item.total > 0 ? Math.min(100, Math.round((item.progress / item.total) * 100)) : item.status === 'completed' ? 100 : 0;

            return (
              <div
                key={item.id}
                className="pixel-card"
                style={{ padding: 13, background: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 8 }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: 800, fontSize: 15, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span>{item.title}</span>
                      {item.subtype && (
                        <span style={{ fontSize: 10.5, padding: '1px 6px', border: '1.5px solid var(--ink)', borderRadius: 3, background: 'var(--butter-light)' }}>
                          {item.subtype}
                        </span>
                      )}
                    </div>
                    {item.creator && (
                      <div style={{ fontSize: 12, color: 'var(--ink-soft)', fontWeight: 700 }}>{item.creator}</div>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: 2 }}>
                    <button
                      type="button"
                      className="pixel-btn pixel-btn--ghost"
                      style={{ padding: 4 }}
                      onClick={() => void updateMediaItem(item.id, { isFavorite: !item.isFavorite })}
                      title="Favori"
                    >
                      <Heart size={15} fill={item.isFavorite ? '#F5A9C4' : 'none'} color="#4B3A55" />
                    </button>
                    <button
                      type="button"
                      className="pixel-btn pixel-btn--ghost"
                      style={{ padding: 4 }}
                      onClick={() => void deleteMediaItem(item.id)}
                      title="Sil"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>

                {/* Durum & Yıldız Puan */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <select
                    value={item.status}
                    onChange={(e) => void updateMediaItem(item.id, { status: e.target.value as MediaStatus })}
                    style={{
                      padding: '3px 7px',
                      borderRadius: 4,
                      border: '1.5px solid var(--ink)',
                      background: st.bg,
                      fontSize: 11.5,
                      fontWeight: 800,
                    }}
                  >
                    <option value="planned">Listede</option>
                    <option value="active">Devam ediyor</option>
                    <option value="completed">Bitti</option>
                    <option value="paused">Beklemede</option>
                  </select>

                  <div style={{ display: 'flex', gap: 2 }}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => void updateMediaItem(item.id, { rating: n })}
                        style={{ background: 'none', border: 'none', padding: 1, cursor: 'pointer' }}
                      >
                        <Star size={14} fill={n <= item.rating ? '#F9E2A0' : 'none'} color="#4B3A55" />
                      </button>
                    ))}
                  </div>
                </div>

                {/* İlerleme Çubuğu + Hızlı Artır */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, fontWeight: 700, marginBottom: 4 }}>
                    <span>
                      {item.progress}
                      {item.total > 0 ? ` / ${item.total}` : ''} {tabInfo.unit}
                    </span>
                    {item.total > 0 && <span>%{pct}</span>}
                  </div>
                  <div style={{ height: 8, background: 'var(--bg)', border: '1.5px solid var(--ink)', borderRadius: 2, overflow: 'hidden' }}>
                    <div style={{ width: `${pct}%`, height: '100%', background: 'var(--pink)', transition: 'width 0.25s ease' }} />
                  </div>
                </div>

                {item.notes && (
                  <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', background: 'var(--bg)', padding: '6px 8px', borderRadius: 4 }}>
                    &ldquo;{item.notes}&rdquo;
                  </div>
                )}

                <div style={{ display: 'flex', gap: 6, marginTop: 'auto' }}>
                  <button
                    type="button"
                    className="pixel-btn pixel-btn--mint"
                    style={{ flex: 1, padding: '5px 8px', fontSize: 12 }}
                    onClick={() => void bumpMediaProgress(item.id, tabInfo.step)}
                  >
                    +{tabInfo.step} {tabInfo.unit} (+10 🪙)
                  </button>
                  <button
                    type="button"
                    className="pixel-btn pixel-btn--blue"
                    style={{ padding: '5px 8px', fontSize: 12 }}
                    onClick={() => void sendMediaToToday(item.id)}
                    title="Bugünün görev listesine ekle"
                  >
                    <CalendarPlus size={13} /> Bugüne
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
