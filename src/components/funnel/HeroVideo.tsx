import { useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX, Play } from 'lucide-react';
import { FALLBACK_PRODUCT_SVG } from '../../data/demoFunnels';

interface HeroVideoProps {
  videoUrl: string;
  productPhotos: string[];
  productName: string;
  discountPercent: number;
  primaryColor: string;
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
}: HeroVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [muted, setMuted] = useState(true);
  const [videoFailed, setVideoFailed] = useState(false);

  const cleanUrl = (videoUrl || '').trim();
  const poster = productPhotos[0] || FALLBACK_PRODUCT_SVG;

  useEffect(() => {
    setVideoFailed(false);
    setMuted(true);
  }, [cleanUrl]);

  const ytEmbed = cleanUrl ? getYouTubeEmbedUrl(cleanUrl) : null;
  const vimeoEmbed = !ytEmbed && cleanUrl ? getVimeoEmbedUrl(cleanUrl) : null;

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

      {ytEmbed ? (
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
      ) : cleanUrl && !videoFailed ? (
        <div className="relative aspect-[4/3] sm:aspect-video w-full bg-slate-950">
          <video
            ref={videoRef}
            src={cleanUrl}
            poster={poster}
            autoPlay
            muted={muted}
            loop
            playsInline
            controls
            preload="metadata"
            onError={() => setVideoFailed(true)}
            className="h-full w-full object-cover"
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
      ) : (
        <div className="relative aspect-[4/3] w-full bg-slate-100">
          <img
            src={poster}
            alt={productName}
            onError={(e) => {
              e.currentTarget.src = FALLBACK_PRODUCT_SVG;
            }}
            className="h-full w-full object-cover"
          />
          {cleanUrl && videoFailed && (
            <div className="absolute bottom-3 left-3 inline-flex items-center gap-1 rounded-full bg-slate-900/75 px-2.5 py-1 text-[11px] font-bold text-white">
              <Play className="h-3 w-3" />
              <span>صورة المنتج</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
