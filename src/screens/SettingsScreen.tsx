import React, { useRef, useState } from 'react';
import { Check, Database, Download, Trash2, Upload } from 'lucide-react';
import { t } from '../i18n';
import { useAppStore } from '../store/useAppStore';
import { usePlannerStore } from '../store/usePlannerStore';
import { exportFullBackup, importFullBackup } from '../utils/backup';

export const SettingsScreen: React.FC = () => {
  const settings = useAppStore((s) => s.settings);
  const schemaVersion = useAppStore((s) => s.schemaVersion);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const wipeAllData = usePlannerStore((s) => s.wipeAllData);

  const [userName, setUserName] = useState(settings.userName);
  const [wakeTime, setWakeTime] = useState(settings.wakeTime);
  const [sleepTime, setSleepTime] = useState(settings.sleepTime);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [wipeStep, setWipeStep] = useState<0 | 1 | 2>(0);
  const importRef = useRef<HTMLInputElement | null>(null);

  const flashNotice = (msg: string) => {
    setSavedNotice(msg);
    window.setTimeout(() => setSavedNotice(null), 3000);
  };

  const handleSaveBasic = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSettings({
      userName: userName.trim() || 'Ajan',
      wakeTime,
      sleepTime,
    });
    flashNotice(t('screens.settingsSaved'));
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await importFullBackup(file);
    flashNotice(res.message);
    e.target.value = '';
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 680 }}>
      <h1 style={{ fontSize: 25 }}>{t('screens.settingsTitle')}</h1>

      <form
        className="pixel-card"
        style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}
        onSubmit={(e) => void handleSaveBasic(e)}
      >
        <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          <span className="font-pixel" style={{ fontSize: 14 }}>{t('settings.agentName')}</span>
          <input
            type="text"
            className="pixel-input"
            value={userName}
            onChange={(e) => setUserName(e.target.value)}
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="font-pixel" style={{ fontSize: 14 }}>{t('settings.wakeTime')}</span>
            <input
              type="time"
              className="pixel-input"
              value={wakeTime}
              onChange={(e) => setWakeTime(e.target.value)}
            />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span className="font-pixel" style={{ fontSize: 14 }}>{t('settings.sleepTime')}</span>
            <input
              type="time"
              className="pixel-input"
              value={sleepTime}
              onChange={(e) => setSleepTime(e.target.value)}
            />
          </label>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <button type="submit" className="pixel-btn pixel-btn--pink">
            <Check size={16} />
            {t('common.save')}
          </button>
          {savedNotice && <span style={{ fontSize: 13, fontWeight: 700 }}>✓ {savedNotice}</span>}
        </div>
      </form>

      <div className="pixel-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
          <span>{t('settings.soundEnabled')}</span>
          <input
            type="checkbox"
            checked={settings.soundEnabled}
            onChange={(e) => void updateSettings({ soundEnabled: e.target.checked })}
          />
        </label>

        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
          <span>{t('settings.notificationsEnabled')}</span>
          <input
            type="checkbox"
            checked={settings.notificationsEnabled}
            onChange={(e) => void updateSettings({ notificationsEnabled: e.target.checked })}
          />
        </label>

        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
          <span>{t('settings.questModeEnabled')}</span>
          <input
            type="checkbox"
            checked={settings.questModeEnabled}
            onChange={(e) => void updateSettings({ questModeEnabled: e.target.checked })}
          />
        </label>

        <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', cursor: 'pointer' }}>
          <span>{t('settings.reducedMotion')}</span>
          <input
            type="checkbox"
            checked={settings.reducedMotion}
            onChange={(e) => void updateSettings({ reducedMotion: e.target.checked })}
          />
        </label>
      </div>

      {/* Yedekleme */}
      <div className="pixel-card" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h3 style={{ fontSize: 16 }}>Yedekleme (Fotoğraflar Dahil)</h3>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="pixel-btn pixel-btn--blue"
            onClick={async () => {
              await exportFullBackup();
              flashNotice('Yedek dosyası indirildi!');
            }}
          >
            <Download size={15} /> Yedeği dışa aktar
          </button>

          <input
            ref={importRef}
            type="file"
            accept=".json,application/json"
            style={{ display: 'none' }}
            onChange={(e) => void handleImport(e)}
          />
          <button
            type="button"
            className="pixel-btn pixel-btn--lilac"
            onClick={() => importRef.current?.click()}
          >
            <Upload size={15} /> Yedeği içe aktar
          </button>
        </div>
      </div>

      {/* Tüm verileri sil (Çift onay) */}
      <div className="pixel-card" style={{ padding: 18, background: 'var(--bg)', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <h3 style={{ fontSize: 16 }}>Temiz Başlangıç</h3>
        {wipeStep === 0 && (
          <button type="button" className="pixel-btn" style={{ alignSelf: 'flex-start' }} onClick={() => setWipeStep(1)}>
            <Trash2 size={15} /> Tüm verileri sil
          </button>
        )}
        {wipeStep === 1 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13.5, fontWeight: 700 }}>Emin misin? (1/2 onay)</span>
            <button type="button" className="pixel-btn pixel-btn--butter" onClick={() => setWipeStep(2)}>
              Evet, devam et
            </button>
            <button type="button" className="pixel-btn" onClick={() => setWipeStep(0)}>
              Vazgeç
            </button>
          </div>
        )}
        {wipeStep === 2 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontSize: 13.5, fontWeight: 700 }}>Son onay (2/2): Tüm kayıtlar temizlenecek!</span>
            <button
              type="button"
              className="pixel-btn pixel-btn--pink"
              onClick={async () => {
                await wipeAllData();
                setWipeStep(0);
              }}
            >
              Onayla ve Sıfırla
            </button>
            <button type="button" className="pixel-btn" onClick={() => setWipeStep(0)}>
              Vazgeç
            </button>
          </div>
        )}
      </div>

      <div
        className="pixel-card"
        style={{
          padding: 14,
          background: 'var(--mint-light)',
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        <Database size={18} />
        <span>{t('settings.dbStatus', { version: schemaVersion })}</span>
      </div>
    </div>
  );
};
