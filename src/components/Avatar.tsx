import type { Profile } from '../lib/types';
import { initials } from '../lib/utils';

type Props = {
  profile?: Profile | null;
  name?: string;
  color?: string;
  size?: number;
  online?: boolean;
  className?: string;
};

export default function Avatar({ profile, name, color, size = 44, online, className }: Props) {
  const display = profile?.display_name ?? name ?? '?';
  const bg = profile?.avatar_color ?? color ?? '#7c5cff';
  const dot = Math.max(9, Math.round(size * 0.24));

  return (
    <div
      className={`avatar${className ? ' ' + className : ''}`}
      style={{ width: size, height: size, ['--av' as string]: bg, fontSize: Math.round(size * 0.36) }}
    >
      <span>{initials(display)}</span>
      {online ? (
        <i className="avatar-online" style={{ width: dot, height: dot }} />
      ) : null}
    </div>
  );
}
