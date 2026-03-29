import '../styles/feed.css';
import { useState, useRef } from 'react';
import { useI18n } from '../lib/i18n';
import { supabase } from '../lib/supabase';
import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

type Mode = 'stage' | 'behind';

interface Props {
  onBack: () => void;
  selectedSong?: string;
  onChangeSong?: () => void;
}

export default function Upload({
  onBack,
  selectedSong = 'Attention',
  onChangeSong,
}: Props) {
  const { t } = useI18n();
  const [mode, setMode] = useState<Mode>('stage');
  const [hasVideo, setHasVideo] = useState(false);
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);
  const [thumbFailed, setThumbFailed] = useState(false);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState(0);
  const [success, setSuccess] = useState(false);
  const [compressing, setCompressing] = useState(false);
  const [fileSizeWarning, setFileSizeWarning] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isStage = mode === 'stage';
  const isReady = hasVideo && title.trim().length > 0;

  const compressVideo = async (file: File, onProgress?: (p: number) => void): Promise<File> => {
    if (file.size < 45 * 1024 * 1024) {
      return file;
    }

    const ffmpeg = new FFmpeg();
    await ffmpeg.load({
      coreURL: await toBlobURL('https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm/ffmpeg-core.js', 'text/javascript'),
      wasmURL: await toBlobURL('https://unpkg.com/@ffmpeg/core@0.12.6/dist/esm/ffmpeg-core.wasm', 'application/wasm'),
    });

    ffmpeg.on('progress', ({ progress }) => {
      onProgress?.(Math.round(progress * 100));
    });

    await ffmpeg.writeFile('input.mp4', await fetchFile(file));
    await ffmpeg.exec([
      '-i', 'input.mp4',
      '-vf', 'scale=480:-2',
      '-c:v', 'libx264',
      '-c:a', 'aac',
      '-b:v', '800k',
      '-b:a', '128k',
      '-preset', 'fast',
      'output.mp4'
    ]);

    const data = await ffmpeg.readFile('output.mp4') as Uint8Array;
    const uint8Array = new Uint8Array(data);
    const blob = new Blob([uint8Array], { type: 'video/mp4' });
    return new File([blob], 'compressed.mp4', { type: 'video/mp4' });
  };

  // 썸네일 생성 함수
  const generateThumbnail = (file: File) => {
    setThumbFailed(false);
    setThumbnailUrl(null);

    const url = URL.createObjectURL(file);
    const video = document.createElement('video');
    video.src = url;
    video.currentTime = 1;
    video.muted = true;
    video.playsInline = true;
    video.crossOrigin = 'anonymous';

    // 타임아웃 — 3초 안에 썸네일 안되면 fallback
    const timeout = setTimeout(() => {
      setThumbFailed(true);
      URL.revokeObjectURL(url);
    }, 3000);

    video.addEventListener('seeked', () => {
      clearTimeout(timeout);
      try {
        const canvas = document.createElement('canvas');
        canvas.width = video.videoWidth || 360;
        canvas.height = video.videoHeight || 640;
        const ctx = canvas.getContext('2d');
        if (ctx && video.videoWidth > 0) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const thumb = canvas.toDataURL('image/jpeg', 0.8);
          // 빈 캔버스 체크 (검정 화면 방지)
          const imageData = ctx.getImageData(0, 0, 10, 10);
          const isEmpty = imageData.data.every((v, i) =>
            i % 4 === 3 ? true : v === 0
          );
          if (isEmpty) {
            setThumbFailed(true);
          } else {
            setThumbnailUrl(thumb);
          }
        } else {
          setThumbFailed(true);
        }
      } catch {
        setThumbFailed(true);
      }
      URL.revokeObjectURL(url);
    });

    video.addEventListener('error', () => {
      clearTimeout(timeout);
      setThumbFailed(true);
      URL.revokeObjectURL(url);
    });

    video.load();
  };

  const handleVideoSelect = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const fileSizeMB = file.size / (1024 * 1024);

    if (fileSizeMB > 200) {
      alert('영상이 너무 큽니다. 200MB 이하 영상을 선택해주세요');
      return;
    }

    if (fileSizeMB > 45) {
      setFileSizeWarning(true);
    } else {
      setFileSizeWarning(false);
    }

    setVideoFile(file);
    setHasVideo(true);
    generateThumbnail(file);
  };

  const handleUpload = async () => {
    if (!isReady || !videoFile) return;

    try {
      setUploading(true);
      setUploadPct(0);

      const { data: { user }, error: userError } = await supabase.auth.getUser();

      if (userError || !user) {
        alert('로그인이 필요합니다');
        setUploading(false);
        return;
      }

      let fileToUpload = videoFile;
      const fileSizeMB = videoFile.size / (1024 * 1024);

      if (fileSizeMB > 45) {
        setCompressing(true);
        try {
          fileToUpload = await compressVideo(videoFile, (p) => {
            setUploadPct(Math.round(p * 0.5));
          });
        } catch (error) {
          console.error('Compression failed, using original file', error);
          fileToUpload = videoFile;
        }
        setCompressing(false);
      }

      const fileExt = fileToUpload.name.split('.').pop();
      const filePath = `${user.id}/${Date.now()}.${fileExt}`;

      let progressInterval: ReturnType<typeof setInterval> | null = null;
      let currentProgress = 0;

      progressInterval = setInterval(() => {
        if (currentProgress < 90) {
          currentProgress += Math.random() * 10 + 5;
          setUploadPct(Math.min(Math.round(currentProgress), 90));
        }
      }, 300);

      const { error: uploadError } = await supabase.storage
        .from('videos')
        .upload(filePath, fileToUpload, {
          cacheControl: '3600',
          upsert: false,
        });

      if (progressInterval) {
        clearInterval(progressInterval);
      }

      setUploadPct(95);

      if (uploadError) {
        alert(`업로드 실패: ${uploadError.message}`);
        setUploading(false);
        return;
      }

      const { data: publicUrlData } = supabase.storage
        .from('videos')
        .getPublicUrl(filePath);

      const videoUrl = publicUrlData.publicUrl;

      const { error: insertError } = await supabase
        .from('videos')
        .insert({
          user_id: user.id,
          title: title.trim(),
          video_url: videoUrl,
          thumbnail_url: thumbnailUrl || null,
          category: isStage ? 'VOCAL' : 'ALL'
        });

      if (insertError) {
        alert(`데이터 저장 실패: ${insertError.message}`);
        setUploading(false);
        return;
      }

      setUploadPct(100);

      setTimeout(() => {
        setUploading(false);
        setSuccess(true);
      }, 600);

    } catch (err: any) {
      alert(`오류 발생: ${err.message || '알 수 없는 오류'}`);
      setUploading(false);
    }
  };

  const handleReset = () => {
    setSuccess(false);
    setUploading(false);
    setUploadPct(0);
    setHasVideo(false);
    setVideoFile(null);
    setThumbnailUrl(null);
    setThumbFailed(false);
    setTitle('');
    setMessage('');
    setMode('stage');
    setCompressing(false);
    setFileSizeWarning(false);
    onBack();
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  // 썸네일 표시 컴포넌트
  const ThumbDisplay = () => {
    if (thumbnailUrl) {
      // 성공 — 실제 썸네일
      return <img src={thumbnailUrl} alt="썸네일" className="up-thumb-img" />;
    }
    if (thumbFailed) {
      // 실패 — 예쁜 fallback UI
      return (
        <div className="up-thumb-fallback">
          <div className="up-thumb-fallback-icon">{isStage ? '🎤' : '🎬'}</div>
          <div className="up-thumb-fallback-text">
            {videoFile?.name?.split('.').pop()?.toUpperCase() || 'VIDEO'}
          </div>
          <div className="up-thumb-fallback-sub">✅ 영상이 선택됐습니다</div>
          <div className="up-thumb-fallback-warn">
            ⚠️ 카카오톡 영상은 갤러리 저장 후 업로드
          </div>
        </div>
      );
    }
    // 로딩 중
    return (
      <div className="up-thumb-loading">
        <div className="up-thumb-spinner">⏳</div>
        <div className="up-thumb-loading-text">썸네일 생성 중...</div>
      </div>
    );
  };

  return (
    <div className="upload-screen">
      {/* 헤더 */}
      <div className="upload-header">
        <button className="header-back" onClick={onBack}>
          ←
        </button>
        <div className="header-title">UPLOAD</div>
        <div className="header-step">STEP 2/2</div>
      </div>

      {/* 선택된 곡 */}
      <div className="selected-song-bar">
        <div className="song-bar-cover">🎤</div>
        <div className="song-bar-info">
          <div className="song-bar-label">🎵 SELECTED SONG</div>
          <div className="song-bar-title">{selectedSong}</div>
        </div>
        <div className="song-bar-change" onClick={onChangeSong}>
          {t('upload.change')}
        </div>
      </div>

      {/* 업로드 타입 */}
      <div className="mode-section">
        <div className="mode-label">UPLOAD TYPE</div>
        <div className="mode-cards">
          <div
            className={`mode-card stage ${isStage ? 'active' : ''}`}
            onClick={() => setMode('stage')}
          >
            <div className="mode-icon">🌍</div>
            <div className="mode-name">STAGE</div>
            <div className="mode-desc">
              {t('upload.stageDesc')}
            </div>
            <div className="mode-badge badge-stage">AUDITION</div>
          </div>
          <div
            className={`mode-card behind ${!isStage ? 'active' : ''}`}
            onClick={() => setMode('behind')}
          >
            <div className="mode-icon">🎬</div>
            <div className="mode-name">BEHIND</div>
            <div className="mode-desc">
              {t('upload.behindDesc')}
            </div>
            <div className="mode-badge badge-behind">VIRAL</div>
          </div>
        </div>
      </div>

      {/* BEHIND 팁 */}
      {!isStage && (
        <div className="behind-tip show">
          <div className="behind-tip-emoji">🔥</div>
          <div className="behind-tip-text">
            <strong>비하인드가 더 바이럴됩니다!</strong>
            완벽하지 않아도 OK! 일상 속 순간을 공개하면 친구들이 공유합니다.
            <div className="behind-examples">
              <span className="behind-example">거리에서</span>
              <span className="behind-example">바닷가에서</span>
              <span className="behind-example">차 안에서</span>
              <span className="behind-example">방 안에서</span>
              <span className="behind-example">어디서든!</span>
            </div>
          </div>
        </div>
      )}

      {/* 영상 업로드 존 */}
      <div className="upload-zone-wrap">
        <div className="upload-zone-label">VIDEO</div>
        <div
          className={`upload-zone ${!isStage ? 'behind-mode' : ''} ${
            hasVideo ? 'has-video' : ''
          }`}
        >
          {!hasVideo ? (
            <div
              onClick={handleVideoSelect}
              style={{ width: '100%', textAlign: 'center', cursor: 'pointer' }}
            >
              <div className="upload-zone-icon">🎬</div>
              <div className="upload-zone-main">{t('upload.videoTitle')}</div>
              <div className="upload-zone-sub">
                {t('upload.videoHint')}
                <br />
                {t('upload.videoRatio')}
              </div>
              <div
                className={`upload-zone-btn ${!isStage ? 'behind-btn' : ''}`}
              >
                {t('upload.selectVideo')}
              </div>
              {/* 권장 형식 안내 */}
              <div className="upload-format-guide">
                <div className="format-guide-row">
                  <span className="format-guide-text">
                    {t('upload.spec')}
                  </span>
                </div>
                <div className="format-guide-row">
                  <span className="format-guide-text">
                    {t('upload.warning')}
                  </span>
                </div>
              </div>
            </div>
          ) : (
            <div style={{ width: '100%' }}>
              {/* 썸네일 */}
              <div className="up-thumb-wrap">
                <ThumbDisplay />
                <div className="up-thumb-overlay">
                  <div className="up-thumb-play">▶</div>
                </div>
                <div className="up-thumb-badge">
                  {isStage ? '🌍 STAGE' : '🎬 BEHIND'}
                </div>
              </div>

              {/* 파일 정보 */}
              <div className="up-file-info">
                <div className="up-file-name">
                  📎 {videoFile?.name || 'video.mp4'}
                </div>
                <div className="up-file-size">
                  {videoFile ? formatFileSize(videoFile.size) : ''}
                </div>
                {fileSizeWarning && (
                  <div className="up-file-warning">
                    ⚠️ 파일이 큽니다. 자동 압축됩니다
                  </div>
                )}
                <button className="up-file-change" onClick={handleVideoSelect}>
                  🔄 영상 변경
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 제목 */}
      <div className="input-section">
        <div className="input-label">{!isStage ? 'BEHIND TITLE' : 'TITLE'}</div>
        <input
          className="text-input"
          type="text"
          placeholder={t('upload.titlePlaceholder')}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
      </div>

      {/* 메시지 */}
      <div className="input-section">
        <div className="input-label">MESSAGE ({t('upload.optional')})</div>
        <textarea
          className="text-input"
          rows={2}
          placeholder={t('upload.messagePlaceholder')}
          value={message}
          onChange={(e) => setMessage(e.target.value)}
        />
      </div>

      {/* 제출 버튼 */}
      <div className="submit-section">
        <button
          className={`submit-btn ${!isStage ? 'behind-mode' : ''}`}
          disabled={!isReady}
          onClick={handleUpload}
        >
          {t('upload.submitButton')}
        </button>
      </div>

      {/* 업로드 중 오버레이 */}
      {uploading && (
        <div className="uploading-overlay show">
          {thumbnailUrl && (
            <img src={thumbnailUrl} alt="" className="up-overlay-thumb" />
          )}
          <div className="uploading-circle">
            <div className="uploading-pct">{compressing ? '🎬' : `${uploadPct}%`}</div>
          </div>
          <div className="uploading-title">
            {compressing ? '영상 압축 중... 🎬' : 'UPLOADING...'}
          </div>
          <div className="uploading-sub">
            {compressing
              ? '파일을 최적화하고 있습니다\n잠시만 기다려주세요'
              : !isStage
              ? '비하인드 영상 업로드 중!\n전세계에 당신의 일상이 공개됩니다 🌍'
              : '잠깐만요!\n당신의 무대를 준비하고 있어요 🎤'}
          </div>
        </div>
      )}

      {/* 완료 오버레이 */}
      {success && (
        <div className="success-overlay show">
          {thumbnailUrl && (
            <img src={thumbnailUrl} alt="" className="up-success-thumb" />
          )}
          <div className="success-icon">{!isStage ? '🎬' : '🎉'}</div>
          <div className="success-title">
            {!isStage ? '비하인드 공개!' : '업로드 완료!'}
          </div>
          <div className="success-sub">
            {!isStage ? (
              <>
                당신의 비하인드가 공개됐습니다!
                <br />
                친구들에게 공유하면 <em>바이럴</em>이 시작돼요 🔥
              </>
            ) : (
              <>
                당신의 무대가 시작됐습니다!
                <br />
                전세계 팬들의 <em>투표</em>를 기다려요 🌍
              </>
            )}
          </div>
          <button className="success-btn" onClick={handleReset}>
            홈으로 돌아가기
          </button>
        </div>
      )}

      {/* hidden file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        style={{ display: 'none' }}
        onChange={handleFileChange}
      />
    </div>
  );
}
