import React, { useState } from 'react';
import { MIM_QUOTES, PATI_QUOTES } from '../i18n/mimQuotes';
import { useAppStore } from '../store/useAppStore';
import { usePlannerStore } from '../store/usePlannerStore';
import type { NavScreen } from '../types/models';
import { getTimeOfDay, todayIso } from '../utils/date';
import { playSoftChime } from '../utils/sound';
import { MimLiveSprite } from './MimLiveSprite';
import { KawaiiAquarium, KawaiiBirdPet, KawaiiFloorPet } from './KawaiiPets';
import { WeatherOverlay, type WeatherEffect } from './WeatherOverlay';

import bedroomImg from '../../public/rooms/bedroom.jpg';
import kitchenImg from '../../public/rooms/kitchen.jpg';
import studyImg from '../../public/rooms/study.jpg';
import sportImg from '../../public/rooms/sport.jpg';
import poolImg from '../../public/rooms/pool.jpg';

interface MainRoomSceneProps {
  onNavigate: (screen: NavScreen) => void;
  onOpenCookie: () => void;
  onOpenCapsules?: () => void;
  hasReadyCapsule?: boolean;
  weather?: WeatherEffect;
  activeLabel: string;
  activeClockText: string | null;
}

export const MainRoomScene: React.FC<MainRoomSceneProps> = ({
  onNavigate,
  onOpenCookie,
  onOpenCapsules,
  hasReadyCapsule = false,
  weather = 'none',
  activeLabel,
  activeClockText,
}) => {
  const outfit = useAppStore((s) => s.outfit);
  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const mimState = usePlannerStore((s) => s.mimState);
  const mimSpeech = usePlannerStore((s) => s.mimSpeech);
  const sayMim = usePlannerStore((s) => s.sayMim);
  const setMorningModalOpen = usePlannerStore((s) => s.setMorningModalOpen);
  const setClueBoardOpen = usePlannerStore((s) => s.setClueBoardOpen);
  const petSlots = usePlannerStore((s) => s.petSlots);

  const [petMenuOpen, setPetMenuOpen] = useState(false);
  const [petHearts, setPetHearts] = useState(false);

  const roomDecor = (settings.monthlyIntentions as Record<string, string>).__roomDecor ?? 'none';
  const DECOR_ICONS: Record<string, { icon: string; label: string }> = {
    candle: { icon: '🕯️', label: 'Kokulu Mum' },
    cactus: { icon: '🌵', label: 'Mini Kaktüs' },
    teddy: { icon: '🧸', label: 'Peluş Ayıcık' },
    snowglobe: { icon: '🔮', label: 'Kar Küresi' },
    teacup: { icon: '🍵', label: 'Pembe Çay' },
  };

  const handlePetCare = async (action: 'pet' | 'feed' | 'play') => {
    setPetMenuOpen(false);
    setPetHearts(true);
    window.setTimeout(() => setPetHearts(false), 1800);
    playSoftChime(settings.soundEnabled);

    const today = todayIso();
    const lastCare = (settings.monthlyIntentions as Record<string, string>).__petCareDate ?? '';
    let bonusMsg = '';
    if (lastCare !== today) {
      await updateSettings({
        starsBalance: settings.starsBalance + 5,
        monthlyIntentions: { ...settings.monthlyIntentions, __petCareDate: today },
      });
      bonusMsg = ' (+5 🪙 Günlük Bakım Hediyesi!)';
    }

    if (action === 'feed') {
      sayMim(`Mmmm! Dostun mamasını afiyetle yedi ve çok mutlu oldu! 🍪💖${bonusMsg}`);
    } else if (action === 'play') {
      sayMim(`Yaşasın oyun zamanı! Dostun sevinçten zıplıyor! 🎾✨${bonusMsg}`);
    } else {
      const petQuotes: Record<string, string> = {
        golden: 'Golden Yavrusu: "Hav hav! Harika gidiyorsun, hadi oyun oynayalım!" 🐾',
        siyah_beyaz_kopek: 'Siyah-Beyaz Köpek: "Hav! Görevlerini bitirince parka çıkalım mı?" 🐶',
        kurt_kopegi: 'Kurt Köpeği: "Auuu~ Seninle her görev çok kolay Ajan!" 🐺',
        koala: 'Koala: "Acele etme, derin bir nefes al ve tadını çıkar~" 🐨',
        panda: 'Panda: "Bambu molası! Bugün kendine çok iyi bakıyorsun!" 🐼',
        sincap: 'Sincap: "Palamutları topladım, sıradaki göreve hazırız!" 🐿️',
        tilki: 'Tilki: "Kurnaz ajan! Yeni ipuçları bizi bekliyor!" 🦊',
        geyik: 'Yavru Geyik: "Yumuşak adımlarla her hedefe ulaşacaksın~" 🦌',
        kuzu: 'Kuzu: "Mee~ Bulut gibi hafif ve huzurlu bir gün olsun!" 🐑',
        keci: 'Keçi: "Mee! Zıplaya zıplaya bütün listeyi bitirelim!" 🐐',
      };
      const base = petQuotes[petSlots.floorPet] ?? `Ajan Pati: "${PATI_QUOTES[Math.floor(Math.random() * PATI_QUOTES.length)]}"`;
      sayMim(`${base}${bonusMsg}`);
    }
  };

  const isBedroom =
    mimState !== 'cook' &&
    mimState !== 'work' &&
    mimState !== 'study' &&
    mimState !== 'sport' &&
    mimState !== 'swim';

  const bgImage =
    mimState === 'cook'
      ? kitchenImg
      : mimState === 'work' || mimState === 'study'
      ? studyImg
      : mimState === 'sport'
      ? sportImg
      : mimState === 'swim'
      ? poolImg
      : bedroomImg;

  // Oda temasına göre ince renk tonu & günün saatine göre atmosfer filtresi
  const tod = getTimeOfDay();
  const themeTint: Record<string, string> = {
    secret_hq: 'transparent',
    lavender_loft: 'rgba(180, 155, 232, 0.12)',
    mint_garden: 'rgba(165, 224, 190, 0.12)',
    butter_bakery: 'rgba(249, 226, 160, 0.14)',
  };

  const todTint =
    tod === 'sunset'
      ? 'rgba(245, 165, 145, 0.16)'
      : tod === 'night'
      ? 'rgba(42, 30, 78, 0.28)'
      : 'transparent';

  // Ajan Mim'in sahneye göre pozisyonu (%)
  const mimPos =
    mimState === 'sleep'
      ? { left: '15%', bottom: '20%' }
      : mimState === 'swim'
      ? { left: '50%', bottom: '18%' }
      : mimState === 'sport'
      ? { left: '50%', bottom: '12%' }
      : { left: '50%', bottom: '14%' };

  const handleMimClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (mimState === 'sleep') {
      setMorningModalOpen(true);
      return;
    }
    sayMim(MIM_QUOTES[Math.floor(Math.random() * MIM_QUOTES.length)]);
  };

  const isCompact = typeof window !== 'undefined' && window.innerWidth < 600;
  const mimHeight = mimState === 'sleep' ? (isCompact ? 96 : 132) : isCompact ? 116 : 168;
  const floorPetSize = isCompact ? 64 : 94;
  const birdPetSize = isCompact ? 40 : 54;
  const aquaWidth = isCompact ? 78 : 108;

  return (
    <div
      className="pixel-card"
      style={{
        position: 'relative',
        overflow: 'hidden',
        background: '#FFF0F6',
        width: '100%',
        height: '100%',
        minHeight: 280,
      }}
    >
      {/* Yüksek detaylı sıkı piksel oda arka planı */}
      <img
        src={bgImage}
        alt={activeLabel}
        draggable={false}
        style={{
          width: '100%',
          height: '100%',
          objectFit: 'cover',
          imageRendering: 'auto',
          display: 'block',
        }}
      />

      {/* Oda teması ve günün saati atmosfer katmanı */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: themeTint[outfit.roomThemeId] ?? 'transparent',
          pointerEvents: 'none',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: todTint,
          pointerEvents: 'none',
        }}
      />

      {/* Atmosfer Efektleri (Yağmur, Sakura, Kar, Yıldız Tozu) */}
      <WeatherOverlay effect={weather} />

      {/* Zamanı Gelmiş Parlayan Zaman Kapsülü Zarfı */}
      {hasReadyCapsule && onOpenCapsules && (
        <button
          type="button"
          onClick={onOpenCapsules}
          title="Geleceğe bıraktığın mektubun günü geldi! Açmak için tıkla"
          className="mim-anim-jump pixel-card"
          style={{
            position: 'absolute',
            left: '22%',
            top: '48%',
            padding: '6px 10px',
            background: 'var(--butter-light)',
            fontSize: 18,
            cursor: 'pointer',
            zIndex: 11,
          }}
        >
          💌
        </button>
      )}

      {/* Tıklanabilir Oda Eşyası Bölgeleri (Yatak Odası sahnesinde) */}
      {isBedroom && (
        <>
          <button
            type="button"
            title="İpli İpucu Panosu"
            onClick={() => setClueBoardOpen(true)}
            style={{
              position: 'absolute',
              left: '34%',
              top: '18%',
              width: '14%',
              height: '20%',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
            }}
          />
          <button
            type="button"
            title="Aylık Takvimi Aç"
            onClick={() => onNavigate('month')}
            style={{
              position: 'absolute',
              left: '49%',
              top: '18%',
              width: '10%',
              height: '18%',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
            }}
          />
          <button
            type="button"
            title="Kurabiye Kavanozunu Aç"
            onClick={onOpenCookie}
            style={{
              position: 'absolute',
              left: '64%',
              top: '14%',
              width: '12%',
              height: '20%',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
            }}
          />
          {/* Seçili Masa/Oda Mini Dekoru */}
          {roomDecor !== 'none' && DECOR_ICONS[roomDecor] && (
            <div
              title={DECOR_ICONS[roomDecor].label}
              onClick={() => sayMim(`Oda dekorun (${DECOR_ICONS[roomDecor].label}) odaya çok tatlı bir hava katıyor! ✨`)}
              className="pixel-card"
              style={{
                position: 'absolute',
                left: '6%',
                bottom: '28%',
                padding: '3px 6px',
                background: 'rgba(255, 253, 249, 0.92)',
                fontSize: 18,
                cursor: 'pointer',
                zIndex: 7,
              }}
            >
              {DECOR_ICONS[roomDecor].icon}
            </div>
          )}

          {/* Yuva 1: Halı Arkadaşı + Evcil Hayvan Bakım Mini-Oyunu (Sev / Mama / Oyna!) */}
          {petSlots.floorPet !== 'none' && (
            <div
              style={{
                position: 'absolute',
                left: '21%',
                bottom: '4%',
                zIndex: 8,
              }}
            >
              {petHearts && (
                <div
                  className="mim-anim-jump"
                  style={{
                    position: 'absolute',
                    top: -24,
                    left: '50%',
                    transform: 'translateX(-50%)',
                    fontSize: 16,
                    pointerEvents: 'none',
                  }}
                >
                  💖✨
                </div>
              )}
              {petMenuOpen && (
                <div
                  className="pixel-card"
                  style={{
                    position: 'absolute',
                    bottom: '100%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                    marginBottom: 6,
                    padding: '4px 6px',
                    display: 'flex',
                    gap: 4,
                    background: '#FFFDF9',
                    whiteSpace: 'nowrap',
                    zIndex: 14,
                  }}
                >
                  <button type="button" className="pixel-btn pixel-btn--pink" style={{ padding: '3px 6px', fontSize: 11, boxShadow: '0 2px 0 var(--ink)' }} onClick={() => void handlePetCare('pet')}>
                    💗 Sev
                  </button>
                  <button type="button" className="pixel-btn pixel-btn--butter" style={{ padding: '3px 6px', fontSize: 11, boxShadow: '0 2px 0 var(--ink)' }} onClick={() => void handlePetCare('feed')}>
                    🍪 Mama
                  </button>
                  <button type="button" className="pixel-btn pixel-btn--mint" style={{ padding: '3px 6px', fontSize: 11, boxShadow: '0 2px 0 var(--ink)' }} onClick={() => void handlePetCare('play')}>
                    🎾 Oyna
                  </button>
                </div>
              )}
              <div
                title="Bakım yapmak için tıkla (Sev / Mama / Oyna — günde 1 kez +5 🪙!)"
                onClick={() => setPetMenuOpen((v) => !v)}
                style={{ cursor: 'pointer' }}
              >
                <KawaiiFloorPet petId={petSlots.floorPet} size={floorPetSize} />
              </div>
            </div>
          )}

          {/* Yuva 2: Kuş Tüneği (Muhabbet Kuşu / Mini Papağan) */}
          {petSlots.birdPet !== 'none' && (
            <div
              title="Kuşunu sev!"
              onClick={() => sayMim('Cik cik~ Bugün çok tatlı görünüyorsun! 🐦🎵')}
              style={{
                position: 'absolute',
                left: '21%',
                top: '20%',
                zIndex: 7,
                cursor: 'pointer',
              }}
            >
              <KawaiiBirdPet birdId={petSlots.birdPet} size={birdPetSize} />
            </div>
          )}

          {/* Yuva 3: Cam Akvaryum Köşesi (Palyaço Balığı, Melek Balığı, Caretta Caretta) */}
          {petSlots.aquariumPets.length > 0 && (
            <div
              style={{
                position: 'absolute',
                right: '6%',
                bottom: '8%',
                zIndex: 7,
              }}
            >
              <KawaiiAquarium
                pets={petSlots.aquariumPets}
                width={aquaWidth}
                onFeed={() => sayMim('Akvaryuma yem atıldı! Balıklar ve Caretta çok sevindi! 🐠🐢')}
              />
            </div>
          )}
        </>
      )}

      {/* Stüdyo Kalitesinde + Dolap'tan Canlı Özelleştirilebilir Ajan Mim */}
      <div
        style={{
          position: 'absolute',
          left: mimPos.left,
          bottom: mimPos.bottom,
          transform: 'translateX(-50%)',
          zIndex: 6,
          transition: 'left 0.5s ease, bottom 0.5s ease',
        }}
      >
        <MimLiveSprite
          outfit={outfit}
          state={mimState}
          height={mimHeight}
          onClick={handleMimClick}
        />
      </div>

      {/* Sol üst sahne etiketi */}
      <div
        className="font-pixel"
        style={{
          position: 'absolute',
          top: 10,
          left: 10,
          background: '#FFFFFF',
          border: '2px solid var(--ink)',
          borderRadius: 4,
          padding: '3px 9px',
          fontSize: 12,
          fontWeight: 700,
          boxShadow: '0 2px 0 var(--ink)',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          zIndex: 10,
        }}
      >
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#E85D95', display: 'inline-block' }} />
        {activeLabel}
      </div>

      {/* Sağ üst aktif sayaç rozeti */}
      {activeClockText && (
        <div
          style={{
            position: 'absolute',
            top: 10,
            right: 10,
            background: '#4B3A55',
            color: '#FFF6F9',
            border: '2px solid #2B1E33',
            borderRadius: 4,
            padding: '4px 10px',
            fontSize: 15,
            fontWeight: 800,
            fontVariantNumeric: 'tabular-nums',
            letterSpacing: '0.04em',
            zIndex: 10,
          }}
        >
          {activeClockText}
        </div>
      )}

      {/* Konuşma balonu */}
      {mimSpeech && (
        <div
          className="pixel-card"
          style={{
            position: 'absolute',
            bottom: 10,
            left: '50%',
            transform: 'translateX(-50%)',
            maxWidth: '88%',
            padding: '8px 14px',
            background: '#FFFDF9',
            fontSize: 13,
            fontWeight: 700,
            textAlign: 'center',
            zIndex: 12,
          }}
        >
          💬 {mimSpeech}
        </div>
      )}
    </div>
  );
};
