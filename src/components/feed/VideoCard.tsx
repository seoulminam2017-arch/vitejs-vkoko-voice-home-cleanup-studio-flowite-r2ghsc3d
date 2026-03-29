import { Heart, MessageCircle, Share2 } from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import CommentSheet from '../CommentSheet';
import ShareSheet from '../ShareSheet';
import { useI18n } from '../../lib/i18n';
import { supabase } from '../../lib/supabase';

interface Props {
  video: {
    id: string;
    userName: string;
    userCountry: string;
    userAvatar: string;
    songTitle: string;
    category: 'VOCAL' | 'DANCE' | 'RAP';
    type: 'STAGE' | 'PRACTICE';
    likes: number;
    comments: number;
    contractProgress: number;
    isKokoPick: boolean;
    isMV: boolean;
    videoUrl?: string;
  };
  isActive: boolean;
  onSongClick?: () => void;
  onUIToggle?: (hidden: boolean) => void;
}

export default function VideoCard({ video, onSongClick, onUIToggle }: Props) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [liked, setLiked] = useState(false);
  const [likes, setLikes] = useState(video.likes);
  const [showComments, setShowComments] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [uiHidden, setUiHidden] = useState(false);
  const [muted, setMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(false);
  const [showPlayIcon, setShowPlayIcon] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const isPlayingRef = useRef(false);
  const touchStartY = useRef(0);
  const touchStartTime = useRef(0);

  useEffect(() => {
    const videoElement = videoRef.current;
    if (!videoElement) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry.isIntersecting) {
          videoElement.pause();
          videoElement.currentTime = 0;
          setIsPlaying(false);
          isPlayingRef.current = false;
        } else {
          videoElement.play().catch(() => {});
          setIsPlaying(true);
          isPlayingRef.current = true;
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(videoElement);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const checkVoteStatus = async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        setLiked(false);
        return;
      }

      const { data } = await supabase
        .from('votes')
        .select('id')
        .eq('user_id', user.id)
        .eq('video_id', video.id)
        .maybeSingle();

      setLiked(!!data);
    };

    const fetchVoteCount = async () => {
      const { data } = await supabase
        .from('videos')
        .select('vote_count')
        .eq('id', video.id)
        .maybeSingle();

      if (data) {
        setLikes(data.vote_count);
      }
    };

    checkVoteStatus();
    fetchVoteCount();
  }, [video.id]);

  const handleLike = async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setShowLoginModal(true);
      return;
    }

    if (!video.id || !video.id.includes('-')) {
      return;
    }

    if (liked) {
      setLiked(false);
      setLikes((prev) => prev - 1);

      await supabase
        .from('votes')
        .delete()
        .eq('user_id', user.id)
        .eq('video_id', video.id);

      await supabase
        .from('videos')
        .update({ vote_count: Math.max(0, likes - 1) })
        .eq('id', video.id);
    } else {
      setLiked(true);
      setLikes((prev) => prev + 1);

      await supabase
        .from('votes')
        .insert({ user_id: user.id, video_id: video.id });

      await supabase
        .from('videos')
        .update({ vote_count: likes + 1 })
        .eq('id', video.id);
    }
  };

  const togglePlayPause = () => {
    const videoElement = videoRef.current;
    if (!videoElement) return;
    if (isPlayingRef.current) {
      videoElement.pause();
      setIsPlaying(false);
      isPlayingRef.current = false;
    } else {
      videoElement.play().catch(() => {});
      setIsPlaying(true);
      isPlayingRef.current = true;
    }
    setShowPlayIcon(true);
    setTimeout(() => setShowPlayIcon(false), 1000);
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
    touchStartTime.current = Date.now();
  };

  const lastToggleTime = useRef(0);

  const handleTouchEnd = (e: React.TouchEvent) => {
    const deltaY = Math.abs(e.changedTouches[0].clientY - touchStartY.current);
    const deltaTime = Date.now() - touchStartTime.current;
    if (deltaY > 10) return;
    if (deltaTime > 500) return;
    if (showComments || showShare) return;
    e.preventDefault();
    lastToggleTime.current = Date.now();
    const next = !uiHidden;
    setUiHidden(next);
    onUIToggle?.(next);
  };

  const handleClick = () => {
    if (Date.now() - lastToggleTime.current < 500) return;
    if (showComments || showShare) return;
    const next = !uiHidden;
    setUiHidden(next);
    onUIToggle?.(next);
  };

  const formatNum = (n: number) =>
    n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n);

  const bgColors: Record<string, string> = {
    VOCAL: 'linear-gradient(160deg, #08081a 0%, #10082a 60%, #080810 100%)',
    DANCE: 'linear-gradient(160deg, #08081a 0%, #081828 60%, #080810 100%)',
    RAP: 'linear-gradient(160deg, #08081a 0%, #280808 60%, #080810 100%)',
  };

  return (
    <div
      className="video-card"
      onClick={handleClick}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {video.videoUrl ? (
        <>
          <video
            ref={videoRef}
            className="video-bg"
            src={video.videoUrl}
            autoPlay
            loop
            muted={muted}
            playsInline
            style={{ objectFit: 'cover', width: '100%', height: '100%' }}
          />

          {/* 음소거 버튼 - 항상 표시 */}
          <button
            onClick={(e) => {
              e.stopPropagation();
              setMuted(!muted);
            }}
            onTouchEnd={(e) => e.stopPropagation()}
            style={{
              position: 'absolute',
              top: '80px',
              right: '15px',
              zIndex: 100,
              background: 'rgba(0,0,0,0.6)',
              border: 'none',
              borderRadius: '50%',
              width: '40px',
              height: '40px',
              fontSize: '18px',
              cursor: 'pointer',
              color: 'white',
            }}
          >
            {muted ? '🔇' : '🔊'}
          </button>

          {/* 재생/정지 중앙 아이콘 */}
          {showPlayIcon && (
            <div
              style={{
                position: 'absolute',
                top: '50%',
                left: '50%',
                transform: 'translate(-50%, -50%)',
                zIndex: 90,
                background: 'rgba(0,0,0,0.7)',
                borderRadius: '50%',
                width: '80px',
                height: '80px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '40px',
                color: 'white',
                pointerEvents: 'none',
              }}
            >
              {isPlaying ? '⏸' : '▶'}
            </div>
          )}

          {/* 재생/정지 버튼 좌측 하단 */}
          {!uiHidden && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                togglePlayPause();
              }}
              onTouchEnd={(e) => {
                e.stopPropagation();
              }}
              style={{
                position: 'absolute',
                bottom: '100px',
                left: '15px',
                zIndex: 100,
                background: 'rgba(0,0,0,0.6)',
                border: 'none',
                borderRadius: '50%',
                width: '40px',
                height: '40px',
                fontSize: '18px',
                cursor: 'pointer',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              {isPlaying ? '⏸' : '▶'}
            </button>
          )}
        </>
      ) : (
        <div
          className="video-bg"
          style={{ background: bgColors[video.category] }}
        />
      )}

      {/* 중앙 GLOBAL K-POP AUDITION 원 */}
      {false && !uiHidden && (
        <div className="center-emblem">
          <div className="audition-circle">
            <span className="audition-circle-text">
              GLOBAL
              <br />
              K-POP
              <br />
              AUDITION
            </span>
          </div>
          {video.isMV && <div className="official-mv-tag">🎬 OFFICIAL MV</div>}
          {video.isMV && (
            <div
              className="official-mv-tag audition-song-tag"
              onClick={(e) => {
                e.stopPropagation();
                onSongClick?.();
              }}
              onTouchEnd={(e) => e.stopPropagation()}
            >
              🎵 AUDITION SONG
            </div>
          )}
        </div>
      )}

      {/* 카테고리 배지 */}
      {!video.isMV && !uiHidden && (
        <div className="video-badge-wrap">
          <span className={`badge badge-${video.category.toLowerCase()}`}>
            {video.category}
          </span>
          {video.isKokoPick && (
            <span className="badge badge-koko">⭐ KOKO PICK</span>
          )}
        </div>
      )}

      {/* 우측 액션 버튼 */}
      {!uiHidden && (
        <div className="video-actions">
          <button
            className="action-btn"
            onClick={(e) => {
              e.stopPropagation();
              handleLike();
            }}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            <Heart
              size={28}
              fill={liked ? '#ff2d55' : 'none'}
              color={liked ? '#ff2d55' : '#e8e8f0'}
            />
            <span>{formatNum(likes)}</span>
          </button>

          <button
            className="action-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowComments(true);
            }}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            <MessageCircle size={28} color="#e8e8f0" />
            <span>{formatNum(video.comments)}</span>
          </button>

          <button
            className="action-btn"
            onClick={(e) => {
              e.stopPropagation();
              setShowShare(true);
            }}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            <Share2 size={28} />
            <span>{t('common.share')}</span>
          </button>
          <button
            className="action-btn"
            onClick={(e) => {
              e.stopPropagation();
              navigate('/open');
            }}
            onTouchEnd={(e) => e.stopPropagation()}
          >
            <span style={{ fontSize: '20px' }}>🌍</span>
            <span>Open</span>
          </button>
        </div>
      )}

      {/* 하단 정보 */}
      {!uiHidden && (
        <div className="video-info">
          {/* 🔥 KOKO 핵심 텍스트 */}
          <div
            style={{
              color: 'rgba(255,255,255,0.7)',
              fontSize: '13px',
              fontWeight: 500,
              marginBottom: '6px',
              letterSpacing: '1px',
              textShadow: '0 1px 4px rgba(0,0,0,0.5)',
            }}
          >
            GLOBAL K-POP AUDITION
          </div>
          <div className="video-country">
            {video.userAvatar} {video.userCountry}
          </div>
          <div className="video-username">{video.userName}</div>
          <div className="video-song">🎵 {video.songTitle}</div>
          {!video.isMV && (
            <div className="contract-progress">
              <div className="contract-label">
                <span>STAR POTENTIAL</span>
                <span>{video.contractProgress}%</span>
              </div>
              <div className="contract-bar">
                <div
                  className="contract-fill"
                  style={{ width: `${video.contractProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* 댓글 모달 */}
      <CommentSheet
        isOpen={showComments}
        onClose={() => setShowComments(false)}
        totalCount={formatNum(video.comments)}
        onVote={() => {
          setLiked(true);
          setLikes((prev) => prev + 1);
          setShowComments(false);
        }}
      />

      {/* 공유 모달 */}
      <ShareSheet
        isOpen={showShare}
        onClose={() => setShowShare(false)}
        userName={video.userName}
        songTitle={video.songTitle}
        likes={formatNum(video.likes)}
        progress={video.contractProgress}
      />

      {/* 로그인 모달 */}
      {showLoginModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: 'rgba(0, 0, 0, 0.8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
          onClick={() => setShowLoginModal(false)}
        >
          <div
            style={{
              background: '#1a1a2e',
              padding: '32px',
              borderRadius: '16px',
              maxWidth: '320px',
              width: '90%',
              textAlign: 'center',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: '24px', marginBottom: '16px' }}>❤️</div>
            <div
              style={{
                fontSize: '18px',
                fontWeight: 600,
                marginBottom: '12px',
                color: '#fff',
              }}
            >
              Login Required
            </div>
            <div
              style={{ fontSize: '14px', color: '#aaa', marginBottom: '24px' }}
            >
              Please log in to like videos
            </div>
            <button
              onClick={() => setShowLoginModal(false)}
              style={{
                width: '100%',
                padding: '12px',
                background: '#ff2d55',
                border: 'none',
                borderRadius: '8px',
                color: '#fff',
                fontSize: '16px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              OK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
