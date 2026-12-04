import { publicMediaUrl } from '../lib/api';
import { bannerClass, frameClass } from '../lib/looks';
import type { Profile } from '../lib/types';

type Props = {
  profile?: Profile | null;
  className?: string;
  /** рамка баннера из профиля */
  framed?: boolean;
};

export default function ProfileBanner({ profile, className, framed = true }: Props) {
  const url = publicMediaUrl(profile?.banner_url);
  const frame = framed ? frameClass(profile?.banner_frame) : 'frame-none';
  return (
    <div className={`pbanner ${frame}${className ? ' ' + className : ''}`}>
      <div className={`pbanner-inner ${bannerClass(profile?.banner_id)}`}>
        {url ? <img src={url} alt="" className="pbanner-img" draggable={false} /> : null}
        <span className="pbanner-gloss" aria-hidden />
      </div>
    </div>
  );
}

/** Мини-превью баннера для галереи */
export function BannerSwatch({ id, frame, active }: { id: string; frame?: string; active?: boolean }) {
  return (
    <div className={`banner-swatch ${frame && frame !== 'none' ? frameClass(frame) : 'frame-none'}${active ? ' active' : ''}`}>
      <span className={`banner-swatch-gloss ${bannerClass(id)}`} aria-hidden />
    </div>
  );
}
