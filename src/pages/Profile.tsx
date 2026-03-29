import { useState, useEffect } from 'react';
import '../styles/feed.css';
import { useI18n } from '../lib/i18n';
import { AiMusicVaultModal } from '../features/ai-music';
import { uploadMRToSupabase } from '../lib/uploadMR';
import { supabase } from '../lib/supabase';

type ProfileTab = 'videos' | 'liked' | 'stats';

interface Video {
  id: string;
  title: string;
  category: 'VOCAL' | 'DANCE' | 'RAP';
  votes: string;
  pct: number;
  date: string;
  emoji: string;
  thumbType: 'vocal' | 'dance' | 'rap';
}

const MY_VIDEOS: Video[] = [
  {
    id: 'v1',
    title: 'Attention 커버',
    category: 'VOCAL',
    votes: '12.5k',
    pct: 85,
    date: '2025.01.15',
    emoji: '🎤',
    thumbType: 'vocal',
  },
  {
    id: 'v2',
    title: 'Rush Hour 댄스',
    category: 'DANCE',
    votes: '8.3k',
    pct: 62,
    date: '2025.01.08',
    emoji: '💃',
    thumbType: 'dance',
  },
  {
    id: 'v3',
    title: 'Starlight 발라드',
    category: 'VOCAL',
    votes: '5.1k',
    pct: 44,
    date: '2024.12.28',
    emoji: '🌟',
    thumbType: 'vocal',
  },
];

const STAGES = [
  { key: 'noticed', label: 'NOTICED', done: true, current: false },
  { key: 'trending', label: 'TRENDING', done: true, current: false },
  { key: 'kokopick', label: 'KOKO PICK', done: false, current: true },
  { key: 'radar', label: 'LABEL RADAR', done: false, current: false },
  { key: 'globalstar', label: 'GLOBAL STAR', done: false, current: false },
];

export default function Profile() {
  const { t } = useI18n();
  const [tab, setTab] = useState<ProfileTab>('videos');
  const [showVault, setShowVault] = useState(false);
  const [userEmail, setUserEmail] = useState<string | null>(null);

  useEffect(() => {
    const fetchUser = async () => {
      const { data } = await supabase.auth.getUser();
      setUserEmail(data.user?.email || null);
    };
    fetchUser();
  }, []);

  return (
    <div className="pf-screen">
      {/* 히어로 */}
      <div className="pf-hero">
        <button className="pf-settings">⚙️</button>

        <div className="pf-avatar-wrap">
          <div className="pf-avatar">
            🇧🇷
            <div className="pf-avatar-edit">✏️</div>
          </div>
          <div className="pf-name">@KokoStar_Maria</div>
          <div className="pf-country">🇧🇷 BRAZIL · SAO PAULO</div>
          <div className="pf-koko-badge">⭐ KOKO PICK</div>
        </div>

        <button
          onClick={() => setShowVault(true)}
          style={{
            width: '100%',
            marginBottom: '12px',
            background: '#ff0000',
            border: '1px solid #7f77dd',
            borderRadius: 12,
            padding: '12px 16px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            cursor: 'pointer',
            position: 'relative',
            zIndex: 10,
          }}
        >
          <span style={{ fontSize: 16 }}>🎵</span>
          <div style={{ textAlign: 'left' }}>
            <div style={{ fontSize: 11, fontWeight: 700, color: '#000000' }}>AI Music Vault</div>
            <div style={{ fontSize: 9, fontWeight: 700, color: '#000000' }}>내 AI 음악 관리</div>
          </div>
        </button>

        {userEmail === 'test@test.com' && (
          <div style={{ marginBottom: '12px' }}>
            <input
              type="file"
              accept=".mp3"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (file) {
                  const url = await uploadMRToSupabase(file);
                  alert(url ? 'Upload SUCCESS: ' + url : 'Upload FAILED');
                }
              }}
              style={{
                width: '100%',
                padding: '12px',
                background: '#1a1a1a',
                color: '#fff',
                border: '1px solid #333',
                borderRadius: 8,
                cursor: 'pointer'
              }}
            />
          </div>
        )}

        {/* 통계 */}
        <div className="pf-stats">
          {[
            { num: '12.5k', label: 'VOTES' },
            { num: '3.2k', label: 'FOLLOWERS' },
            { num: '142', label: 'FOLLOWING' },
            { num: '8', label: 'VIDEOS' },
          ].map((s) => (
            <div key={s.label} className="pf-stat-item">
              <div className="pf-stat-num">{s.num}</div>
              <div className="pf-stat-label">{s.label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* STAR POTENTIAL */}
      <div className="pf-star-card">
        {/* 글로우 배경 */}
        <div className="pf-star-glow" />

        {/* 헤더 */}
        <div className="pf-star-header">
          <div>
            <div className="pf-star-eyebrow">⭐ STAR POTENTIAL</div>
            <div className="pf-star-title">
              GLOBAL ATTENTION
              <br />
              SCORE
            </div>
            <div className="pf-star-title-desc">
              {t('profile.globalIndex')} · Global Interest Index
            </div>
          </div>
          <div className="pf-star-score-wrap">
            <div className="pf-star-score">78</div>
            <div className="pf-star-score-label">/ 100 pts</div>
          </div>
        </div>

        {/* 바 */}
        <div className="pf-star-bar-labels">
          <span className="pf-bar-label-left">HIDDEN TALENT</span>
          <span className="pf-bar-label-right">GLOBAL STAR ✦</span>
        </div>
        <div className="pf-star-bar">
          <div className="pf-star-fill">
            <span className="pf-star-tip">⭐</span>
          </div>
        </div>

        {/* 5단계 */}
        <div className="pf-stages">
          {STAGES.map((s) => (
            <div key={s.key} className="pf-stage-item">
              <div
                className={`pf-stage-dot ${
                  s.done ? 'done' : s.current ? 'current' : ''
                }`}
              />
              <div
                className={`pf-stage-label ${
                  s.done ? 'done' : s.current ? 'curr' : ''
                }`}
              >
                {s.label}
                {s.done ? '\n✓' : s.current ? '\n◀' : ''}
              </div>
            </div>
          ))}
        </div>

        {/* 메시지 박스 */}
        <div className="pf-star-message">
          <div className="pf-star-msg-main">
            🌍 {t('profile.globalAttention')}
          </div>
          <div className="pf-star-msg-sub">
            {t('profile.watchingCountries')}
            <br />{t('profile.moreVotes')}
          </div>
        </div>

        {/* 법적 면책 문구 */}
        <div className="pf-disclaimer">
          <div className="pf-disclaimer-en">
            * GLOBAL ATTENTION SCORE measures worldwide interest in your content
            only. This score does NOT guarantee any contract, audition result,
            or business agreement with KOKO LABEL or any affiliated company. All
            artist signings are subject to separate evaluation and sole
            discretion of KOKO LABEL.
          </div>
          <div className="pf-disclaimer-kr">
            * {t('profile.disclaimer')}
          </div>
        </div>

        {/* 공유 버튼 */}
        <button className="pf-share-btn">🔗 SHARE MY STAR POTENTIAL</button>
      </div>

      {/* 탭 */}
      <div className="pf-tabs">
        {(['videos', 'liked', 'stats'] as ProfileTab[]).map((tabType) => (
          <button
            key={tabType}
            className={`pf-tab ${tab === tabType ? 'active' : ''}`}
            onClick={() => setTab(tabType)}
          >
            {tabType === 'videos'
              ? `🎬 ${t('profile.myVideos')}`
              : tabType === 'liked'
              ? `❤️ ${t('profile.likes')}`
              : `📊 ${t('profile.stats')}`}
          </button>
        ))}
      </div>

      {/* 영상 목록 */}
      {tab === 'videos' && (
        <div className="pf-video-list">
          {MY_VIDEOS.map((v) => (
            <div key={v.id} className="pf-video-item">
              <div className={`pf-video-thumb pf-thumb-${v.thumbType}`}>
                {v.emoji}
                <div className="pf-play-overlay">
                  <div className="pf-play-circle">▶</div>
                </div>
              </div>
              <div className="pf-video-info">
                <div className="pf-video-top">
                  <div className="pf-video-title">{v.title}</div>
                  <div className="pf-video-date">{v.date}</div>
                </div>
                <div className="pf-video-meta">
                  <span
                    className={`pf-video-cat cat-${
                      v.category.toLowerCase()[0]
                    }`}
                  >
                    {v.category}
                  </span>
                  <span className="pf-video-votes">❤️ {v.votes} votes</span>
                </div>
                <div className="pf-video-bar">
                  <div
                    className="pf-video-fill"
                    style={{ width: `${v.pct}%` }}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'liked' && (
        <div className="pf-empty">
          <div className="pf-empty-icon">❤️</div>
          <div className="pf-empty-text">좋아요한 영상이 없습니다</div>
        </div>
      )}

      {tab === 'stats' && (
        <div className="pf-empty">
          <div className="pf-empty-icon">📊</div>
          <div className="pf-empty-text">통계는 준비 중입니다</div>
        </div>
      )}
      <AiMusicVaultModal isOpen={showVault} onClose={() => setShowVault(false)} />
    </div>
  );
}
