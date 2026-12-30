import { avatarColors, initials } from '@/lib/format';
import { cx } from '@/lib/client';

export function Avatar({
  name,
  seed,
  src,
  size = 'md',
  className,
}: {
  name: string;
  seed?: string | number;
  src?: string | null;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const colors = avatarColors(seed ?? name);
  if (src) {
    return (
      <span className={cx('avatar', `avatar-${size}`, className)} aria-hidden="true">
        <img
          src={src}
          alt=""
          style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '50%', display: 'block' }}
        />
      </span>
    );
  }
  return (
    <span
      className={cx('avatar', `avatar-${size}`, className)}
      style={{ backgroundColor: colors.background, color: colors.color }}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
