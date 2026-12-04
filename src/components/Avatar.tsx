import { publicMediaUrl } from '../lib/api';
import { frameClass } from '../lib/looks';
import type { Profile } from '../lib/types';
import { initials } from '../lib/utils';

type Props = {
  profile?: Profile | null;
  name?: string;
  color?: string;
  size?: number;
  online?: boolean;
  className?: string;
  /** показывать рамку из профиля (по умолчанию да) */
  framed?: boolean;
};

export default function Avatar({
  profile,
  name,
  color,
  size = 44,
  online,
  className,
  framed = true,
}: Props) {
  const display = profile?.display_name ?? name ?? '?';
  const bg = profile?.avatar_color ?? color ?? '#7c5cff';
  const url = publicMediaUrl(profile?.avatar_url);
  const frame = framed ? frameClass(profile?.frame_id) : 'frame-none';
  const dot = Math.max(9, Math.round(size * 0.24));

  return (
    <div
      className={`avatar ${frame}${className ? ' ' + className : ''}`}
      style={{ width: size, height: size, ['--av' as string]: bg }}
    >
      <div className="avatar-core" style={{ fontSize: Math.round(size * 0.36) }}>
        {url ? <img className="avatar-img" src={url} alt={display} loading="lazy" draggable={false} /> : <span>{initials(display)}</span>}
      </div>
      {online ? <i className="avatar-online" style={{ width: dot, height: dot }} /> : null}
    </div>
  );
}
