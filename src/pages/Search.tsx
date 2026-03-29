import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/feed.css';
import { useI18n } from '../lib/i18n';

type Tab = 'user' | 'country' | 'trend';

interface User {
  name: string;
  country: string;
  flag: string;
  song: string;
  pct: number;
  votes: string;
  pick: boolean;
}

const USERS: User[] = [
  {
    name: '@KokoStar_Maria',
    country: 'BR BRAZIL',
    flag: '🇧🇷',
    song: 'Attention',
    pct: 85,
    votes: '12.5k',
    pick: true,
  },
  {
    name: '@RapperJay_NYC',
    country: 'US USA',
    flag: '🇺🇸',
    song: 'Fire Flow',
    pct: 91,
    votes: '19.2k',
    pick: true,
  },
  {
    name: '@CoolDancer_Paris',
    country: 'FR FRANCE',
    flag: '🇫🇷',
    song: 'Rush Hour',
    pct: 73,
    votes: '14.3k',
    pick: false,
  },
  {
    name: '@DanceKing_Seoul',
    country: 'KR KOREA',
    flag: '🇰🇷',
    song: 'Neon Dreams',
    pct: 62,
    votes: '8.3k',
    pick: false,
  },
  {
    name: '@StarGirl_Tokyo',
    country: 'JP JAPAN',
    flag: '🇯🇵',
    song: 'Starlight',
    pct: 44,
    votes: '6.7k',
    pick: false,
  },
  {
    name: '@BangkokVocal',
    country: 'TH THAILAND',
    flag: '🇹🇭',
    song: 'Attention',
    pct: 38,
    votes: '5.1k',
    pick: false,
  },
];

const COUNTRIES = [
  { flag: '🇰🇷', name: 'KOREA', count: '2.4k' },
  { flag: '🇧🇷', name: 'BRAZIL', count: '1.8k' },
  { flag: '🇺🇸', name: 'USA', count: '3.1k' },
  { flag: '🇯🇵', name: 'JAPAN', count: '1.2k' },
  { flag: '🇫🇷', name: 'FRANCE', count: '890' },
  { flag: '🇹🇭', name: 'THAI', count: '740' },
  { flag: '🇮🇩', name: 'INDO', count: '1.1k' },
  { flag: '🇲🇽', name: 'MEXICO', count: '620' },
];

const TAGS = [
  { label: '#Attention', type: 'hot' },
  { label: '#KOKOChallenge', type: 'hot' },
  { label: '#BrazilCover', type: 'warm' },
  { label: '#NewFace', type: 'warm' },
  { label: '#VocalKing', type: 'cool' },
  { label: '#NeonDreams', type: '' },
  { label: '#FireFlow', type: '' },
  { label: '#DanceCover', type: 'cool' },
  { label: '#Starlight', type: '' },
  { label: '#RushHour', type: 'hot' },
];

function UserCard({ user }: { user: User }) {
  return (
    <div className={`sc-user-card ${user.pick ? 'koko-pick' : ''}`}>
      <div className={`sc-user-avatar ${user.pick ? 'koko-border' : ''}`}>
        {user.flag}
        {user.pick && <div className="sc-pick-badge">PICK</div>}
      </div>
      <div className="sc-user-info">
        <div className="sc-user-name">{user.name}</div>
        <div className="sc-user-meta-row">
          <span className="sc-user-country">{user.country}</span>
          <span className="sc-user-song">🎵 {user.song}</span>
        </div>
        <div className="sc-progress-wrap">
          <div className="sc-progress-bar">
            <div
              className="sc-progress-fill"
              style={{ width: `${user.pct}%` }}
            />
          </div>
          <span className="sc-pct">{user.pct}%</span>
        </div>
      </div>
      <div className="sc-votes-wrap">
        <div className="sc-votes">{user.votes}</div>
        <div className="sc-votes-label">VOTES</div>
      </div>
    </div>
  );
}

export default function Search() {
  const navigate = useNavigate(); // ← 추가
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>('user');
  const [query, setQuery] = useState('');
  const [activeCountries, setActiveCountries] = useState<string[]>([]);

  const filteredUsers = query.trim()
    ? USERS.filter((u) =>
        u.name.toLowerCase().includes(query.toLowerCase().replace('@', ''))
      )
    : USERS;

  const pickUsers = filteredUsers.filter((u) => u.pick);
  const allUsers = filteredUsers.filter((u) => !u.pick);

  const toggleCountry = (name: string) => {
    setActiveCountries((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name]
    );
  };

  return (
    <div className="search-screen">
      {/* 헤더 */}
      <div className="sc-header">
        {/* ← 닫기 버튼 추가 */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div className="sc-title">SEARCH</div>
          <button
            onClick={() => navigate('/')}
            style={{
              width: 36,
              height: 36,
              borderRadius: '50%',
              background: '#1e1e35',
              border: '1px solid #2a2a40',
              color: '#c0c0d0',
              fontSize: 15,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            ✕
          </button>
        </div>
        <div className="sc-input-wrap">
          <input
            className="sc-input"
            type="text"
            placeholder={t('search.placeholder')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <span className="sc-input-icon">🔍</span>
        </div>
        <div className="sc-hint">
          {t('search.hint')}
        </div>
      </div>

      {/* 탭 */}
      <div className="sc-tabs">
        {(['user', 'country', 'trend'] as Tab[]).map((tabType) => (
          <button
            key={tabType}
            className={`sc-tab-btn ${tab === tabType ? 'active' : ''}`}
            onClick={() => {
              setTab(tabType);
              setQuery('');
            }}
          >
            {tabType === 'user'
              ? `👤 ${t('search.users')}`
              : tabType === 'country'
              ? `🌍 ${t('search.country')}`
              : `🔥 ${t('search.trending')}`}
          </button>
        ))}
      </div>

      {/* 바디 */}
      <div className="sc-body">
        {tab === 'user' && (
          <>
            {query.trim() ? (
              filteredUsers.length > 0 ? (
                <>
                  <div className="sc-section-label">
                    🔍 SEARCH RESULTS ({filteredUsers.length})
                  </div>
                  {filteredUsers.map((u) => (
                    <UserCard key={u.name} user={u} />
                  ))}
                </>
              ) : (
                <div className="sc-empty">
                  <div className="sc-empty-icon">🔍</div>
                  <div className="sc-empty-title">NO RESULT</div>
                  <div className="sc-empty-text">
                    "{query}" 검색 결과가 없습니다
                    <br />
                    정확한 @유저이름을 입력해주세요
                  </div>
                </div>
              )
            ) : (
              <>
                {pickUsers.length > 0 && (
                  <>
                    <div className="sc-section-label">⭐ KOKO PICK</div>
                    {pickUsers.map((u) => (
                      <UserCard key={u.name} user={u} />
                    ))}
                  </>
                )}
                <div className="sc-section-label">🌍 ALL AUDITIONERS</div>
                {allUsers.map((u) => (
                  <UserCard key={u.name} user={u} />
                ))}
              </>
            )}
          </>
        )}
        {tab === 'country' && (
          <>
            <div className="sc-section-label">🌍 COUNTRY FILTER</div>
            <div className="sc-country-grid">
              {COUNTRIES.map((c) => (
                <div
                  key={c.name}
                  className={`sc-country-card ${
                    activeCountries.includes(c.name) ? 'active' : ''
                  }`}
                  onClick={() => toggleCountry(c.name)}
                >
                  <div className="sc-country-flag">{c.flag}</div>
                  <div className="sc-country-name">{c.name}</div>
                  <div className="sc-country-count">{c.count}</div>
                </div>
              ))}
            </div>
          </>
        )}
        {tab === 'trend' && (
          <>
            <div className="sc-section-label">🔥 TRENDING NOW</div>
            <div className="sc-tags">
              {TAGS.map((t) => (
                <span key={t.label} className={`sc-tag ${t.type}`}>
                  {t.label}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
