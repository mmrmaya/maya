import React, { useState } from 'react';
import { Coins, Lock, Sparkles } from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { usePlannerStore, type MimAnimState } from '../store/usePlannerStore';
import { MimLiveSprite, WardrobeItemThumb } from '../maya/MimLiveSprite';
import { KawaiiAquarium, KawaiiBirdPet, KawaiiFloorPet } from '../maya/KawaiiPets';
import {
  ACCESSORIES,
  AQUARIUM_PETS,
  BIRD_PETS,
  BOTTOMS,
  DRESSES,
  FACE_STYLES,
  FLOOR_PETS,
  HAIR_COLORS,
  HAIR_STYLES,
  ROOM_THEMES,
  SHOES,
  SKIN_TONES,
  TOPS,
  type WardrobeOption,
} from '../maya/wardrobeCatalog';
import type { Outfit } from '../types/models';

type WardrobeTab =
  | 'hairId'
  | 'hairColorId'
  | 'skinToneId'
  | 'faceId'
  | 'accessoryId'
  | 'dressId'
  | 'topId'
  | 'bottomId'
  | 'shoeId'
  | 'roomThemeId'
  | 'pets';

const OUTFIT_TABS: { key: Exclude<WardrobeTab, 'pets'>; label: string; items: WardrobeOption[] }[] = [
  { key: 'hairId', label: `Saç (${HAIR_STYLES.length})`, items: HAIR_STYLES },
  { key: 'hairColorId', label: `Saç Rengi (${HAIR_COLORS.length})`, items: HAIR_COLORS },
  { key: 'skinToneId', label: `Ten (${SKIN_TONES.length})`, items: SKIN_TONES },
  { key: 'faceId', label: `Yüz (${FACE_STYLES.length})`, items: FACE_STYLES },
  { key: 'accessoryId', label: `Aksesuar (${ACCESSORIES.length})`, items: ACCESSORIES },
  { key: 'dressId', label: `👗 Elbise (${DRESSES.length - 1})`, items: DRESSES },
  { key: 'topId', label: `Kazak/Gömlek (${TOPS.length})`, items: TOPS },
  { key: 'bottomId', label: `Etek/Pantolon (${BOTTOMS.length})`, items: BOTTOMS },
  { key: 'shoeId', label: `Ayakkabı (${SHOES.length})`, items: SHOES },
  { key: 'roomThemeId', label: `Oda (${ROOM_THEMES.length})`, items: ROOM_THEMES },
];

const PRESET_SLOTS = [
  { id: 'slot1', label: '🎒 Okul' },
  { id: 'slot2', label: '🧸 Pijama' },
  { id: 'slot3', label: '🕵️ Ajan' },
  { id: 'slot4', label: '🌸 Özel' },
];

const ROOM_DECORS = [
  { id: 'none', label: 'Dekor Yok', icon: '✨' },
  { id: 'candle', label: 'Kokulu Mum', icon: '🕯️' },
  { id: 'cactus', label: 'Mini Kaktüs', icon: '🌵' },
  { id: 'teddy', label: 'Peluş Ayıcık', icon: '🧸' },
  { id: 'snowglobe', label: 'Kar Küresi', icon: '🔮' },
  { id: 'teacup', label: 'Pembe Çay', icon: '🍵' },
];

export const WardrobeScreen: React.FC = () => {
  const outfit = useAppStore((s) => s.outfit);
  const settings = useAppStore((s) => s.settings);
  const updateOutfit = useAppStore((s) => s.updateOutfit);
  const updateSettings = useAppStore((s) => s.updateSettings);

  const inventory = usePlannerStore((s) => s.inventory);
  const unlockChestItem = usePlannerStore((s) => s.unlockChestItem);
  const petSlots = usePlannerStore((s) => s.petSlots);
  const updatePetSlots = usePlannerStore((s) => s.updatePetSlots);
  const toggleAquariumPet = usePlannerStore((s) => s.toggleAquariumPet);

  const [activeTab, setActiveTab] = useState<WardrobeTab>('hairId');
  const [previewPose, setPreviewPose] = useState<MimAnimState>('idle');
  const [notice, setNotice] = useState<string | null>(null);

  const isUnlocked = (opt: WardrobeOption) => {
    if (!opt.price) return true;
    return inventory.some((i) => i.itemId === opt.id && i.unlocked);
  };

  const tryPurchase = async (opt: WardrobeOption, category: string): Promise<boolean> => {
    if (isUnlocked(opt)) return true;
    const cost = opt.price ?? 0;
    const ok = await unlockChestItem(opt.id, category, cost);
    if (!ok) {
      const need = cost - settings.starsBalance;
      setNotice(`"${opt.label}" için ${need} 🪙 daha gerekiyor — görev, blok veya kitap/anime bitirerek kolayca biriktirebilirsin!`);
      return false;
    }
    setNotice(`"${opt.label}" satın alındı ve kalıcı olarak açıldı! ✨`);
    return true;
  };

  const handleSelectOutfit = async (key: Exclude<WardrobeTab, 'pets'>, opt: WardrobeOption) => {
    const ok = await tryPurchase(opt, key);
    if (!ok) return;
    // Üst veya Alt seçilince elbise otomatik kalkar ki kombin görünsün
    if (key === 'topId' || key === 'bottomId') {
      await updateOutfit({ [key]: opt.id, dressId: 'none' } as Partial<Outfit>);
    } else {
      await updateOutfit({ [key]: opt.id } as Partial<Outfit>);
    }
  };

  const currentOutfitTab = OUTFIT_TABS.find((t) => t.key === activeTab);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
        <div>
          <h1 style={{ fontSize: 24 }}>Dolap & Evcil Hayvan Mağazası</h1>
          <div style={{ fontSize: 12.5, color: 'var(--ink-soft)', fontWeight: 700 }}>
            Saç modelleri aksesuarsızdır — şapka/bere ve aksesuarları Aksesuar sekmesinden ayrı seçebilirsin!
          </div>
        </div>
        <div
          className="pixel-card"
          style={{
            padding: '6px 12px',
            background: 'var(--butter-light)',
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            fontSize: 14,
          }}
        >
          <Coins size={16} color="#C98A2E" /> {settings.starsBalance} 🪙 Mim Coin
        </div>
      </div>

      {notice && (
        <div
          className="pixel-card"
          style={{
            padding: 10,
            background: 'var(--butter-light)',
            fontSize: 13,
            fontWeight: 700,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
          }}
        >
          <span>✨ {notice}</span>
          <button type="button" className="pixel-btn" style={{ padding: '3px 8px', fontSize: 12 }} onClick={() => setNotice(null)}>
            Tamam
          </button>
        </div>
      )}

      <div className="wardrobe-layout">
        {/* Canlı Önizleme (Mim + 3 Pet Yuvası!) */}
        <div
          className="pixel-card"
          style={{
            padding: 14,
            background: 'var(--pink-light)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div className="font-pixel" style={{ fontSize: 15 }}>Canlı Önizleme</div>
          <div
            className="pixel-card"
            style={{
              padding: 12,
              background: '#FFFDF9',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 6 }}>
              <MimLiveSprite outfit={outfit} state={previewPose} height={176} />
              {petSlots.birdPet !== 'none' && <KawaiiBirdPet birdId={petSlots.birdPet} size={46} />}
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'center', gap: 8 }}>
              <KawaiiFloorPet petId={petSlots.floorPet} size={68} />
              {petSlots.aquariumPets.length > 0 && <KawaiiAquarium pets={petSlots.aquariumPets} width={86} />}
            </div>
          </div>

          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
            {(
              [
                ['idle', 'Duruş'],
                ['study', 'Okuma'],
                ['cook', 'Mutfak'],
                ['sport', 'Spor'],
                ['celebrate', 'Kutla'],
                ['sleep', 'Uyku'],
              ] as [MimAnimState, string][]
            ).map(([st, lbl]) => (
              <button
                key={st}
                type="button"
                className={`pixel-btn ${previewPose === st ? 'pixel-btn--lilac' : ''}`}
                style={{ fontSize: 11, padding: '4px 7px', boxShadow: '0 2px 0 var(--ink)' }}
                onClick={() => setPreviewPose(st)}
              >
                {lbl}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="pixel-btn pixel-btn--pink"
            style={{ width: '100%', fontSize: 12, padding: '7px 8px' }}
            onClick={() =>
              void updateOutfit({
                hairId: 'fluffy_curl',
                hairColorId: 'plum_purple',
                accessoryId: 'bow_and_glasses',
                dressId: 'none',
                topId: 'lilac_cozy_cardigan',
                bottomId: 'cozy_pajama_pants',
                shoeId: 'bunny_slippers',
              })
            }
          >
            🎀 Özel Kurdeleli Kombin
          </button>

          {/* 4 Özel Kombin Slotu (Kaydet & Tek Tıkla Giy!) */}
          <div style={{ width: '100%', borderTop: '2px dashed var(--ink-muted)', paddingTop: 8 }}>
            <div style={{ fontSize: 11.5, fontWeight: 700, marginBottom: 5, textAlign: 'center' }}>
              💾 Kayıtlı Kombinlerim
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
              {PRESET_SLOTS.map((slot) => {
                const raw = (settings.monthlyIntentions as Record<string, string>)[`__preset_${slot.id}`];
                const saved = raw ? (JSON.parse(raw) as Partial<Outfit>) : null;
                return (
                  <div key={slot.id} style={{ display: 'flex', gap: 2 }}>
                    <button
                      type="button"
                      className={`pixel-btn ${saved ? 'pixel-btn--butter' : ''}`}
                      style={{ flex: 1, fontSize: 10.5, padding: '4px 4px', boxShadow: '0 2px 0 var(--ink)' }}
                      title={saved ? 'Kayıtlı kombini giy' : 'Önce 💾 ile kaydet'}
                      onClick={() => {
                        if (saved) {
                          void updateOutfit(saved);
                          setNotice(`${slot.label} kombini giyildi! ✨`);
                        } else {
                          setNotice(`${slot.label} slotu boş — yanındaki 💾 düğmesiyle şu anki kombini kaydedebilirsin.`);
                        }
                      }}
                    >
                      {slot.label}
                    </button>
                    <button
                      type="button"
                      className="pixel-btn"
                      style={{ fontSize: 10.5, padding: '4px 5px', boxShadow: '0 2px 0 var(--ink)' }}
                      title="Şu anki kombini buraya kaydet"
                      onClick={() => {
                        void updateSettings({
                          monthlyIntentions: {
                            ...settings.monthlyIntentions,
                            [`__preset_${slot.id}`]: JSON.stringify(outfit),
                          },
                        });
                        setNotice(`Şu anki kombinin "${slot.label}" slotuna kaydedildi! 💾`);
                      }}
                    >
                      💾
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sekmeler & Ürün Izgarası */}
        <div className="pixel-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
            {OUTFIT_TABS.map((tab) => (
              <button
                key={tab.key}
                type="button"
                className={`pixel-btn ${activeTab === tab.key ? 'pixel-btn--pink' : ''}`}
                style={{ fontSize: 11.5, padding: '5px 9px' }}
                onClick={() => setActiveTab(tab.key)}
              >
                {tab.label}
              </button>
            ))}
            <button
              type="button"
              className={`pixel-btn ${activeTab === 'pets' ? 'pixel-btn--mint' : 'pixel-btn--butter'}`}
              style={{ fontSize: 12, padding: '5px 10px' }}
              onClick={() => setActiveTab('pets')}
            >
              🐾 Evcil Hayvanlar & Akvaryum
            </button>
          </div>

          {activeTab !== 'pets' && currentOutfitTab ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(126px, 1fr))', gap: 10 }}>
                {currentOutfitTab.items.map((opt) => {
                  const selected = outfit[currentOutfitTab.key] === opt.id;
                  const unlocked = isUnlocked(opt);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => void handleSelectOutfit(currentOutfitTab.key, opt)}
                      className={`pixel-btn ${selected ? 'pixel-btn--mint' : ''}`}
                      style={{
                        padding: '10px 8px',
                        flexDirection: 'column',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 6,
                        fontSize: 12,
                        minHeight: 112,
                        opacity: unlocked ? 1 : 0.92,
                      }}
                    >
                      {currentOutfitTab.key === 'roomThemeId' ? (
                        opt.color && (
                          <span
                            style={{
                              width: 48,
                              height: 48,
                              borderRadius: 6,
                              background: opt.color,
                              border: '2px solid var(--ink)',
                              flexShrink: 0,
                            }}
                          />
                        )
                      ) : (
                        <WardrobeItemThumb
                          category={currentOutfitTab.key}
                          itemId={opt.id}
                          outfit={outfit}
                          size={50}
                        />
                      )}
                      <span style={{ textAlign: 'center', lineHeight: 1.25 }}>{opt.label}</span>
                      {!unlocked ? (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 2,
                            fontSize: 11,
                            color: '#9E681E',
                            background: 'var(--butter-light)',
                            padding: '1px 6px',
                            borderRadius: 4,
                            border: '1.5px solid var(--ink)',
                          }}
                        >
                          <Lock size={10} /> {opt.price}🪙
                        </span>
                      ) : selected ? (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 10.5, fontWeight: 700 }}>
                          <Sparkles size={11} /> Giydi
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>

              {/* Oda sekmesindeyken Masa/Raf Mini Dekor Seçici! */}
              {activeTab === 'roomThemeId' && (
                <div style={{ borderTop: '2px dashed var(--ink-muted)', paddingTop: 12 }}>
                  <div className="font-pixel" style={{ fontSize: 14, marginBottom: 8 }}>
                    🪴 Masa & Oda Mini Dekoru
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(145px, 1fr))', gap: 8 }}>
                    {ROOM_DECORS.map((d) => {
                      const curDecor = (settings.monthlyIntentions as Record<string, string>).__roomDecor ?? 'none';
                      const sel = curDecor === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          className={`pixel-btn ${sel ? 'pixel-btn--pink' : ''}`}
                          style={{ fontSize: 12, padding: '8px 10px', justifyContent: 'flex-start' }}
                          onClick={() => {
                            void updateSettings({
                              monthlyIntentions: { ...settings.monthlyIntentions, __roomDecor: d.id },
                            });
                            setNotice(`Oda dekoru "${d.label}" olarak güncellendi! ✨`);
                          }}
                        >
                          <span>{d.icon}</span>
                          <span>{d.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Yuva 1: Halı Arkadaşı (15 Farklı Hayvan: Kediler, Köpekler, Orman & Çiftlik Dostları) */}
              <div>
                <div className="font-pixel" style={{ fontSize: 14, marginBottom: 8 }}>
                  🐱🐶🐨🐼🦊 Yuva 1 · Halı Arkadaşı (Kediler, Köpekler, Orman & Çiftlik Dostları)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(172px, 1fr))', gap: 8 }}>
                  {FLOOR_PETS.map((pet) => {
                    const selected = petSlots.floorPet === pet.id;
                    const unlocked = isUnlocked(pet);
                    return (
                      <button
                        key={pet.id}
                        type="button"
                        className={`pixel-btn ${selected ? 'pixel-btn--mint' : ''}`}
                        style={{ padding: 8, justifyContent: 'flex-start', fontSize: 12 }}
                        onClick={async () => {
                          if (!(await tryPurchase(pet, 'floor_pet'))) return;
                          await updatePetSlots({ floorPet: pet.id });
                        }}
                      >
                        {pet.id !== 'none' && <KawaiiFloorPet petId={pet.id} size={42} animate={false} />}
                        <span style={{ flex: 1, textAlign: 'left' }}>{pet.label}</span>
                        {!unlocked ? (
                          <span style={{ fontSize: 11, color: '#9E681E' }}>{pet.price}🪙</span>
                        ) : selected ? (
                          <Sparkles size={13} />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Yuva 2: Kuş Tüneği */}
              <div>
                <div className="font-pixel" style={{ fontSize: 14, marginBottom: 8 }}>
                  🐦🦜 Yuva 2 · Kuş Tüneği (Muhabbet Kuşu & Papağan)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))', gap: 8 }}>
                  {BIRD_PETS.map((bird) => {
                    const selected = petSlots.birdPet === bird.id;
                    const unlocked = isUnlocked(bird);
                    return (
                      <button
                        key={bird.id}
                        type="button"
                        className={`pixel-btn ${selected ? 'pixel-btn--blue' : ''}`}
                        style={{ padding: 8, justifyContent: 'flex-start', fontSize: 12 }}
                        onClick={async () => {
                          if (!(await tryPurchase(bird, 'bird_pet'))) return;
                          await updatePetSlots({ birdPet: bird.id });
                        }}
                      >
                        {bird.id !== 'none' && <KawaiiBirdPet birdId={bird.id} size={30} animate={false} />}
                        <span style={{ flex: 1, textAlign: 'left' }}>{bird.label}</span>
                        {!unlocked ? (
                          <span style={{ fontSize: 11, color: '#9E681E' }}>{bird.price}🪙</span>
                        ) : selected ? (
                          <Sparkles size={13} />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Yuva 3: Cam Akvaryum Köşesi (Çoklu seçim!) */}
              <div>
                <div className="font-pixel" style={{ fontSize: 14, marginBottom: 8 }}>
                  🐠🐢 Yuva 3 · Cam Akvaryum Köşesi (Hepsi birlikte yüzebilir!)
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 8 }}>
                  {AQUARIUM_PETS.map((aq) => {
                    const active = petSlots.aquariumPets.includes(aq.id);
                    const unlocked = isUnlocked(aq);
                    return (
                      <button
                        key={aq.id}
                        type="button"
                        className={`pixel-btn ${active ? 'pixel-btn--pink' : ''}`}
                        style={{ padding: 9, justifyContent: 'flex-start', fontSize: 12 }}
                        onClick={async () => {
                          if (!(await tryPurchase(aq, 'aquarium_pet'))) return;
                          await toggleAquariumPet(aq.id);
                        }}
                      >
                        <span
                          style={{
                            width: 16,
                            height: 16,
                            borderRadius: '50%',
                            background: aq.color,
                            border: '2px solid var(--ink)',
                            flexShrink: 0,
                          }}
                        />
                        <span style={{ flex: 1, textAlign: 'left' }}>{aq.label}</span>
                        {!unlocked ? (
                          <span style={{ fontSize: 11, color: '#9E681E' }}>{aq.price}🪙</span>
                        ) : active ? (
                          <span>✓ Akvaryumda</span>
                        ) : (
                          <span>Ekle</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
