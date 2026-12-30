import { cx } from '@/lib/client';

export function LogoMark({
  size = 46,
  className,
  src,
}: {
  size?: number;
  className?: string;
  src?: string | null;
}) {
  const custom = Boolean(src);
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={custom ? (src as string) : '/logo-v2.svg'}
      alt=""
      width={size}
      height={size}
      className={cx('logo-mark', custom && 'logo-mark-custom', className)}
      draggable={false}
    />
  );
}

export function Brand({
  theme = 'light',
  subtitle,
  large = false,
  name,
  logo,
}: {
  theme?: 'light' | 'dark';
  subtitle?: string;
  large?: boolean;
  name?: string | null;
  logo?: string | null;
}) {
  const custom = Boolean(name || logo);
  return (
    <div className={cx('brand', theme === 'dark' && 'brand-dark', large && 'brand-large')}>
      <LogoMark size={large ? 64 : 46} src={logo} />
      <div className="brand-text">
        {custom ? (
          <span className="brand-name brand-company" title={name || 'Your company'}>
            {name || 'Your company'}
          </span>
        ) : (
          <span className="brand-name">
            Simply<em>HR</em>
          </span>
        )}
        <span className="brand-sub">{subtitle || (custom ? 'HR workspace' : 'People operations')}</span>
      </div>
    </div>
  );
}
