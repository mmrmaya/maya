import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ImagePlus,
  Maximize2,
  Minimize2,
  RotateCcw,
  RotateCw,
  StickyNote,
  Trash2,
} from 'lucide-react';
import { usePlannerStore } from '../store/usePlannerStore';
import type { BoardItem } from '../types/models';

const NOTE_COLORS = ['#F9E2A0', '#FCE4EE', '#EFE8FA', '#E5F6EC', '#E4F2FC'];

export const BoardScreen: React.FC = () => {
  const boardItems = usePlannerStore((s) => s.boardItems);
  const addBoardItem = usePlannerStore((s) => s.addBoardItem);
  const updateBoardItem = usePlannerStore((s) => s.updateBoardItem);
  const bringBoardForward = usePlannerStore((s) => s.bringBoardForward);
  const sendBoardBackward = usePlannerStore((s) => s.sendBoardBackward);
  const deleteBoardItem = usePlannerStore((s) => s.deleteBoardItem);

  const [noteText, setNoteText] = useState('');
  const [noteColor, setNoteColor] = useState(NOTE_COLORS[0]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleAddNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    await addBoardItem({
      itemType: 'note',
      content: noteText.trim(),
      x: 30 + (boardItems.length * 24) % 240,
      y: 30 + (boardItems.length * 20) % 180,
      width: 170,
      height: 130,
      rotation: ((boardItems.length % 5) - 2) * 2,
      color: noteColor,
    });
    setNoteText('');
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const dataUrl = String(reader.result ?? '');
      // Electron'da yerel medya klasörüne de kopyala
      if (window.electronAPI?.isElectron && dataUrl.includes(',')) {
        const b64 = dataUrl.split(',')[1];
        await window.electronAPI.saveMedia(`${Date.now()}-${file.name}`, b64);
      }
      await addBoardItem({
        itemType: 'photo',
        content: dataUrl,
        x: 40 + (boardItems.length * 22) % 220,
        y: 40 + (boardItems.length * 18) % 160,
        width: 190,
        height: 170,
        rotation: 0,
        color: '#FFFFFF',
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleDragStart = (e: React.PointerEvent, item: BoardItem) => {
    e.stopPropagation();
    setSelectedId(item.id);
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = item.x;
    const origY = item.y;

    let latestX = origX;
    let latestY = origY;

    const onMove = (ev: PointerEvent) => {
      latestX = Math.max(0, origX + (ev.clientX - startX));
      latestY = Math.max(0, origY + (ev.clientY - startY));
      const el = document.getElementById(`board-item-${item.id}`);
      if (el) {
        el.style.left = `${latestX}px`;
        el.style.top = `${latestY}px`;
      }
    };
    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (latestX !== origX || latestY !== origY) {
        void updateBoardItem(item.id, { x: latestX, y: latestY });
      }
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  };

  const selectedItem = boardItems.find((b) => b.id === selectedId) ?? null;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, flex: 1, minHeight: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 25 }}>Hayal Panosu</h1>
          <div style={{ fontSize: 13, color: 'var(--ink-soft)', fontWeight: 700 }}>
            Fotoğraf ve not ekle · Sürükleyerek taşı · Seçip döndür, boyutlandır, öne/arkaya al!
          </div>
        </div>

        <div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => void handlePhotoUpload(e)}
          />
          <button type="button" className="pixel-btn pixel-btn--blue" onClick={() => fileRef.current?.click()}>
            <ImagePlus size={15} /> Fotoğraf Ekle
          </button>
        </div>
      </div>

      {/* Not ekleme çubuğu + seçili öğe araçları */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <form onSubmit={(e) => void handleAddNote(e)} style={{ display: 'flex', gap: 6, flex: 1, minWidth: 260 }}>
          <input
            type="text"
            className="pixel-input"
            placeholder="Hayal panona tatlı bir not yaz..."
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
          />
          <div style={{ display: 'flex', gap: 3, alignItems: 'center' }}>
            {NOTE_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setNoteColor(c)}
                style={{
                  width: 22,
                  height: 22,
                  borderRadius: 4,
                  background: c,
                  border: noteColor === c ? '2px solid var(--ink)' : '1px solid rgba(75,58,85,0.25)',
                  cursor: 'pointer',
                }}
              />
            ))}
          </div>
          <button type="submit" className="pixel-btn pixel-btn--butter">
            <StickyNote size={15} /> Not Ekle
          </button>
        </form>

        {selectedItem && (
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="pixel-btn"
              style={{ padding: 6 }}
              title="Sola döndür"
              onClick={() => void updateBoardItem(selectedItem.id, { rotation: selectedItem.rotation - 10 })}
            >
              <RotateCcw size={14} />
            </button>
            <button
              type="button"
              className="pixel-btn"
              style={{ padding: 6 }}
              title="Sağa döndür"
              onClick={() => void updateBoardItem(selectedItem.id, { rotation: selectedItem.rotation + 10 })}
            >
              <RotateCw size={14} />
            </button>
            <button
              type="button"
              className="pixel-btn"
              style={{ padding: 6 }}
              title="Büyüt"
              onClick={() =>
                void updateBoardItem(selectedItem.id, {
                  width: Math.min(360, selectedItem.width + 24),
                  height: Math.min(360, selectedItem.height + 24),
                })
              }
            >
              <Maximize2 size={14} />
            </button>
            <button
              type="button"
              className="pixel-btn"
              style={{ padding: 6 }}
              title="Küçült"
              onClick={() =>
                void updateBoardItem(selectedItem.id, {
                  width: Math.max(100, selectedItem.width - 24),
                  height: Math.max(90, selectedItem.height - 24),
                })
              }
            >
              <Minimize2 size={14} />
            </button>
            <button
              type="button"
              className="pixel-btn"
              style={{ padding: 6 }}
              title="Öne al"
              onClick={() => void bringBoardForward(selectedItem.id)}
            >
              <ArrowUp size={14} />
            </button>
            <button
              type="button"
              className="pixel-btn"
              style={{ padding: 6 }}
              title="Arkaya al"
              onClick={() => void sendBoardBackward(selectedItem.id)}
            >
              <ArrowDown size={14} />
            </button>
            <button
              type="button"
              className="pixel-btn pixel-btn--pink"
              style={{ padding: 6 }}
              title="Sil"
              onClick={async () => {
                await deleteBoardItem(selectedItem.id);
                setSelectedId(null);
              }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        )}
      </div>

      {/* Mantar Pano Tuvali */}
      <div
        className="pixel-card"
        onClick={() => setSelectedId(null)}
        style={{
          flex: 1,
          minHeight: 380,
          position: 'relative',
          overflow: 'auto',
          backgroundColor: '#F6E5D4',
          backgroundImage: 'radial-gradient(rgba(75,58,85,0.12) 1.5px, transparent 1.5px)',
          backgroundSize: '18px 18px',
        }}
      >
        {boardItems.length === 0 && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: 'var(--ink-soft)',
              fontWeight: 700,
              padding: 20,
              textAlign: 'center',
            }}
          >
            Hayal panon seni bekliyor! Yukarıdan ilham veren fotoğraflar veya renkli notlar ekleyebilirsin ✨
          </div>
        )}

        {boardItems.map((item) => {
          const isSelected = item.id === selectedId;
          return (
            <div
              key={item.id}
              id={`board-item-${item.id}`}
              onPointerDown={(e) => handleDragStart(e, item)}
              onClick={(e) => {
                e.stopPropagation();
                setSelectedId(item.id);
              }}
              style={{
                position: 'absolute',
                left: item.x,
                top: item.y,
                width: item.width,
                height: item.height,
                zIndex: item.zIndex,
                transform: `rotate(${item.rotation}deg)`,
                background: item.color,
                border: isSelected ? '3px solid #E482A8' : '2px solid var(--ink)',
                borderRadius: 4,
                boxShadow: '0 3px 0 var(--ink)',
                cursor: 'grab',
                padding: item.itemType === 'photo' ? 6 : 12,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
              }}
            >
              {item.itemType === 'photo' ? (
                <img
                  src={item.content}
                  alt="Pano fotoğrafı"
                  draggable={false}
                  style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: 2 }}
                />
              ) : (
                <div style={{ fontWeight: 700, fontSize: 14, textAlign: 'center', wordBreak: 'break-word' }}>
                  {item.content}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
