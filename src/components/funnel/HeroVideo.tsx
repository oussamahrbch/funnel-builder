import { useEffect, useRef, useState } from 'react';
import { Image as ImageIcon, Play, Volume2, VolumeX } from 'lucide-react';
import { DEFAULT_MEDIA_MODE, FALLBACK_PRODUCT_SVG } from '../../data/demoFunnels';
import type { MediaMode } from '../../types/funnel';
import { resolveMediaUrl } from '../../utils/mediaStore';

interface HeroVideoProps {
  videoUrl: string;
  productPhotos: string[];
  productName: string;
  discountPercent: number;
  primaryColor: string;
  mediaMode?: MediaMode;
  /** No thumbnail strip, so the order form sits higher on phones. */
  compact?: boolean;
}

function getYouTubeEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    const host = u.hostname.replace(/^www\./, '');
    let videoId = '';
    if (host === 'youtu.be') {
      videoId = u.pathname.slice(1).split('/')[0];
    } else if (host.includes('youtube.com')) {
      if (u.pathname.startsWith('/shorts/')) {
        videoId = u.pathname.split('/')[2] || '';
      } else if (u.pathname.startsWith('/embed/')) {
        videoId = u.pathname.split('/')[2] || '';
      } else {
        videoId = u.searchParams.get('v') || '';
      }
    }
    if (!videoId) return null;
    return `https://www.youtube.com/embed/${videoId}?rel=0&modestbranding=1&playsinline=1`;
  } catch {
    return null;
  }
}

function getVimeoEmbedUrl(url: string): string | null {
  try {
    const u = new URL(url);
    if (!u.hostname.includes('vimeo.com')) return null;
    const match = u.pathname.match(/\/(\d+)/);
    if (!match) return null;
    return `https://player.vimeo.com/video/${match[1]}?title=0&byline=0&portrait=0`;
  } catch {
    return null;
  }
}

export function HeroVideo({
  videoUrl,
  productPhotos,
  productName,
  discountPercent,
  primaryColor,
  mediaMode = DEFAULT_MEDIA_MODE,
  compact = false,
}: HeroVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);
  const [resolvedVideo, setResolvedVideo] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'video' | 'image'>('video');
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);

  const rawVideo = (videoUrl || '').trim();
  const photos = productPhotos.length > 0 ? productPhotos : [FALLBACK_PRODUCT_SVG];
  const currentPhoto = photos[activePhotoIdx] || photos[0] || FALLBACK_PRODUCT_SVG;

  useEffect(() => {
    let revokedUrl = '';
    let active = true;
    setVideoFailed(false);
    setMuted(true);

    if (!rawVideo) {
      setResolvedVideo('');
      return;
    }

    if (rawVideo.startsWith('idb://')) {
      resolveMediaUrl(rawVideo).then((blobUrl) => {
        if (!active) {
          if (blobUrl.startsWith('blob:')) URL.revokeObjectURL(blobUrl);
          return;
        }
        revokedUrl = blobUrl;
        setResolvedVideo(blobUrl);
      });
    } else {
      setResolvedVideo(rawVideo);
    }

    return () => {
      active = false;
      if (revokedUrl && revokedUrl.startsWith('blob:')) {
        URL.revokeObjectURL(revokedUrl);
      }
    };
  }, [rawVideo]);

  useEffect(() => {
    if (mediaMode === 'images_only' || !rawVideo) {
      setActiveTab('image');
    } else {
      setActiveTab('video');
    }
    setActivePhotoIdx(0);
  }, [mediaMode, rawVideo]);

  const ytEmbed = resolvedVideo ? getYouTubeEmbedUrl(resolvedVideo) : null;
  const vimeoEmbed = !ytEmbed && resolvedVideo ? getVimeoEmbedUrl(resolvedVideo) : null;
  const hasPlayableVideo = Boolean(resolvedVideo) && !videoFailed && mediaMode !== 'images_only';
  const showVideoFrame = activeTab === 'video' && hasPlayableVideo;
  const showThumbStrip =
    !compact && mediaMode !== 'video_only' && (productPhotos.length > 0 || (mediaMode === 'video_and_images' && hasPlayableVideo));

  useEffect(() => {
    const el = videoRef.current;
    if (!el || !resolvedVideo) return;
    el.muted = true;
    el.play().catch(() => {});
  }, [resolvedVideo]);

  const toggleMute = () => {
    const el = videoRef.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
    if (!el.muted) {
      el.play().catch(() => {});
    }
  };

  return (
    <div className="relative w-full bg-slate-950 overflow-hidden">
      {discountPercent > 0 && (
        <div
          className="absolute top-3 right-3 z-20 rounded-full px-3 py-1 text-xs font-extrabold text-white shadow-lg"
          style={{ backgroundColor: primaryColor }}
        >
          خصم {discountPercent}% اليوم
        </div>
      )}

      {showVideoFrame ? (
        ytEmbed ? (
          <div className="aspect-video w-full bg-black">
            <iframe
              src={ytEmbed}
              title={productName}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : vimeoEmbed ? (
          <div className="aspect-video w-full bg-black">
            <iframe
              src={vimeoEmbed}
              title={productName}
              className="h-full w-full"
              allow="autoplay; fullscreen; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : (
          <div className="relative aspect-[4/5] w-full bg-slate-950">
            <video
              ref={videoRef}
              src={resolvedVideo}
              poster={currentPhoto}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              onClick={toggleMute}
              onError={() => setVideoFailed(true)}
              className="h-full w-full object-cover cursor-pointer"
            />
            <button
              type="button"
              onClick={toggleMute}
              className="absolute top-3 left-3 z-20 inline-flex items-center gap-1.5 rounded-full bg-slate-950/75 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-xs border border-white/15 hover:bg-slate-900"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              <span>{muted ? 'تشغيل الصوت' : 'كتم الصوت'}</span>
            </button>
          </div>
        )
      ) : (
        <div className="relative aspect-[4/3] w-full bg-slate-100">
          <img
            src={currentPhoto}
            alt={productName}
            loading="eager"
            decoding="async"
            fetchPriority="high"
            onError={(e) => {
              e.currentTarget.src = FALLBACK_PRODUCT_SVG;
            }}
            className="h-full w-full object-cover"
          />
          {hasPlayableVideo && (
            <button
              type="button"
              onClick={() => setActiveTab('video')}
              className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-slate-950/80 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-900"
            >
              <Play className="h-3.5 w-3.5" />
              <span>مشاهدة الفيديو</span>
            </button>
          )}
        </div>
      )}

      {showThumbStrip && (
        <div className="flex items-center gap-2 overflow-x-auto bg-white/95 px-3 py-2.5 border-t border-slate-200/80">
          {hasPlayableVideo && mediaMode === 'video_and_images' && (
            <button
              type="button"
              onClick={() => setActiveTab('video')}
              className={`flex h-12 shrink-0 items-center gap-1.5 rounded-xl border-2 px-3 text-xs font-extrabold transition ${
                activeTab === 'video' ? 'bg-slate-900 text-white' : 'border-slate-200 bg-slate-50 text-slate-700'
              }`}
              style={activeTab === 'video' ? { borderColor: primaryColor } : undefined}
            >
              <Play className="h-3.5 w-3.5" />
              <span>فيديو</span>
            </button>
          )}
          {productPhotos.map((photo, idx) => {
            const isSelected = activeTab === 'image' && activePhotoIdx === idx;
            return (
              <button
                key={`${photo.slice(0, 32)}-${idx}`}
                type="button"
                onClick={() => {
                  setActiveTab('image');
                  setActivePhotoIdx(idx);
                }}
                className={`relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                  isSelected ? 'scale-105 shadow-sm' : 'border-slate-200 opacity-75 hover:opacity-100'
                }`}
                style={isSelected ? { borderColor: primaryColor } : undefined}
                aria-label={`صورة ${idx + 1}`}
              >
                <img
                  src={photo}
                  alt={`${productName} ${idx + 1}`}
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    e.currentTarget.src = FALLBACK_PRODUCT_SVG;
                  }}
                  className="h-full w-full object-cover"
                />
              </button>
            );
          })}
          {productPhotos.length === 0 && mediaMode === 'images_only' && (
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-500 px-2">
              <ImageIcon className="h-4 w-4" />
              <span>وضع الصور فقط</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
